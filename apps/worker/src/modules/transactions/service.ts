import type { Env } from "../../shared/env";
import type { SyncSource } from "../../shared/auth";
import type { PushTransactionPayload, PatchTransactionPayload } from "./schema";
import {
  applyDebtTransaction,
  applyDebtEditAction,
  checkDebtEditAllowed,
  getTransactionDebtStatus,
  resolveDebtTransactionOutcome,
  validateDebtSettlementAmount,
  validateDebtSelfSettlement,
  validateAccountPairSupported,
  detachDebtForDeletedTransaction,
  DebtEditBlockedError,
  type DeletedTransactionDebtInfo,
} from "../debts/service";
import {
  applyInvestmentTransaction,
  applyInvestmentTransactionEdit,
  detachInvestmentPurchaseForDeletedTransaction,
  applySellInvestmentTransaction,
  applySellInvestmentTransactionEdit,
  applyWriteOffInvestmentTransactionEdit,
  getTransactionWriteOff,
  detachInvestmentSaleForDeletedTransaction,
  validateInvestmentSaleUnits,
  validateInvestmentPurchaseEdit,
  getTransactionInvestmentSaleUnit,
  resolveInvestmentSellAmount,
  getAverageCostPerUnit,
} from "../investments/service";
import {
  detachForexForDeletedTransaction,
  hasForexRecord,
  validateForexPurchaseDeletable,
  validateForexTransactionAllowed,
} from "../forex/service";
import { recalculateForexSales } from "../forex/recalculate";
import {
  applyDirectThirdPartyTransaction,
  applyDirectThirdPartyTransactionEdit,
  validateDirectThirdPartyTransaction,
  detachThirdPartyFundsForDeletedTransaction,
  getTransactionThirdPartyFundId,
} from "../third-party-funds/service";
import { resolveContactId } from "../contacts/service";
import { findMissingParent } from "../../shared/parent-check";
import { validateDirectRules } from "./validate-direct-rules";
import { detachAttachmentsForDeletedTransaction } from "../attachments/service";
import { nowText, resolveIncomingUpdatedAt, decideLww } from "../../shared/lww";
import { cleanupStaleDomainOnAccountChange } from "./cleanup-stale-domain";

// contactId eksplisit SELALU menang; contactName (nama natural dari tool
// MCP) cuma dipakai kalau contactId kosong -- lihat keputusan desain di
// transactions/schema.ts.
async function resolveFinalContactId(
  env: Env,
  payload: Pick<PushTransactionPayload, "contactId" | "contactName">,
  syncSource: SyncSource
): Promise<string | null> {
  if (payload.contactId) return payload.contactId;
  if (!payload.contactName) return payload.contactId ?? null;
  return resolveContactId(env, payload.contactName, syncSource);
}

export type InsertTransactionResult =
  | { status: "ok" }
  | { status: "ignored" }
  | { status: "rejected"; reason: string };

export type UpdateTransactionResult =
  | { status: "ok" }
  | { status: "ignored" }
  | { status: "not_found" }
  | { status: "rejected"; reason: string };

// categoryId FK ke categories(id) tidak di-precheck sebelumnya (beda
// dari accountId/transferAccountId yang sudah lewat getAccountType) --
// kalau kategori belum ter-sync ke D1 (race push transaksi vs push
// kategori dari PC), INSERT/UPDATE kena SQLITE_CONSTRAINT_FOREIGNKEY
// mentah yang lolos jadi 500 tak terduga, bukan 422 yang jelas. Lihat
// investigasi 2026-10-04 (3 baris di cloud_sync_queue stuck retry
// dengan last_error='HTTP 500', reproduced di wrangler dev local).
//
// Sekaligus validasi logic #category-type dari
// mcp-server-business-logic-audit.md: desktop cuma memfilter kategori
// via UI (use-account-category-options.tsx, category.type === type),
// TIDAK ADA constraint DB -- tool MCP/push yg lewat Worker langsung
// bisa kirim category_id expense utk transaksi income tanpa ketahuan.
// Digabung dalam satu query (bukan precheck terpisah) krn sama-sama
// butuh baca row categories yang sama.
async function getCategoryType(env: Env, categoryId: string): Promise<"income" | "expense" | null> {
  const row = await env.DB.prepare("SELECT type FROM categories WHERE id = ?1 AND deleted_at IS NULL")
    .bind(categoryId)
    .first<{ type: "income" | "expense" }>();
  return row?.type ?? null;
}

async function validateCategoryExists(
  env: Env,
  categoryId: string | null | undefined,
  transactionType: "income" | "expense" | "transfer"
): Promise<{ status: "ok" } | { status: "rejected"; reason: string }> {
  if (!categoryId) return { status: "ok" };
  const categoryType = await getCategoryType(env, categoryId);
  if (categoryType === null) {
    return {
      status: "rejected",
      reason: "Kategori belum ditemukan di cloud (kemungkinan belum ter-sync) — coba lagi setelah kategori tersinkron.",
    };
  }
  if (transactionType !== "transfer" && categoryType !== transactionType) {
    return {
      status: "rejected",
      reason: `Kategori ini bertipe '${categoryType}', tidak bisa dipakai untuk transaksi '${transactionType}'.`,
    };
  }
  return { status: "ok" };
}

// Sama alasannya dgn validateCategoryExists -- tapi khusus contactId
// EKSPLISIT (bukan contactName, yg sudah get-or-create lewat
// resolveContactId). resolvedContactId dicek SETELAH resolveFinalContactId
// krn baru di situ tahu ID final-nya (bisa dari contactId langsung atau
// hasil resolve by name).
async function validateResolvedContactExists(
  env: Env,
  contactId: string | null
): Promise<{ status: "ok" } | { status: "rejected"; reason: string }> {
  if (!contactId) return { status: "ok" };
  const row = await env.DB.prepare("SELECT 1 FROM contacts WHERE id = ?1 AND deleted_at IS NULL")
    .bind(contactId)
    .first();
  if (row !== null) return { status: "ok" };
  return {
    status: "rejected",
    reason: "Kontak belum ditemukan di cloud (kemungkinan belum ter-sync) — coba lagi setelah kontak tersinkron.",
  };
}

// Akun yang belum sampai di D1 membuat FK gagal (500) -- tolak 422 lebih dulu,
// sama seperti modul lain (lihat shared/parent-check.ts). Kategori & kontak punya precheck sendiri.
async function validateAccountsExist(
  env: Env,
  payload: Pick<PushTransactionPayload, "accountId" | "transferAccountId">
): Promise<{ status: "ok" } | { status: "rejected"; reason: string }> {
  const reason = await findMissingParent(env, [
    { table: "accounts", id: payload.accountId, label: "Akun" },
    { table: "accounts", id: payload.transferAccountId, label: "Akun tujuan" },
  ]);
  return reason ? { status: "rejected", reason } : { status: "ok" };
}

// UPSERT dgn LWW (lihat shared/lww.ts). `id` sudah ada di D1 -> delegasi
// ke updateTransactionRow (logic sama persis dgn jalur PATCH, krn
// semantiknya memang sama: "tulis baris ini kalau lebih baru dari yg
// ada"). LWW compare dicek PALING AWAL, SEBELUM validasi bisnis apa pun
// (#4, #3, dst) -- payload yg toh mau diabaikan tidak perlu divalidasi.
export async function insertTransaction(
  env: Env,
  payload: PushTransactionPayload,
  syncSource: SyncSource
): Promise<InsertTransactionResult> {
  const existing = await env.DB.prepare("SELECT updated_at FROM transactions WHERE id = ?1")
    .bind(payload.id)
    .first<{ updated_at: string | null }>();

  const incomingUpdatedAt = resolveIncomingUpdatedAt(payload.updatedAt);
  const decision = decideLww(incomingUpdatedAt, existing?.updated_at ?? null);
  if (decision.outcome === "stale") return { status: "ignored" };

  if (existing) {
    // Row sudah ada & payload lebih baru -- PERSIS semantik PATCH,
    // reuse fungsi yg sama (termasuk #2/#3/#7, bukan cuma #1/#4).
    const result = await updateTransactionRow(env, payload.id, payload, decision.updatedAt, syncSource);
    if (result.status === "not_found") {
      // Tidak mungkin terjadi (existing sudah dicek barusan), tapi
      // dipertahankan sbg union type lengkap -- treat spt create gagal.
      return { status: "rejected", reason: "Transaction vanished during upsert" };
    }
    return result;
  }

  return createTransactionRow(env, payload, decision.updatedAt, syncSource);
}

async function createTransactionRow(
  env: Env,
  payload: PushTransactionPayload,
  updatedAt: string,
  syncSource: SyncSource
): Promise<InsertTransactionResult> {
  const accountsPrecheck = await validateAccountsExist(env, payload);
  if (accountsPrecheck.status === "rejected") return accountsPrecheck;

  if (syncSource !== "pc") {
    const reason = await validateDirectRules(env, payload, { isNew: true });
    if (reason) return { status: "rejected", reason };
  }

  // Pertanyaan #4 audit-kepatuhan-konsep-tipe-akun.md: kombinasi tipe
  // akun di luar cash/debt (misal cash->investment) HARUS ditolak SEBELUM
  // insert, bukan ketahuan belakangan di applyDebtTransaction (sama
  // alasan atomicity dgn precheck settlement di bawah).
  const accountPairPrecheck = await validateAccountPairSupported(env, {
    type: payload.type,
    accountId: payload.accountId,
    transferAccountId: payload.transferAccountId ?? null,
  });
  if (accountPairPrecheck.status === "rejected") return accountPairPrecheck;

  // Transaksi pada akun valas dari sumber non-PC ditolak (tidak ada derivasi forex_purchases/forex_sales
  // di sini), lihat validateForexTransactionAllowed di forex/service.ts.
  const forexPrecheck = await validateForexTransactionAllowed(env, {
    accountId: payload.accountId,
    transferAccountId: payload.transferAccountId ?? null,
    syncSource,
  });
  if (forexPrecheck.status === "rejected") return forexPrecheck;

  const categoryPrecheck = await validateCategoryExists(env, payload.categoryId, payload.type);
  if (categoryPrecheck.status === "rejected") return categoryPrecheck;

  // Logic #3 dicek SEBELUM insert baris transaksi -- kalau reject
  // terjadi SETELAH insert (di dalam applyDebtTransaction), baris
  // transaksi sudah terlanjur tersimpan tanpa debt_payments terkait
  // (tidak atomic, D1 batch tidak cocok krn FIFO butuh baca-lalu-tulis
  // dua fase). Lihat validateDebtSettlementAmount di debts/service.ts.
  //
  // REVISI 2026-10-17: apakah ini akan jadi settlement TIDAK LAGI
  // ditentukan dari payload.debtAction (dihapus) -- di-resolve dari
  // direction akun debt yang terlibat lewat resolveDebtTransactionOutcome
  // (sama fungsi yang dipakai applyDebtTransaction sendiri, sumber
  // kebenaran tunggal, lihat debt-account-direction.md).
  //
  // Fix 2026-11-18: income/expense langsung di akun debt juga di-resolve (debt direct, lihat
  // resolveDebtTransactionOutcome). Untuk syncSource 'pc' dilewati: transaksi PC sudah menulis debts-nya
  // sendiri, dan jalur ini dulu memang tidak menyentuh income/expense dari PC.
  if (payload.type === "transfer" || syncSource !== "pc") {
    const outcome = await resolveDebtTransactionOutcome(env, {
      type: payload.type,
      accountId: payload.accountId,
      transferAccountId: payload.transferAccountId ?? null,
    });
    if (outcome.kind === "direction_missing") {
      return {
        status: "rejected",
        reason: "Akun debt ini belum punya arah (Piutang/Utang) yang ditentukan -- lengkapi dulu lewat update_account sebelum dipakai di sini.",
      };
    }
    if (outcome.kind === "settle") {
      const precheck = await validateDebtSettlementAmount(env, {
        amount: payload.amount,
        settleDebtIds: payload.settleDebtIds ?? [],
      });
      if (precheck.status === "rejected") return precheck;
    }
  }

  // Precheck oversell penjualan investasi (arah investment->cash) --
  // SEBELUM insert baris transaksi, sama alasannya dgn precheck debt
  // settlement di atas. unit WAJIB diisi utk jual (beda dari beli yang
  // opsional) -- payload.unit == null di sini berarti bukan transaksi
  // jual investasi sama sekali (precheck no-op lewat validateInvestmentSaleUnits
  // kalau accountId bukan investment).
  if (payload.type === "transfer" && payload.accountId && payload.unit != null) {
    const precheck = await validateInvestmentSaleUnits(env, {
      accountId: payload.accountId,
      transferAccountId: payload.transferAccountId ?? null,
      unit: payload.unit,
    });
    if (precheck.status === "rejected") return precheck;
  }

  if (await hasSourceRefConflict(env, payload.id, payload)) {
    return { status: "rejected", reason: SOURCE_REF_CONFLICT_REASON };
  }

  const resolvedContactId = await resolveFinalContactId(env, payload, syncSource);
  const contactPrecheck = await validateResolvedContactExists(env, resolvedContactId);
  if (contactPrecheck.status === "rejected") return contactPrecheck;

  // Precheck oversell titip/ambil dana pihak ketiga (arah 'expense' =
  // ambil keluar) -- SEBELUM insert baris transaksi, sama alasannya dgn
  // precheck debt settlement/investment sale oversell di atas (reject
  // SETELAH insert meninggalkan transaksi yatim tanpa third_party_funds
  // terkait, lihat bug yg pernah ditemukan di desktop -- urutan ini
  // WAJIB direplikasi persis). No-op lewat validateDirectThirdPartyTransaction
  // kalau accountId bukan third_party atau type bukan 'expense'.
  if (payload.type !== "transfer") {
    const thirdPartyPrecheck = await validateDirectThirdPartyTransaction(env, {
      type: payload.type,
      accountId: payload.accountId,
      contactId: resolvedContactId,
      amount: payload.amount,
    });
    if (thirdPartyPrecheck.status === "rejected") return thirdPartyPrecheck;
  }

  // Sumber kebenaran nominal transfer investment->cash (jual) BUKAN
  // payload.amount dari client -- dihitung ULANG dari averageCost x unit
  // SEBELUM insert (pola PERSIS use-create-transaction.ts desktop, lihat
  // resolveInvestmentSellAmount). null kalau bukan arah jual, payload.amount
  // dipakai apa adanya.
  const resolvedSellAmount = await resolveInvestmentSellAmount(env, {
    accountId: payload.accountId,
    transferAccountId: payload.transferAccountId ?? null,
    unit: payload.unit ?? null,
  });
  const amount = resolvedSellAmount ?? payload.amount;

  const now = nowText();
  await env.DB.prepare(
    `INSERT INTO transactions
       (id, type, amount, category_id, account_id, transfer_account_id,
        note, date, description, contact_id, created_at, updated_at, sync_source,
        source, source_ref, is_cash_neutral)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      payload.id,
      payload.type,
      amount,
      payload.type === "transfer" ? null : payload.categoryId ?? null,
      payload.accountId ?? null,
      payload.transferAccountId ?? null,
      payload.note,
      payload.date,
      payload.description ?? null,
      resolvedContactId,
      now,
      updatedAt,
      syncSource,
      payload.source ?? "manual",
      payload.source !== undefined ? payload.sourceRef ?? null : null,
      payload.isCashNeutral ? 1 : 0
    )
    .run();

  // Logic #1 (FIFO debt) -- PEMILIK-nya modul debts, dipanggil dari
  // sini sbg PEMICU krn butuh transactionId dari insert di atas. Lihat
  // apps/worker/docs/rules/module-structure.md. TIDAK bisa reject lagi
  // di titik ini krn logic #3 sudah dicek di atas sebelum insert.
  //
  // syncSource !== 'pc': transaksi dari PC SUDAH punya baris debts/
  // debt_payments sendiri (apply-debt-transaction.ts lokal, dipush
  // terpisah lewat cloud_sync_queue) -- derivasi Worker di sini KHUSUS
  // utk transaksi yg TIDAK py padanan lokal (MCP), supaya tidak dobel.
  // Lihat docs/todos/plan/fix-debts-duplikasi-sync.md.
  if (payload.type === "transfer" && payload.accountId && syncSource !== "pc") {
    await applyDebtTransaction(env, {
      transactionId: payload.id,
      type: payload.type,
      accountId: payload.accountId,
      transferAccountId: payload.transferAccountId ?? null,
      contactId: resolvedContactId,
      amount: payload.amount,
      date: payload.date,
      settleDebtIds: payload.settleDebtIds ?? [],
      syncSource,
    });

    // Logic pembelian investasi -- PEMILIK-nya modul investments, dipicu
    // dari sini sama persis applyDebtTransaction di atas (lihat
    // docs/todos/plan/investment-sync.md Tahap 2). syncSource !== 'pc'
    // sama alasannya: transaksi dari PC SUDAH punya baris
    // investment_purchases sendiri (apply-investment-transaction.ts
    // lokal, dipush terpisah ke /investments/purchases/push) -- derivasi
    // Worker di sini KHUSUS utk transaksi yg TIDAK py padanan lokal (MCP).
    await applyInvestmentTransaction(env, {
      transactionId: payload.id,
      type: payload.type,
      accountId: payload.accountId,
      transferAccountId: payload.transferAccountId ?? null,
      date: payload.date,
      unit: payload.unit ?? null,
      pricePerUnit: payload.pricePerUnit ?? null,
      status: payload.investmentStatus,
      syncSource,
    });

    // Logic penjualan investasi -- PEMILIK-nya modul investments, sama
    // alasan pemicu dgn pembelian di atas. BEDA penting: status SELALU
    // dipaksa 'settled' -- form transaksi utama desktop (fields/
    // investment-fields.tsx) cuma mendukung jual settled, jual 'pending'
    // HANYA lewat dialog "Jual Investasi" khusus yang TIDAK PERNAH lewat
    // transactions/service.ts sama sekali (lihat applySellInvestmentTransaction
    // di investments/service.ts: pending TIDAK membuat transaksi apa pun).
    // Oversell SUDAH divalidasi di precheck sebelum insert di atas.
    await applySellInvestmentTransaction(env, {
      transactionId: payload.id,
      accountId: payload.accountId,
      transferAccountId: payload.transferAccountId ?? null,
      date: payload.date,
      unit: payload.unit ?? 0,
      pricePerUnit: payload.pricePerUnit ?? 0,
      status: "settled",
      syncSource,
    });
  }

  // Income/expense LANGSUNG pada akun debt (fix 2026-11-18, port applyDirectDebtTransaction desktop):
  // expense di akun payable / income di akun receivable membuat catatan utang/piutang; selain itu pelunasan.
  // No-op kalau akunnya bukan debt (resolveDebtTransactionOutcome mengembalikan noop). syncSource !== 'pc'
  // sama alasannya dgn blok transfer di atas.
  if (payload.type !== "transfer" && payload.accountId && syncSource !== "pc") {
    await applyDebtTransaction(env, {
      transactionId: payload.id,
      type: payload.type,
      accountId: payload.accountId,
      transferAccountId: null,
      contactId: resolvedContactId,
      amount: payload.amount,
      date: payload.date,
      settleDebtIds: payload.settleDebtIds ?? [],
      syncSource,
    });
  }

  // Titip masuk/ambil keluar dana pihak ketiga -- PEMILIK-nya modul
  // third-party-funds, dipicu dari sini sama persis applyDebtTransaction/
  // applyInvestmentTransaction di atas. BEDA: income/expense SATU SISI
  // (bukan transfer, lihat docs/concept/konsep-dana-pihak-ketiga.md),
  // jadi di CABANG TERPISAH (bukan di dalam blok type==='transfer' di
  // atas). syncSource !== 'pc' sama alasannya: transaksi dari PC SUDAH
  // punya baris third_party_funds sendiri (apply-third-party-transaction.ts
  // lokal) -- TAPI belum di-push sama sekali sampai Tahap 3
  // (third_party_funds belum masuk QueueableTable desktop), jadi derivasi
  // Worker di sini SEMENTARA jadi SATU-SATUNYA jalur tulis third_party_funds
  // utk transaksi tanpa padanan lokal (MCP). Transfer third_party->third_party
  // BELUM diwiring di sini (lihat docs/todos/plan/third-party-sync.md
  // Tahap 2 -- payload transaksi generik cuma punya 1 contactId, transfer
  // butuh 2 kontak independen yg baru bisa sampai ke Worker di Tahap 3).
  if (payload.type !== "transfer" && payload.accountId && resolvedContactId && syncSource !== "pc") {
    await applyDirectThirdPartyTransaction(env, {
      transactionId: payload.id,
      type: payload.type,
      accountId: payload.accountId,
      contactId: resolvedContactId,
      amount,
      date: payload.date,
      note: payload.note,
      syncSource,
    });
  }

  return { status: "ok" };
}

const SOURCE_REF_CONFLICT_REASON =
  "source_ref ini sudah dipakai transaksi lain di cloud (baris Retailku yg sama ter-sync dari PC berbeda) — baris ini tidak disimpan supaya tidak dobel.";

// Idempotency jalur Retailku: (source, source_ref) UNIQUE di D1
// (idx_transactions_source_ref). Dicek eksplisit SEBELUM tulis supaya
// bentrok jadi 'rejected' (422, tidak di-retry PC) alih-alih error
// constraint mentah (500, di-retry terus tanpa akhir).
async function hasSourceRefConflict(
  env: Env,
  id: string,
  payload: Pick<PushTransactionPayload, "source" | "sourceRef">
): Promise<boolean> {
  if (payload.source === undefined || !payload.sourceRef) return false;
  const row = await env.DB.prepare(
    "SELECT id FROM transactions WHERE source = ?1 AND source_ref = ?2 AND id <> ?3"
  )
    .bind(payload.source, payload.sourceRef, id)
    .first<{ id: string }>();
  return row !== null;
}

type ExistingTransactionRow = {
  id: string;
  type: "income" | "expense" | "transfer";
  amount: number;
  account_id: string | null;
  transfer_account_id: string | null;
  contact_id: string | null;
};

// Logic #7 dari mcp-server-business-logic-audit.md, port dari
// use-update-transaction.ts (dangerousFieldsChanged) -- field yg
// mempengaruhi PERHITUNGAN debt. Field lain (note, description, date)
// tidak pernah trigger recreate debt.
function dangerousFieldsChanged(
  existing: ExistingTransactionRow,
  payload: PatchTransactionPayload,
  resolvedContactId: string | null
): boolean {
  return (
    payload.type !== existing.type ||
    (payload.accountId ?? null) !== existing.account_id ||
    (payload.transferAccountId ?? null) !== existing.transfer_account_id ||
    payload.amount !== existing.amount ||
    resolvedContactId !== existing.contact_id
  );
}

// Endpoint PATCH /transactions/:id -- entry point publik, cek LWW +
// not_found SEBELUM delegasi ke updateTransactionRow (logic inti, jg
// dipakai dari insertTransaction saat id ternyata sudah ada -- lihat
// shared/lww.ts). LWW dicek PALING AWAL, SEBELUM validasi bisnis apa pun.
export async function updateTransaction(
  env: Env,
  id: string,
  payload: PatchTransactionPayload,
  syncSource: SyncSource
): Promise<UpdateTransactionResult> {
  const existingMeta = await env.DB.prepare("SELECT updated_at FROM transactions WHERE id = ?1")
    .bind(id)
    .first<{ updated_at: string | null }>();
  if (!existingMeta) return { status: "not_found" };

  const incomingUpdatedAt = resolveIncomingUpdatedAt(payload.updatedAt);
  const decision = decideLww(incomingUpdatedAt, existingMeta.updated_at);
  if (decision.outcome === "stale") return { status: "ignored" };

  return updateTransactionRow(env, id, payload, decision.updatedAt, syncSource);
}

// Logic inti UPDATE, port dari use-update-transaction.ts +
// applyDebtTransactionEdit -- DIPANGGIL dari 2 jalur: updateTransaction
// (PATCH, existing sudah dicek py caller) DAN insertTransaction (POST
// yg ternyata id-nya sudah ada, upsert LWW). `updatedAt` SUDAH
// diputuskan pemenang LWW-nya oleh caller, di sini cuma dipakai apa
// adanya utk nilai kolom.
async function updateTransactionRow(
  env: Env,
  id: string,
  payload: PatchTransactionPayload,
  updatedAt: string,
  syncSource: SyncSource
): Promise<UpdateTransactionResult> {
  const existing = await env.DB.prepare(
    "SELECT id, type, amount, account_id, transfer_account_id, contact_id FROM transactions WHERE id = ?1"
  )
    .bind(id)
    .first<ExistingTransactionRow>();
  if (!existing) return { status: "not_found" };

  const accountsPrecheck = await validateAccountsExist(env, payload);
  if (accountsPrecheck.status === "rejected") return accountsPrecheck;

  if (syncSource !== "pc") {
    const reason = await validateDirectRules(env, payload, { isNew: false });
    if (reason) return { status: "rejected", reason };
  }

  // Pertanyaan #4 audit-kepatuhan-konsep-tipe-akun.md -- sama alasannya
  // dgn createTransactionRow: cegah UPDATE tersimpan dgn kombinasi tipe
  // akun yang belum didukung.
  const accountPairPrecheck = await validateAccountPairSupported(env, {
    type: payload.type,
    accountId: payload.accountId,
    transferAccountId: payload.transferAccountId ?? null,
  });
  if (accountPairPrecheck.status === "rejected") return accountPairPrecheck;

  const forexPrecheck = await validateForexTransactionAllowed(env, {
    accountId: payload.accountId,
    transferAccountId: payload.transferAccountId ?? null,
    syncSource,
  });
  if (forexPrecheck.status === "rejected") return forexPrecheck;

  // Riwayat valas (unit, kurs) tidak bisa disesuaikan lewat jalur ini; aplikasi punya jalur tulisnya sendiri.
  if (
    syncSource !== "pc" &&
    (payload.type !== existing.type ||
      payload.amount !== existing.amount ||
      (payload.accountId ?? null) !== existing.account_id ||
      (payload.transferAccountId ?? null) !== existing.transfer_account_id) &&
    (await hasForexRecord(env, id))
  ) {
    return {
      status: "rejected",
      reason: "Transaksi ini bagian dari riwayat Valas. Ubah dari aplikasi, atau hapus lalu catat ulang.",
    };
  }

  const categoryPrecheck = await validateCategoryExists(env, payload.categoryId, payload.type);
  if (categoryPrecheck.status === "rejected") return categoryPrecheck;

  const resolvedContactId = await resolveFinalContactId(env, payload, syncSource);
  const contactPrecheck = await validateResolvedContactExists(env, resolvedContactId);
  if (contactPrecheck.status === "rejected") return contactPrecheck;

  const fieldsChanged = dangerousFieldsChanged(existing, payload, resolvedContactId);

  // Logic #3 pre-check -- sama alasannya dgn createTransactionRow: cegah
  // UPDATE transaksi tersimpan sementara settlement-nya ditolak. REVISI
  // 2026-10-17: outcome di-resolve sekali dari direction akun (bukan
  // payload.debtAction, dihapus) lewat resolveDebtTransactionOutcome --
  // dipakai ulang di precheck self-settlement di bawah juga.
  const debtOutcome = await resolveDebtTransactionOutcome(env, {
    type: payload.type,
    accountId: payload.accountId,
    transferAccountId: payload.transferAccountId ?? null,
  });
  if (debtOutcome.kind === "direction_missing") {
    return {
      status: "rejected",
      reason: "Akun debt ini belum punya arah (Piutang/Utang) yang ditentukan -- lengkapi dulu lewat update_account sebelum dipakai di sini.",
    };
  }
  if (debtOutcome.kind === "settle") {
    const precheck = await validateDebtSettlementAmount(env, {
      amount: payload.amount,
      settleDebtIds: payload.settleDebtIds ?? [],
    });
    if (precheck.status === "rejected") return precheck;
  }

  // Precheck oversell penjualan investasi -- sama alasannya dgn
  // createTransactionRow. excludeUnit = unit milik baris investment_sales
  // LAMA transaksi ini (kalau ada) -- dikompensasi dulu krn baris lama
  // akan direcreate (dihapus+dibuat ulang) oleh applySellInvestmentTransactionEdit
  // di bawah, meniru urutan fungsi itu sendiri.
  if (payload.type === "transfer" && payload.accountId && payload.unit != null) {
    const excludeUnit = await getTransactionInvestmentSaleUnit(env, id);
    const precheck = await validateInvestmentSaleUnits(env, {
      accountId: payload.accountId,
      transferAccountId: payload.transferAccountId ?? null,
      unit: payload.unit,
      excludeUnit,
    });
    if (precheck.status === "rejected") return precheck;
  }

  // Precheck edit pembelian investasi -- sama alasannya dgn precheck
  // oversell penjualan di atas, tapi arah SEBALIKNYA: mengurangi unit
  // pembelian SETTLED yang sudah "dipakai" penjualan setelahnya bisa
  // membuat sisa unit akun negatif (lihat validateInvestmentPurchaseEdit
  // di investments/service.ts, port PERSIS InvestmentPurchaseEditBlockedError
  // desktop). Aman dipanggil unconditional -- no-op kalau baris lama
  // belum 'settled' atau tidak ada.
  const purchaseEditPrecheck = await validateInvestmentPurchaseEdit(env, {
    transactionId: id,
    type: payload.type,
    unit: payload.unit ?? null,
    status: payload.investmentStatus,
  });
  if (purchaseEditPrecheck.status === "rejected") return purchaseEditPrecheck;

  // Precheck oversell titip/ambil dana pihak ketiga jalur EDIT -- sama
  // alasannya dgn createTransactionRow, excludeId = baris third_party_funds
  // LAMA milik transaksi ini (kalau ada), dikompensasi dulu sebelum
  // membandingkan dgn nominal baru (pola PERSIS excludeUnit investment
  // sale di atas).
  if (payload.type !== "transfer") {
    const excludeId = await getTransactionThirdPartyFundId(env, id);
    const thirdPartyPrecheck = await validateDirectThirdPartyTransaction(env, {
      type: payload.type,
      accountId: payload.accountId,
      contactId: resolvedContactId,
      amount: payload.amount,
      excludeId,
    });
    if (thirdPartyPrecheck.status === "rejected") return thirdPartyPrecheck;
  }

  // Logic #2 pre-check: resolve status SEBELUM update baris transaksi
  // -- kalau nanti DebtEditBlockedError dilempar, UPDATE transactions
  // belum sempat jalan (konsisten dgn pola "validasi dulu baru tulis").
  // Precheck ini SELALU jalan apa pun syncSource-nya (larangan "jangan
  // recreate debt yg sudah dicicil" berlaku jg utk PC yg akan menulis
  // debts/debt_payments-nya sendiri lewat jalur lokal) -- lihat
  // checkDebtEditAllowed di debts/service.ts.
  const debtStatus = await getTransactionDebtStatus(env, id);
  try {
    checkDebtEditAllowed(debtStatus, fieldsChanged);
  } catch (err) {
    if (err instanceof DebtEditBlockedError) {
      return { status: "rejected", reason: err.message };
    }
    throw err;
  }

  // Logic #2 pre-check tambahan: settleDebtIds tidak boleh menyertakan
  // piutang MILIK transaksi ini sendiri (role 'principal') -- baris itu
  // akan dihapus duluan oleh applyDebtEditAction sebelum settleDebtsFifo
  // sempat membacanya, gagal senyap kalau lolos sampai situ.
  if (debtOutcome.kind === "settle") {
    const selfSettlementPrecheck = validateDebtSelfSettlement(debtStatus, payload.settleDebtIds ?? []);
    if (selfSettlementPrecheck.status === "rejected") return selfSettlementPrecheck;
  }

  if (await hasSourceRefConflict(env, id, payload)) {
    return { status: "rejected", reason: SOURCE_REF_CONFLICT_REASON };
  }

  // Sama alasannya dgn createTransactionRow -- sumber kebenaran nominal
  // transfer investment->cash BUKAN payload.amount, dihitung ULANG dari
  // averageCost x unit SEBELUM UPDATE.
  const resolvedSellAmount = await resolveInvestmentSellAmount(env, {
    accountId: payload.accountId,
    transferAccountId: payload.transferAccountId ?? null,
    unit: payload.unit ?? null,
  });

  // Write-off (income/expense LANGSUNG pada akun investment, TANPA
  // transfer_account_id -- lihat konsep-investasi.md "Unit yang berubah
  // TANPA transfer kas", arah berkurang) BUKAN jalur resolveInvestmentSellAmount
  // di atas (itu khusus transfer). Dideteksi terpisah dari baris
  // investment_sales dengan price_per_unit = 0 (lihat getTransactionWriteOff).
  // amount SAMA prinsipnya dgn jual: BUKAN payload.amount dari client,
  // dihitung ulang dari averageCost x unit SAAT INI -- unit sendiri
  // dipakai apa adanya dari baris lama (form transaksi utama desktop
  // tidak pernah mengirim unit utk kasus ini, field itu tersembunyi).
  const writeOffSale = await getTransactionWriteOff(env, id);
  const resolvedWriteOffAmount =
    writeOffSale != null ? (await getAverageCostPerUnit(env, payload.accountId)) * writeOffSale.unit : null;

  const amount = resolvedSellAmount ?? resolvedWriteOffAmount ?? payload.amount;

  // LWW menang CLEAR deleted_at juga, lihat account-groups/service.ts.
  // `source`/`source_ref` cuma ditimpa kalau payload EKSPLISIT kirim
  // `source` (?12 = 1) -- penulis lain (mis. MCP PATCH) yg tidak tahu
  // provenance tidak boleh menghapus jejak 'retailku_sync' yg sudah ada.
  await env.DB.prepare(
    `UPDATE transactions
     SET type = ?1, amount = ?2, category_id = ?3, account_id = ?4, transfer_account_id = ?5,
         note = ?6, date = ?7, description = ?8, contact_id = ?9, updated_at = ?10, deleted_at = NULL,
         source = CASE WHEN ?12 = 1 THEN ?13 ELSE source END,
         source_ref = CASE WHEN ?12 = 1 THEN ?14 ELSE source_ref END,
         is_cash_neutral = CASE WHEN ?15 = 1 THEN ?16 ELSE is_cash_neutral END
     WHERE id = ?11`
  )
    .bind(
      payload.type,
      amount,
      payload.type === "transfer" ? null : payload.categoryId ?? null,
      payload.accountId ?? null,
      payload.transferAccountId ?? null,
      payload.note,
      payload.date,
      payload.description ?? null,
      resolvedContactId,
      updatedAt,
      id,
      payload.source !== undefined ? 1 : 0,
      payload.source ?? "manual",
      payload.source !== undefined ? payload.sourceRef ?? null : null,
      payload.isCashNeutral !== undefined ? 1 : 0,
      payload.isCashNeutral ? 1 : 0
    )
    .run();

  // syncSource !== 'pc': transaksi PC sudah py jalur tulis lokalnya
  // sendiri utk debts/debt_payments (apply-debt-transaction.ts, dipush
  // terpisah) -- bagian TULIS di sini (beda dari checkDebtEditAllowed
  // di atas yg SELALU jalan) khusus utk transaksi tanpa padanan lokal
  // (MCP). Lihat docs/todos/plan/fix-debts-duplikasi-sync.md.
  if (syncSource !== "pc") {
    await cleanupStaleDomainOnAccountChange(
      env,
      id,
      { account_id: existing.account_id, transfer_account_id: existing.transfer_account_id },
      { accountId: payload.accountId ?? "", transferAccountId: payload.transferAccountId ?? null }
    );

    const result = await applyDebtEditAction(env, {
      transactionId: id,
      type: payload.type,
      accountId: payload.accountId ?? "",
      transferAccountId: payload.transferAccountId ?? null,
      contactId: resolvedContactId,
      amount: payload.amount,
      date: payload.date,
      settleDebtIds: payload.settleDebtIds ?? [],
      syncSource,
      status: debtStatus,
      dangerousFieldsChanged: fieldsChanged,
    });
    if (result.status === "rejected") return result;

    // Transaksi yang sama bisa berpindah arah beli<->jual saat diedit (akun
    // ditukar) -- applyInvestmentTransactionEdit/applySellInvestmentTransactionEdit
    // di bawah masing-masing CUMA melihat tabelnya sendiri (port PERSIS
    // desktop/.../transfer/investment.ts), jadi baris lama di tabel LAWAN
    // arah baru harus dibersihkan dulu di sini atau jadi yatim. Write-off
    // TIDAK termasuk (bukan transisi purchase<->sale, lihat getTransactionWriteOff).
    if (writeOffSale == null) {
      if (resolvedSellAmount != null) {
        await detachInvestmentPurchaseForDeletedTransaction(env, id);
      } else {
        await detachInvestmentSaleForDeletedTransaction(env, id);
      }
    }

    if (writeOffSale != null) {
      // Write-off -- UPDATE in-place baris investment_sales yang sama,
      // BEDA dari applyInvestmentTransactionEdit/applySellInvestmentTransactionEdit
      // di bawah (tidak ada leg kedua, tidak ada baris investment_purchases
      // sama sekali). unit dipakai apa adanya dari baris lama (writeOffSale.unit)
      // -- form transaksi utama tidak pernah mengirim unit utk kasus ini.
      await applyWriteOffInvestmentTransactionEdit(env, {
        transactionId: id,
        accountId: payload.accountId,
        unit: writeOffSale.unit,
        syncSource,
      });
    } else if (resolvedSellAmount != null) {
      // Arah JUAL (investment -> cash, resolvedSellAmount != null berarti
      // classifyAccountPair sudah mengonfirmasi "investment-cash" di
      // resolveInvestmentSellAmount sebelumnya) -- status SELALU dipaksa
      // 'settled' (sama alasan dgn createTransactionRow: form transaksi
      // utama desktop cuma mendukung jual settled). Oversell SUDAH
      // divalidasi di precheck sebelum UPDATE baris transaksi di atas.
      await applySellInvestmentTransactionEdit(env, id, {
        transactionId: id,
        accountId: payload.accountId ?? "",
        transferAccountId: payload.transferAccountId ?? null,
        date: payload.date,
        unit: payload.unit ?? 0,
        pricePerUnit: payload.pricePerUnit ?? 0,
        status: "settled",
        syncSource,
      });
    } else {
      // Sisanya: transfer cash->investment (pembelian biasa) ATAU
      // income/expense direct-purchase (record_mode:'direct', TIDAK
      // pernah arah jual -- bug ditemukan 2026-10-08: applySellInvestmentTransactionEdit
      // SEBELUMNYA selalu dipanggil tanpa syarat di cabang ini, throw
      // "transferAccountId wajib diisi" begitu transaksi direct-purchase
      // diedit via MCP, krn transferAccountId memang selalu null utk
      // kasus ini. Field unit/harga TIDAK divalidasi terhadap nominal
      // (lihat applyInvestmentTransactionEdit), jadi tidak ada kasus
      // "diblokir"/rejected utk investment, cukup panggil langsung tanpa
      // cek hasil.
      await applyInvestmentTransactionEdit(env, {
        transactionId: id,
        type: payload.type,
        accountId: payload.accountId ?? "",
        transferAccountId: payload.transferAccountId ?? null,
        date: payload.date,
        unit: payload.unit ?? null,
        pricePerUnit: payload.pricePerUnit ?? null,
        status: payload.investmentStatus,
        syncSource,
      });
    }

    // Titip masuk/ambil keluar dana pihak ketiga jalur EDIT -- sejajar
    // applyInvestmentTransactionEdit, UPDATE in-place (bukan transfer,
    // lihat applyDirectThirdPartyTransactionEdit). Transfer third_party->
    // third_party BELUM diwiring di sini (sama alasan dgn createTransactionRow,
    // lihat docs/todos/plan/third-party-sync.md Tahap 2).
    if (payload.type !== "transfer" && payload.accountId && resolvedContactId) {
      await applyDirectThirdPartyTransactionEdit(env, {
        transactionId: id,
        type: payload.type,
        accountId: payload.accountId,
        contactId: resolvedContactId,
        amount,
        date: payload.date,
        note: payload.note,
        syncSource,
      });
    }
  }

  return { status: "ok" };
}

export type DeleteTransactionResult =
  | { status: "ok"; debtInfo: DeletedTransactionDebtInfo }
  | { status: "not_found" }
  | { status: "rejected"; reason: string };

// Soft delete, pola sama deleteAccount/deleteCategory/dst (`deleted_at`,
// BUKAN hard DELETE SQL). Tindakan thdp debt/debt_payments terkait
// TUNGGAL per role, tidak ada payload pilihan dari client -- lihat
// detachDebtForDeletedTransaction (debts/service.ts) utk detail
// lengkap tiap kasus & keputusan desain 2026-10-03.
export async function deleteTransaction(
  env: Env,
  id: string,
  syncSource: SyncSource
): Promise<DeleteTransactionResult> {
  const existing = await env.DB.prepare("SELECT id FROM transactions WHERE id = ?1 AND deleted_at IS NULL")
    .bind(id)
    .first<{ id: string }>();
  if (!existing) return { status: "not_found" };

  // Pembelian valas yang unitnya sudah terpakai penjualan tidak boleh dihapus (sisa unit akan negatif).
  // Dicek SEBELUM detach apa pun supaya reject tidak meninggalkan hapus setengah jalan.
  const forexDeleteGuard = await validateForexPurchaseDeletable(env, id);
  if (forexDeleteGuard.status === "rejected") return forexDeleteGuard;

  // Debt terkait diselesaikan SEBELUM soft-delete baris transaksi --
  // urutan tidak signifikan scr data (keduanya independen), tapi
  // konsisten dgn pola "resolve debt dulu baru commit transaksi" di
  // updateTransactionRow.
  const debtInfo = await detachDebtForDeletedTransaction(env, id);
  // Pola sama detachDebtForDeletedTransaction -- dipanggil TANPA guard
  // syncSource (beda dari applyInvestmentTransaction/Edit yg hanya utk
  // transaksi tanpa padanan lokal) krn fungsi ini CUMA soft-delete baris
  // investment_purchases turunan, tidak menyentuh/menduplikasi apa pun
  // yg desktop tulis sendiri -- aman dipanggil apa pun syncSource-nya.
  await detachInvestmentPurchaseForDeletedTransaction(env, id);
  // Sejajar detachInvestmentPurchaseForDeletedTransaction di atas, utk
  // arah jual -- juga TANPA guard syncSource sama alasannya.
  await detachInvestmentSaleForDeletedTransaction(env, id);
  // Sejajar juga -- lampiran bukan cuma soft-delete row D1 tapi ikut
  // hard-delete object R2-nya (lihat detachAttachmentsForDeletedTransaction),
  // mencegah attachment jadi orphan spt temuan dogfooding 2026-10-09.
  await detachAttachmentsForDeletedTransaction(env, id);
  // Sejajar detachInvestmentPurchaseForDeletedTransaction -- TANPA guard
  // syncSource sama alasannya (soft-delete turunan murni, aman apa pun
  // syncSource-nya). Soft-delete SEMUA baris third_party_funds milik
  // transaksi ini (1 baris direct, 2 baris transfer -- transfer belum
  // diwiring Tahap 2 tapi detach ini tetap aman no-op kalau tidak ada).
  await detachThirdPartyFundsForDeletedTransaction(env, id);
  // Valas: soft-delete riwayat beli/jual (dan transaksi pasangan penjualan), tanpa guard syncSource.
  const forexAccountIds = await detachForexForDeletedTransaction(env, id);

  const now = nowText();
  await env.DB.prepare("UPDATE transactions SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2")
    .bind(now, id)
    .run();

  // Penjualan valas yang tersisa dihitung ulang. PC/HP mengirim hasil hitungannya sendiri; menghitung di sini
  // juga bisa membuat leg selisih kurs dobel.
  if (syncSource !== "pc") {
    for (const accountId of forexAccountIds) await recalculateForexSales(env, accountId, syncSource);
  }

  return { status: "ok", debtInfo };
}

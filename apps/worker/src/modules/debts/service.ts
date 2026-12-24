import { uuidv7 } from "uuidv7";
import type { Env } from "../../shared/env";
import type { SyncSource } from "../../shared/auth";
import { classifyAccountPair, UnsupportedAccountPairError } from "./classify-account-pair";
import { resolveContactId } from "../contacts/service";
import { nowText, nowDateWib, resolveIncomingUpdatedAt, decideLww } from "../../shared/lww";
import { findMissingParent } from "../../shared/parent-check";
import type {
  CreateDirectDebtPayload,
  CreateNonCashPaymentPayload,
  CorrectDebtRemainingPayload,
  PushDebtPayload,
  PushDebtPaymentPayload,
} from "./schema";

type OngoingDebtRow = { id: string; remaining: number };

export type ApplyDebtTransactionInput = {
  transactionId: string;
  type: "income" | "expense" | "transfer";
  accountId: string;
  // Hanya terisi untuk type === 'transfer'.
  transferAccountId: string | null;
  contactId: string | null;
  amount: number;
  date: string;
  // debts.id yang dipilih utk dilunasi -- cuma dipakai kalau
  // resolveDebtTransactionOutcome menyimpulkan kind: 'settle' (lihat di
  // bawah). TIDAK ada lagi `debtAction` -- arah lahir-baru vs pelunasan
  // SEKARANG otomatis dari `debt_accounts.direction`, bukan pilihan
  // manual client (REVISI 2026-10-17).
  settleDebtIds: string[];
  // Provenance utk baris debts/debt_payments yg di-insert di sini --
  // derive dari token request (shared/auth.ts), BUKAN dari payload client.
  syncSource: SyncSource;
};

export type ApplyDebtTransactionResult =
  | { status: "ok" }
  | { status: "rejected"; reason: string };

// Logic bisnis #3 dari mcp-server-business-logic-audit.md -- port dari
// use-transaction-debt-fields.ts/pay-debt-form.tsx, yg di desktop CUMA
// validasi UI (tidak diverifikasi ulang di settleDebtsFifo). DI SINI
// jadi VALIDASI KERAS (reject 422) SEBELUM alokasi apa pun dijalankan,
// konsisten dgn pola #4 -- bukan "alokasikan sebagian lalu beri tahu
// sisa gagal" (semua atau tidak sama sekali).
export class DebtSettlementExceedsRemainingError extends Error {}

// Logic bisnis #2 dari mcp-server-business-logic-audit.md, port dari
// apply-debt-transaction.ts (DebtEditBlockedError) -- dilempar kalau
// transaksi yg jadi PRINCIPAL sebuah piutang/utang diedit pada field
// berbahaya PADAHAL piutang itu sudah dicicil transaksi lain (recreate
// akan menghapus cicilan via CASCADE).
export class DebtEditBlockedError extends Error {
  constructor() {
    super(
      "Piutang/utang ini sudah menerima cicilan dari transaksi lain — nominal/akun/kontak tidak bisa diubah dari sini."
    );
  }
}

// Port PERSIS DebtSelfSettlementError (desktop, apply-debt-transaction/edit.ts)
// -- settleDebtIds yang menyertakan piutang MILIK transaksi ini sendiri
// (role 'principal') akan gagal senyap: baris debts-nya dihapus DULU di
// applyDebtEditAction di bawah, sebelum settleDebtsFifo sempat membacanya.
export class DebtSelfSettlementError extends Error {
  constructor() {
    super(
      "Tidak bisa melunasi piutang yang berasal dari transaksi ini sendiri — pilih piutang lain, atau batalkan perubahan akun/nominal pada transaksi ini."
    );
  }
}

// Logic bisnis #7 (bagian status resolve) dari
// mcp-server-business-logic-audit.md, port dari
// use-transaction-debt-status.ts (useTransactionDebtStatus) -- versi
// Worker query D1 langsung, BUKAN dari cache React Query spt desktop.
export type TransactionDebtStatus =
  | { role: "none" }
  | { role: "principal"; debtId: string; hasPayments: boolean }
  | { role: "payment"; debtPaymentId: string; debtId: string };

// Pre-check logic #3 -- dipanggil SEBELUM insert/update baris
// `transactions`, supaya reject terjadi sebelum ada tulisan apa pun
// (hindari baris transaksi tersimpan sementara FIFO settlement-nya
// ditolak, lihat catatan atomicity di transactions/service.ts).
// settleDebtsFifo TETAP divalidasi ulang di dalam dirinya sendiri
// sbg defense-in-depth (dipanggil dari 2 jalur: create & edit).
export async function validateDebtSettlementAmount(
  env: Env,
  { amount, settleDebtIds }: { amount: number; settleDebtIds: string[] }
): Promise<ApplyDebtTransactionResult> {
  if (settleDebtIds.length === 0) return { status: "ok" };

  const placeholders = settleDebtIds.map((_, i) => `?${i + 1}`).join(", ");
  const { results: debts } = await env.DB.prepare(
    `SELECT
       debts.id,
       debts.amount - COALESCE(
         (SELECT SUM(amount) FROM debt_payments WHERE debt_payments.debt_id = debts.id),
         0
       ) AS remaining
     FROM debts
     WHERE debts.id IN (${placeholders}) AND debts.deleted_at IS NULL`
  )
    .bind(...settleDebtIds)
    .all<OngoingDebtRow>();

  const totalRemaining = debts.reduce((sum, debt) => sum + debt.remaining, 0);
  if (amount > totalRemaining) {
    return {
      status: "rejected",
      reason: "Nominal pelunasan melebihi total sisa piutang/utang yang dipilih.",
    };
  }
  return { status: "ok" };
}

// Pre-check REJECT SEBELUM SIMPAN, sama pola dgn validateDebtSettlementAmount
// di atas -- dipanggil dari transactions/service.ts SEBELUM UPDATE baris
// `transactions`, HANYA relevan utk edit (status.role === 'principal').
// settleDebtIds yang menyertakan piutang MILIK transaksi ini sendiri akan
// gagal senyap kalau lolos sampai applyDebtEditAction (baris debts-nya
// dihapus DULU di situ sebelum settleDebtsFifo sempat membacanya) --
// DebtSelfSettlementError tetap jadi defense-in-depth di situ, tapi
// precheck ini yang membuat reject terjadi SEBELUM ada tulisan apa pun.
export function validateDebtSelfSettlement(
  status: TransactionDebtStatus,
  settleDebtIds: string[]
): ApplyDebtTransactionResult {
  if (status.role === "principal" && settleDebtIds.includes(status.debtId)) {
    return { status: "rejected", reason: new DebtSelfSettlementError().message };
  }
  return { status: "ok" };
}

// Pre-check REJECT SEBELUM SIMPAN (lihat
// audit-kepatuhan-konsep-tipe-akun.md pertanyaan #4) -- dipanggil dari
// transactions/service.ts SEBELUM insert/update baris `transactions`,
// sama pola dgn validateDebtSettlementAmount di atas. Kombinasi tipe
// akun di luar cash/debt (misal investment, kalau sudah ditambahkan
// nanti) WAJIB ditolak di sini dulu -- applyDebtTransaction di bawah
// cuma jadi safety net (sudah terlambat utk reject-sebelum-simpan kalau
// baru ketahuan di situ).
export async function validateAccountPairSupported(
  env: Env,
  { type, accountId, transferAccountId }: Pick<ApplyDebtTransactionInput, "type" | "accountId" | "transferAccountId">
): Promise<ApplyDebtTransactionResult> {
  if (type !== "transfer" || transferAccountId == null) return { status: "ok" };

  const [sourceType, destinationType] = await Promise.all([
    getAccountType(env, accountId),
    getAccountType(env, transferAccountId),
  ]);
  if (sourceType == null || destinationType == null) {
    return { status: "rejected", reason: "Akun sumber/tujuan transfer tidak ditemukan." };
  }

  try {
    classifyAccountPair(sourceType, destinationType);
    return { status: "ok" };
  } catch (err) {
    if (err instanceof UnsupportedAccountPairError) {
      return { status: "rejected", reason: err.message };
    }
    throw err;
  }
}

export async function getTransactionDebtStatus(
  env: Env,
  transactionId: string
): Promise<TransactionDebtStatus> {
  const asPrincipal = await env.DB.prepare(
    "SELECT id FROM debts WHERE transaction_id = ?1 AND deleted_at IS NULL LIMIT 1"
  )
    .bind(transactionId)
    .first<{ id: string }>();

  if (asPrincipal) {
    const payments = await env.DB.prepare(
      "SELECT EXISTS(SELECT 1 FROM debt_payments WHERE debt_id = ?1) AS found"
    )
      .bind(asPrincipal.id)
      .first<{ found: number }>();
    return { role: "principal", debtId: asPrincipal.id, hasPayments: payments?.found === 1 };
  }

  const asPayment = await env.DB.prepare(
    "SELECT id, debt_id FROM debt_payments WHERE transaction_id = ?1 LIMIT 1"
  )
    .bind(transactionId)
    .first<{ id: string; debt_id: string }>();

  if (asPayment) {
    return { role: "payment", debtPaymentId: asPayment.id, debtId: asPayment.debt_id };
  }

  return { role: "none" };
}

export async function getAccountType(env: Env, accountId: string): Promise<string | null> {
  const row = await env.DB.prepare(
    "SELECT account_type FROM accounts WHERE id = ?1 AND deleted_at IS NULL"
  )
    .bind(accountId)
    .first<{ account_type: string }>();
  return row?.account_type ?? null;
}

// Port dari apply-debt-transaction/create.ts (requireDebtAccountDirection)
// desktop -- satu-satunya sumber kebenaran arah piutang/utang akun debt,
// lihat docs/concept/konsep-utang-piutang.md. `null` kalau akun belum
// punya baris `debt_accounts` sama sekali (migrasi lama belum sempat
// backfill, atau akun dibuat lewat caller yang belum kirim field
// `direction` -- lihat accounts/service.ts upsertAccount).
export async function getDebtAccountDirection(
  env: Env,
  accountId: string
): Promise<"receivable" | "payable" | null> {
  const row = await env.DB.prepare(
    "SELECT direction FROM debt_accounts WHERE account_id = ?1 AND deleted_at IS NULL"
  )
    .bind(accountId)
    .first<{ direction: "receivable" | "payable" }>();
  return row?.direction ?? null;
}

// REVISI 2026-10-17 (docs/todos/plan/debt-account-direction.md): arah
// piutang/utang SEKARANG ditentukan dari `debt_accounts.direction`
// (SATU-SATUNYA sumber kebenaran, sama persis desktop
// apply-debt-transaction/create.ts), BUKAN lagi dari `debtAction` yang
// dikirim client -- param itu DIHAPUS dari input/logic di sini (tetap
// ada di schema PushTransactionPayload demi kompatibilitas field lama,
// tapi tidak pernah dibaca lagi). Resolusi:
// - cash-debt + direction='receivable': piutang baru (perilaku lama).
// - cash-debt + direction='payable': pelunasan utang (FIFO) -- BARU,
//   sebelumnya selalu salah hardcode jadi piutang baru.
// - debt-cash + direction='payable': utang baru -- hasil akhir SAMA
//   seperti debtAction='payable' lama, sekarang otomatis.
// - debt-cash + direction='receivable': pelunasan piutang (FIFO) --
//   hasil akhir SAMA seperti debtAction='settlement' lama.
// - debt -> debt / cash -> cash / *-investment: no-op (di luar scope).
export type DebtTransactionOutcome =
  | { kind: "noop" }
  | { kind: "create"; type: "receivable" | "payable"; debtAccountId: string }
  | { kind: "settle"; debtAccountId: string }
  | { kind: "direction_missing"; debtAccountId: string };

// Dipanggil SEBELUM insert/update baris `transactions` (precheck di
// transactions/service.ts) UNTUK TAHU apakah kombinasi ini akan jadi
// settlement (butuh validateDebtSettlementAmount lebih dulu demi
// atomicity, lihat komentar createTransactionRow) -- TANPA menulis apa
// pun. `direction_missing` kalau akun debt yang terlibat belum punya
// `direction` ter-set (caller memutuskan reject/lanjut). `debtAccountId`
// disertakan di tiap outcome non-noop supaya caller tidak perlu query
// ulang `getAccountType` utk tahu akun debt mana yang relevan.
export async function resolveDebtTransactionOutcome(
  env: Env,
  input: Pick<ApplyDebtTransactionInput, "type" | "accountId" | "transferAccountId">
): Promise<DebtTransactionOutcome> {
  const { type, accountId, transferAccountId } = input;

  // Income/expense LANGSUNG pada akun debt (tanpa transfer) -- port applyDirectDebtTransaction desktop
  // (apps/desktop/src/shared/debts/apply-debt-transaction/apply-direct-debt-transaction.ts), fix 2026-11-18.
  // Sebelumnya Worker hanya menangani transfer, sehingga expense di akun Utang (payable) atau income di akun
  // Piutang (receivable) lewat MCP tersimpan sebagai transaksi TANPA catatan utang/piutang (desktop membuatnya).
  // Utang/piutang BARU: expense di akun payable, income di akun receivable. Selain itu pelunasan (FIFO).
  if (type !== "transfer") {
    if (!accountId) return { kind: "noop" };
    if ((await getAccountType(env, accountId)) !== "debt") return { kind: "noop" };
    const directDirection = await getDebtAccountDirection(env, accountId);
    if (directDirection == null) return { kind: "direction_missing", debtAccountId: accountId };

    const createsNewDirectDebt =
      (directDirection === "payable" && type === "expense") || (directDirection === "receivable" && type === "income");
    return createsNewDirectDebt
      ? { kind: "create", type: directDirection, debtAccountId: accountId }
      : { kind: "settle", debtAccountId: accountId };
  }

  if (transferAccountId == null) return { kind: "noop" };

  const [sourceType, destinationType] = await Promise.all([
    getAccountType(env, accountId),
    getAccountType(env, transferAccountId),
  ]);
  if (sourceType == null || destinationType == null) return { kind: "noop" };

  const pairKind = classifyAccountPair(sourceType, destinationType);
  if (
    pairKind === "cash-cash" ||
    pairKind === "debt-debt" ||
    pairKind === "cash-investment" ||
    pairKind === "investment-cash" ||
    pairKind === "third_party-third_party" ||
    // Pasangan valas bukan urusan logic debt. Tanpa ini jatuh ke cabang debt di bawah dan salah menuntut
    // direction akun debt.
    pairKind === "cash-forex" ||
    pairKind === "forex-cash"
  ) {
    return { kind: "noop" };
  }

  const debtAccountId = pairKind === "cash-debt" ? transferAccountId : accountId;
  const direction = await getDebtAccountDirection(env, debtAccountId);
  if (direction == null) return { kind: "direction_missing", debtAccountId };

  const createsNewDebt =
    (pairKind === "cash-debt" && direction === "receivable") || (pairKind === "debt-cash" && direction === "payable");
  return createsNewDebt ? { kind: "create", type: direction, debtAccountId } : { kind: "settle", debtAccountId };
}

// Logic bisnis #1 dari mcp-server-business-logic-audit.md, port PERSIS
// dari apps/desktop/src/shared/debts/apply-debt-transaction/create.ts
// (applyDebtTransaction) setelah revisi arah berbasis `direction` --
// lihat komentar `resolveDebtTransactionOutcome` di atas. Setelah baris
// `transactions` tersimpan, deteksi apakah transfer ini melibatkan akun
// `account_type='debt'` dan buat/update `debts`/`debt_payments`.
//
// BEDA dari desktop: modul ini adalah PEMILIK logic (dipanggil dari
// transactions/service.ts sbg PEMICU, lihat
// apps/worker/docs/rules/module-structure.md "Logic bisnis lintas-modul").
export async function applyDebtTransaction(
  env: Env,
  input: ApplyDebtTransactionInput
): Promise<ApplyDebtTransactionResult> {
  const { transactionId, contactId, amount, date, settleDebtIds, syncSource } = input;

  const outcome = await resolveDebtTransactionOutcome(env, input);

  if (outcome.kind === "noop") return { status: "ok" };

  if (outcome.kind === "direction_missing") {
    return {
      status: "rejected",
      reason: "Akun debt ini belum punya arah (Piutang/Utang) yang ditentukan -- lengkapi dulu lewat update_account sebelum dipakai di sini.",
    };
  }

  const now = new Date().toISOString().slice(0, 19).replace("T", " ");

  if (outcome.kind === "create") {
    await env.DB.prepare(
      `INSERT INTO debts
         (id, type, contact_id, amount, account_id, transaction_id, date, created_at, updated_at, sync_source)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7, ?8, ?9)`
    )
      .bind(uuidv7(), outcome.type, contactId, amount, outcome.debtAccountId, transactionId, date, now, syncSource)
      .run();
    return { status: "ok" };
  }

  // outcome.kind === "settle"
  try {
    await settleDebtsFifo(env, {
      transactionId,
      accountId: outcome.debtAccountId,
      amount,
      date,
      settleDebtIds,
      syncSource,
    });
  } catch (err) {
    if (err instanceof DebtSettlementExceedsRemainingError) {
      return {
        status: "rejected",
        reason: "Nominal pelunasan melebihi total sisa piutang/utang yang dipilih.",
      };
    }
    throw err;
  }

  return { status: "ok" };
}

async function settleDebtsFifo(
  env: Env,
  {
    transactionId,
    accountId,
    amount,
    date,
    settleDebtIds,
    syncSource,
  }: {
    transactionId: string;
    accountId: string;
    amount: number;
    date: string;
    settleDebtIds: string[];
    syncSource: SyncSource;
  }
): Promise<void> {
  if (settleDebtIds.length === 0) return;

  const placeholders = settleDebtIds.map((_, i) => `?${i + 1}`).join(", ");
  const { results: debts } = await env.DB.prepare(
    `SELECT
       debts.id,
       debts.amount - COALESCE(
         (SELECT SUM(amount) FROM debt_payments WHERE debt_payments.debt_id = debts.id),
         0
       ) AS remaining
     FROM debts
     WHERE debts.id IN (${placeholders}) AND debts.deleted_at IS NULL
     ORDER BY debts.date ASC, debts.id ASC`
  )
    .bind(...settleDebtIds)
    .all<OngoingDebtRow>();

  // Logic #3: tolak SELURUH alokasi (bukan alokasi sebagian) kalau
  // nominal pelunasan melebihi total sisa piutang/utang yang dipilih --
  // lihat komentar DebtSettlementExceedsRemainingError di atas.
  const totalRemaining = debts.reduce((sum, debt) => sum + debt.remaining, 0);
  if (amount > totalRemaining) {
    throw new DebtSettlementExceedsRemainingError();
  }

  const now = new Date().toISOString().slice(0, 19).replace("T", " ");
  let remainingToAllocate = amount;
  for (const debt of debts) {
    if (remainingToAllocate <= 0) break;
    const allocation = Math.min(debt.remaining, remainingToAllocate);
    if (allocation <= 0) continue;

    await env.DB.prepare(
      `INSERT INTO debt_payments
         (id, debt_id, amount, account_id, transaction_id, date, created_at, updated_at, sync_source)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7, ?8)`
    )
      .bind(uuidv7(), debt.id, allocation, accountId, transactionId, date, now, syncSource)
      .run();

    if (allocation >= debt.remaining) {
      await env.DB.prepare("UPDATE debts SET status = 'paid' WHERE id = ?1").bind(debt.id).run();
    }

    remainingToAllocate -= allocation;
  }
}

// Precheck READ-ONLY dari applyDebtTransactionEdit -- dipisah supaya
// bisa dipanggil UNCONDITIONAL (termasuk utk syncSource==='pc', yg
// bagian TULISnya di-skip lewat applyDebtEditAction di bawah) tanpa
// menyentuh baris debts/debt_payments sama sekali. Melempar
// DebtEditBlockedError kalau editnya harus ditolak -- caller
// (transactions/service.ts) WAJIB panggil ini SEBELUM UPDATE baris
// `transactions`, utk SEMUA syncSource, krn larangan "jangan recreate
// debt yg sudah dicicil" berlaku apa pun sumbernya.
export function checkDebtEditAllowed(status: TransactionDebtStatus, dangerousFieldsChanged: boolean): void {
  if (status.role === "principal" && dangerousFieldsChanged && status.hasPayments) {
    throw new DebtEditBlockedError();
  }
}

// Logic bisnis #2 dari mcp-server-business-logic-audit.md, port PERSIS
// dari apply-debt-transaction.ts (applyDebtTransactionEdit) -- versi
// EDIT dari applyDebtTransaction di atas, dipanggil dari
// transactions/service.ts (modul PEMICU) setelah UPDATE baris
// `transactions` berhasil DAN checkDebtEditAllowed sudah lolos:
// - role 'none': sama seperti create, langsung applyDebtTransaction.
// - role 'principal' + field berbahaya TIDAK berubah: sinkronkan
//   debts.date saja.
// - role 'principal' + field berbahaya berubah (hasPayments sudah
//   pasti false, dicegat checkDebtEditAllowed): hapus debts lama,
//   applyDebtTransaction dari nilai baru.
// - role 'payment' + field berbahaya TIDAK berubah: sinkronkan
//   debt_payments.date saja.
// - role 'payment' + field berbahaya berubah: SELALU aman recreate --
//   hapus debt_payments lama, revert debts.status ke 'ongoing' kalau
//   sempat 'paid' krn pembayaran ini, lalu applyDebtTransaction dari
//   nilai baru.
//
// HANYA dipanggil utk syncSource!=='pc' -- transaksi PC sudah py jalur
// tulis lokalnya sendiri (apply-debt-transaction.ts), lihat
// docs/todos/plan/fix-debts-duplikasi-sync.md.
export async function applyDebtEditAction(
  env: Env,
  input: ApplyDebtTransactionInput & { status: TransactionDebtStatus; dangerousFieldsChanged: boolean }
): Promise<ApplyDebtTransactionResult> {
  const { status, dangerousFieldsChanged, ...rest } = input;
  const { date } = rest;

  if (status.role === "none") {
    return applyDebtTransaction(env, rest);
  }

  if (status.role === "principal") {
    if (!dangerousFieldsChanged) {
      await env.DB.prepare("UPDATE debts SET date = ?1 WHERE id = ?2").bind(date, status.debtId).run();
      return { status: "ok" };
    }
    if (rest.settleDebtIds.includes(status.debtId)) {
      throw new DebtSelfSettlementError();
    }
    await env.DB.prepare("DELETE FROM debts WHERE id = ?1").bind(status.debtId).run();
    return applyDebtTransaction(env, rest);
  }

  // status.role === "payment"
  if (!dangerousFieldsChanged) {
    await env.DB.prepare("UPDATE debt_payments SET date = ?1 WHERE id = ?2")
      .bind(date, status.debtPaymentId)
      .run();
    return { status: "ok" };
  }

  await env.DB.prepare("DELETE FROM debt_payments WHERE id = ?1").bind(status.debtPaymentId).run();
  // Piutang induknya mungkin sempat ditandai 'paid' krn pembayaran yang
  // baru saja dihapus ini -- kalau sekarang ternyata masih ada sisa,
  // kembalikan ke 'ongoing' supaya tidak "hilang" dari daftar berjalan.
  await env.DB.prepare(
    `UPDATE debts SET status = 'ongoing'
     WHERE id = ?1 AND status = 'paid' AND amount > COALESCE(
       (SELECT SUM(amount) FROM debt_payments WHERE debt_payments.debt_id = debts.id),
       0
     )`
  )
    .bind(status.debtId)
    .run();
  return applyDebtTransaction(env, rest);
}

// Info piutang/utang terkait transaksi yg mau dihapus, dibalikin ke
// caller (transactions/service.ts) spy response DELETE bisa kasih tau
// client APA yg terjadi -- dialog PC pakai ini utk pesan spesifik
// SETELAH delete berhasil (bukan "cek dulu baru hapus" dua jalur,
// lihat keputusan di cloud-sync.md "DELETE /transactions/:id").
export type DeletedTransactionDebtInfo =
  | { role: "none" }
  | { role: "payment"; debtId: string }
  | { role: "principal"; debtId: string; hadPayments: boolean };

// Dipanggil dari transactions/service.ts SETELAH baris `transactions`
// di-soft-delete. Tindakan TUNGGAL per role (TIDAK ada pilihan client,
// beda dari deleteAccount yg py transactionAction opsional) -- piutang/
// cicilan itu sendiri TIDAK PERNAH dihapus di sini, cuma jejak
// transaction_id-nya yg dilepas/disesuaikan:
// - role 'none': no-op.
// - role 'payment': SAMA PERSIS logic revert di applyDebtTransactionEdit
//   (role='payment', dangerousFieldsChanged) -- hapus debt_payments,
//   revert debts.status ke 'ongoing' kalau sempat 'paid'. BEDA dari
//   edit: di sini TIDAK ada applyDebtTransaction lagi sesudahnya
//   (transaksinya sudah dihapus, tidak ada transfer baru utk dibuat).
// - role 'principal': debts.transaction_id SET NULL (BUKAN DELETE
//   debts) -- piutang/cicilan tetap utuh scr nominal (dihitung dari
//   debts.amount - SUM(debt_payments), independen dari transaction_id),
//   cuma kehilangan jejak transaksi ASAL. Aman baik sudah/belum dicicil
//   (keputusan 2026-10-03, lihat cloud-sync.md).
export async function detachDebtForDeletedTransaction(
  env: Env,
  transactionId: string
): Promise<DeletedTransactionDebtInfo> {
  const status = await getTransactionDebtStatus(env, transactionId);

  if (status.role === "none") {
    return { role: "none" };
  }

  if (status.role === "payment") {
    await env.DB.prepare("DELETE FROM debt_payments WHERE id = ?1").bind(status.debtPaymentId).run();
    await env.DB.prepare(
      `UPDATE debts SET status = 'ongoing'
       WHERE id = ?1 AND status = 'paid' AND amount > COALESCE(
         (SELECT SUM(amount) FROM debt_payments WHERE debt_payments.debt_id = debts.id),
         0
       )`
    )
      .bind(status.debtId)
      .run();
    return { role: "payment", debtId: status.debtId };
  }

  // status.role === "principal"
  await env.DB.prepare("UPDATE debts SET transaction_id = NULL WHERE id = ?1").bind(status.debtId).run();
  return { role: "principal", debtId: status.debtId, hadPayments: status.hasPayments };
}

export type CreateDirectDebtResult =
  | { status: "ok"; id: string }
  | { status: "stale" }
  | { status: "rejected"; reason: string };

// Port dari new-debt-form/use-create-debt.ts (record_mode === 'direct') --
// lihat audit-kepatuhan-konsep-tipe-akun.md pertanyaan #7 (paralelitas
// desktop vs Worker/MCP, gap ditutup 2026-10-03). account_id WAJIB akun
// bertipe 'debt' (prinsip #1 konsep-tipe-akun.md). Mode 'transfer' SUDAH
// bisa lewat insertTransaction (transactions/service.ts) + debtAction --
// TIDAK diulang di sini.
//
// CATATAN KOREKSI (2026-10-04): versi SEBELUMNYA fungsi ini SELALU
// transaction_id:NULL (tanpa transaksi apa pun), mereplikasi bug yang
// sama dengan createNonCashPayment/writeOffDebt SEBELUM diperbaiki --
// saldo akun debt tidak pernah ikut bertambah/berkurang padahal piutang/
// utangnya tercatat. Ditemukan telat (fix createNonCashPayment/
// writeOffDebt di hari yang sama sempat tidak ikut menyentuh fungsi ini).
// Sekarang reuse createDebtClosingTransaction yang sama, arah tanda
// KEBALIKAN dari closing (closing membawa ke nol, ini MENCIPTAKAN
// piutang/utang baru): receivable -> income (+), payable -> expense (-)
// pada akun debt itu sendiri -- lihat docs/concept/konsep-utang-piutang.md.
// Transaksi penutup HANYA dibuat saat INSERT baris baru (bukan saat
// UPDATE existing lewat LWW retry) -- transaksinya sudah dibuat sekali
// saat insert pertama, UPDATE di sini cuma menyesuaikan field non-transaksi
// (idempotent, tidak menyentuh/reset transaction_id).
export async function createDirectDebt(
  env: Env,
  payload: CreateDirectDebtPayload,
  syncSource: SyncSource
): Promise<CreateDirectDebtResult> {
  const existing = await env.DB.prepare("SELECT updated_at FROM debts WHERE id = ?1")
    .bind(payload.id)
    .first<{ updated_at: string | null }>();

  const incomingUpdatedAt = resolveIncomingUpdatedAt(payload.updatedAt);
  const decision = decideLww(incomingUpdatedAt, existing?.updated_at ?? null);
  if (decision.outcome === "stale") return { status: "stale" };

  const accountType = await getAccountType(env, payload.accountId);
  if (accountType == null) {
    return { status: "rejected", reason: "Akun tidak ditemukan." };
  }
  if (accountType !== "debt") {
    return {
      status: "rejected",
      reason: "Piutang/utang mode langsung wajib menunjuk ke akun bertipe 'debt'.",
    };
  }

  // Validasi direction vs type -- docs/todos/plan/debt-account-direction.md
  // "Worker + MCP juga kena gap yang sama". Mode 'direct' di jalur ini
  // SELALU "lahir baru" (tidak ada cabang pelunasan/FIFO, beda dari
  // applyDirectDebtTransaction desktop) -- direction akun jadi
  // SATU-SATUNYA type yang valid, tidak ada ambiguitas.
  const direction = await getDebtAccountDirection(env, payload.accountId);
  if (direction == null) {
    return {
      status: "rejected",
      reason: "Akun debt ini belum punya arah (Piutang/Utang) yang ditentukan -- lengkapi dulu lewat update_account sebelum dipakai di sini.",
    };
  }
  if (payload.type !== direction) {
    return {
      status: "rejected",
      reason: `Akun ini arahnya '${direction}', tidak cocok dengan type '${payload.type}' yang dikirim.`,
    };
  }

  const resolvedContactId = payload.contactId ?? (await resolveContactId(env, payload.contactName ?? null, syncSource));

  if (existing) {
    await env.DB.prepare(
      `UPDATE debts
       SET type = ?1, contact_id = ?2, amount = ?3, account_id = ?4, date = ?5, note = ?6,
           updated_at = ?7, deleted_at = NULL
       WHERE id = ?8`
    )
      .bind(
        payload.type,
        resolvedContactId,
        payload.amount,
        payload.accountId,
        payload.date,
        payload.note ?? null,
        decision.updatedAt,
        payload.id
      )
      .run();
    return { status: "ok", id: payload.id };
  }

  const transactionId = await createDebtClosingTransaction(env, {
    debt: { type: payload.type, contact_id: resolvedContactId, account_id: payload.accountId },
    amount: payload.amount,
    date: payload.date,
    note: payload.note ?? null,
    syncSource,
    closingDirection: "create",
  });

  const now = nowText();
  await env.DB.prepare(
    `INSERT INTO debts
       (id, type, contact_id, amount, account_id, transaction_id, date, note, created_at, updated_at, sync_source)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`
  )
    .bind(
      payload.id,
      payload.type,
      resolvedContactId,
      payload.amount,
      payload.accountId,
      transactionId,
      payload.date,
      payload.note ?? null,
      now,
      decision.updatedAt,
      syncSource
    )
    .run();

  return { status: "ok", id: payload.id };
}

type DebtForClosingRow = {
  type: "receivable" | "payable";
  contact_id: string | null;
  account_id: string | null;
};

// Transaksi "penutup"/"pembuka" LANGSUNG pada akun debt itu sendiri --
// TIDAK ada uang riil berpindah ke akun kas mana pun, tapi TETAP wajib
// lewat `transactions` (satu-satunya jalur sah mengubah accounts.balance,
// lihat docs/concept/konsep-transaksi.md "Kenapa prinsip ini sempat
// dilanggar, dan kenapa itu salah") supaya saldo akun debt ikut berubah.
// Dua arah (`closingDirection`), KEBALIKAN satu sama lain:
// - 'close' (default pelunasan/write-off): membawa saldo MENUJU NOL.
//   receivable -> expense (-), payable -> income (+). Port PERSIS dari
//   pay-debt-form/use-pay-debt.ts (cabang non_cash) & use-write-off-debt.ts.
// - 'create' (piutang/utang BARU, record_mode='direct'): MENCIPTAKAN
//   nilai baru yang "dipegang" akun debt. receivable -> income (+),
//   payable -> expense (-). Port dari new-debt-form/use-create-debt.ts.
// Dipanggil SETELAH caller memastikan `debt.account_id` tidak null
// (satu-satunya kasus tanpa transaksi penutup/pembuka adalah baris sync
// Retailku, lihat komentar di use-pay-debt.ts).
async function createDebtClosingTransaction(
  env: Env,
  {
    debt,
    amount,
    date,
    note,
    syncSource,
    closingDirection = "close",
  }: {
    debt: DebtForClosingRow & { account_id: string };
    amount: number;
    date: string;
    note: string | null;
    syncSource: SyncSource;
    closingDirection?: "close" | "create";
  }
): Promise<string> {
  const transactionId = uuidv7();
  const isReceivable = debt.type === "receivable";
  const transactionType: "income" | "expense" =
    closingDirection === "close"
      ? isReceivable
        ? "expense"
        : "income"
      : isReceivable
        ? "income"
        : "expense";
  const now = nowText();

  await env.DB.prepare(
    `INSERT INTO transactions
       (id, type, amount, category_id, account_id, transfer_account_id, note, date, description, contact_id,
        created_at, updated_at, sync_source)
     VALUES (?1, ?2, ?3, NULL, ?4, NULL, ?5, ?6, NULL, ?7, ?8, ?8, ?9)`
  )
    .bind(transactionId, transactionType, amount, debt.account_id, note ?? "", date, debt.contact_id, now, syncSource)
    .run();

  return transactionId;
}

export type CreateNonCashPaymentResult =
  | { status: "ok"; id: string }
  | { status: "stale" }
  | { status: "not_found" }
  | { status: "rejected"; reason: string };

// Port dari pay-debt-form/use-pay-debt.ts (settlement_mode === 'non_cash')
// -- pelunasan TANPA uang berpindah sama sekali (barter/pemutihan/offset).
// account_id ikut debts.account_id (akun bertipe 'debt' milik baris ini).
// Settlement 'cash' SUDAH bisa lewat insertTransaction + debtAction=settlement
// -- TIDAK diulang di sini.
//
// CATATAN KOREKSI (2026-10-04): versi SEBELUMNYA fungsi ini SELALU
// transaction_id:NULL, mereplikasi pola LAMA desktop yang sudah terbukti
// salah (lihat docs/concept/konsep-transaksi.md) -- saldo akun debt tidak
// pernah berkurang via jalur ini. Sekarang PERSIS niru use-pay-debt.ts
// revisi: ada transaksi penutup kalau account_id terisi, transaction_id
// NULL cuma tersisa utk baris dari sync Retailku (account_id NULL).
export async function createNonCashPayment(
  env: Env,
  debtId: string,
  payload: CreateNonCashPaymentPayload,
  syncSource: SyncSource
): Promise<CreateNonCashPaymentResult> {
  const debt = await env.DB.prepare(
    "SELECT type, contact_id, account_id, amount FROM debts WHERE id = ?1 AND deleted_at IS NULL"
  )
    .bind(debtId)
    .first<DebtForClosingRow & { amount: number }>();
  if (!debt) return { status: "not_found" };

  const existing = await env.DB.prepare("SELECT updated_at FROM debt_payments WHERE id = ?1")
    .bind(payload.id)
    .first<{ updated_at: string | null }>();
  const incomingUpdatedAt = resolveIncomingUpdatedAt(payload.updatedAt);
  const decision = decideLww(incomingUpdatedAt, existing?.updated_at ?? null);
  if (decision.outcome === "stale") return { status: "stale" };

  const { results: payments } = await env.DB.prepare(
    "SELECT COALESCE(SUM(amount), 0) AS paid FROM debt_payments WHERE debt_id = ?1 AND deleted_at IS NULL AND id <> ?2"
  )
    .bind(debtId, payload.id)
    .all<{ paid: number }>();
  const alreadyPaid = payments[0]?.paid ?? 0;
  const remaining = debt.amount - alreadyPaid;
  if (payload.amount > remaining) {
    return {
      status: "rejected",
      reason: "Nominal pelunasan melebihi sisa piutang/utang.",
    };
  }

  const transactionId =
    debt.account_id != null
      ? await createDebtClosingTransaction(env, {
          debt: { ...debt, account_id: debt.account_id },
          amount: payload.amount,
          date: payload.date,
          note: payload.note ?? null,
          syncSource,
        })
      : null;

  const now = nowText();
  if (existing) {
    await env.DB.prepare(
      "UPDATE debt_payments SET amount = ?1, date = ?2, note = ?3, updated_at = ?4, deleted_at = NULL WHERE id = ?5"
    )
      .bind(payload.amount, payload.date, payload.note ?? null, decision.updatedAt, payload.id)
      .run();
  } else {
    await env.DB.prepare(
      `INSERT INTO debt_payments (id, debt_id, amount, account_id, transaction_id, date, note, created_at, updated_at, sync_source)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`
    )
      .bind(
        payload.id,
        debtId,
        payload.amount,
        debt.account_id,
        transactionId,
        payload.date,
        payload.note ?? null,
        now,
        decision.updatedAt,
        syncSource
      )
      .run();
  }

  if (payload.amount >= remaining) {
    await env.DB.prepare("UPDATE debts SET status = 'paid' WHERE id = ?1").bind(debtId).run();
  }

  return { status: "ok", id: payload.id };
}

export type WriteOffDebtResult =
  | { status: "ok"; transactionId: string | null }
  | { status: "not_found" }
  | { status: "rejected"; reason: string };

// Port PERSIS dari use-write-off-debt.ts -- tandai piutang/utang
// `status='written_off'` (diikhlaskan, BUKAN pelunasan penuh biasa).
// Reuse createDebtClosingTransaction (logic identik dgn cabang non_cash
// di createNonCashPayment) -- transaksi penutup WAJIB dibuat sebesar
// sisa, supaya saldo akun debt ikut ke nol.
//
// BEDA dari createNonCashPayment: account_id NULL (baris sync Retailku)
// di SINI direject KERAS (422), BUKAN diam-diam skip transaksi penutup
// -- desktop (use-write-off-debt.ts baris 31-35) throw Error eksplisit
// utk kasus ini, jadi PERSIS diikuti di sini, BUKAN disamakan dgn
// keputusan createNonCashPayment yg sengaja mengizinkan tanpa transaksi.
export async function writeOffDebt(
  env: Env,
  debtId: string,
  syncSource: SyncSource
): Promise<WriteOffDebtResult> {
  const debt = await env.DB.prepare(
    "SELECT type, contact_id, account_id, amount FROM debts WHERE id = ?1 AND deleted_at IS NULL"
  )
    .bind(debtId)
    .first<DebtForClosingRow & { amount: number }>();
  if (!debt) return { status: "not_found" };

  if (debt.account_id == null) {
    return {
      status: "rejected",
      reason: "Piutang/utang dari sinkronisasi Retailku belum bisa dihapuskan dari sini.",
    };
  }

  const { results: payments } = await env.DB.prepare(
    "SELECT COALESCE(SUM(amount), 0) AS paid FROM debt_payments WHERE debt_id = ?1 AND deleted_at IS NULL"
  )
    .bind(debtId)
    .all<{ paid: number }>();
  const remaining = debt.amount - (payments[0]?.paid ?? 0);

  // No-op kalau sudah lunas/habis, PERSIS use-write-off-debt.ts baris 36
  // (bukan reject -- caller mungkin memanggil ulang tanpa tahu status
  // terbaru, biarkan idempotent).
  if (remaining <= 0) {
    await env.DB.prepare("UPDATE debts SET status = 'written_off' WHERE id = ?1").bind(debtId).run();
    return { status: "ok", transactionId: null };
  }

  const now = nowText();
  const date = nowDateWib();
  const transactionId = await createDebtClosingTransaction(env, {
    debt: { ...debt, account_id: debt.account_id },
    amount: remaining,
    date,
    note: "Penutup piutang/utang dihapuskan",
    syncSource,
  });

  await env.DB.prepare(
    `INSERT INTO debt_payments (id, debt_id, amount, account_id, transaction_id, date, created_at, updated_at, sync_source)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7, ?8)`
  )
    .bind(uuidv7(), debtId, remaining, debt.account_id, transactionId, date, now, syncSource)
    .run();

  await env.DB.prepare("UPDATE debts SET status = 'written_off' WHERE id = ?1").bind(debtId).run();

  return { status: "ok", transactionId };
}

// Sumber kebenaran tunggal "remaining" -- SAMA PERSIS subquery yang
// diulang di validateDebtSettlementAmount/settleDebtsFifo di atas, cuma
// dibungkus jadi helper utk dipakai correctDebtRemaining (butuh dipanggil
// DUA kali: sebelum hitung diff, dan setelah tulis utk guard rollback).
async function getDebtRemaining(env: Env, debtId: string): Promise<number> {
  const row = await env.DB.prepare(
    `SELECT debts.amount - COALESCE(
       (SELECT SUM(amount) FROM debt_payments WHERE debt_payments.debt_id = debts.id), 0
     ) AS remaining
     FROM debts WHERE debts.id = ?1`
  )
    .bind(debtId)
    .first<{ remaining: number }>();
  return row?.remaining ?? 0;
}

export type CorrectDebtRemainingResult =
  | { status: "not_found" }
  | { status: "no_change" }
  | { status: "rejected"; reason: string }
  | {
      status: "ok";
      transactionId: string;
      direction: "increase" | "decrease";
      diff: number;
      debtPaymentId: string | null;
      debtAmountAdjustmentId: string | null;
    };

export class DebtRemainingCorrectionMismatchError extends Error {
  constructor(expectedRemaining: number, actualRemaining: number) {
    super(
      `Koreksi nominal gagal -- ditemukan inkonsistensi internal (sisa seharusnya ${expectedRemaining}, hasil hitung ulang ${actualRemaining}). Perubahan dibatalkan, tidak ada data yang tersimpan.`
    );
    this.name = "DebtRemainingCorrectionMismatchError";
  }
}

// Port PERSIS dari apps/desktop/src/shared/debts/correct-debt-remaining.ts
// (correctDebtRemaining) -- koreksi granular per baris `debts` (BEDA dari
// correctAccountBalance di accounts/service.ts, yang menolak TOTAL akun
// bertipe 'debt', lihat isAccountTypeRestrictedFromDirectTransaction).
// User input "Sisa yang Seharusnya" (targetRemaining), bukan selisih --
// pola sama "Saldo Seharusnya" di jalur Koreksi Saldo lain.
//
// Dua arah, KEBALIKAN satu sama lain:
// - turun (sisa baru < sisa sekarang): reuse pola createNonCashPayment --
//   insert transaksi closing + debt_payments, tandai 'paid' kalau sisa
//   baru <= 0.
// - naik (sisa baru > sisa sekarang): transaksi closing arah 'create'
//   (createDebtClosingTransaction) + UPDATE debts.amount LANGSUNG +
//   insert debt_amount_adjustments (linkage audit trail, migrasi
//   schema/0009_debt_amount_adjustments.sql -- supaya transaksi ini
//   TIDAK salah terdeteksi yatim oleh fitur konsistensi manapun yang
//   nanti dibuat di sisi Worker, sama alasan penambahan tabel ini di
//   desktop, lihat apps/desktop/docs/todos/plan/
//   balance-correction-derived-data-consistency.md).
//
// GUARD ROLLBACK MANUAL setelah tulis (BUKAN D1Database.batch()) --
// keputusan sengaja supaya konsisten dgn SELURUH pola Worker yang sudah
// ada (settleDebtsFifo, applySellInvestmentTransaction dkk SAMA SEKALI
// tidak pernah pakai batch/transaction D1), bukan krn D1 tidak mendukung
// atomicity sungguhan (D1 PUNYA batch() yang atomik, cuma belum ada
// precedent pemakaiannya di codebase ini) -- lihat diskusi di
// apps/desktop/docs/todos/plan/balance-correction-derived-data-consistency.md
// butir 9. Hitung ulang getDebtRemaining() setelah tulis, kalau tidak
// cocok dgn targetRemaining (artinya bug internal, bukan salah input
// user), DELETE/UPDATE eksplisit membalik efek tulisan di atas, lempar
// DebtRemainingCorrectionMismatchError (controller map ke 422).
export async function correctDebtRemaining(
  env: Env,
  debtId: string,
  payload: CorrectDebtRemainingPayload,
  syncSource: SyncSource
): Promise<CorrectDebtRemainingResult> {
  const debt = await env.DB.prepare(
    "SELECT type, contact_id, account_id, amount FROM debts WHERE id = ?1 AND deleted_at IS NULL"
  )
    .bind(debtId)
    .first<DebtForClosingRow & { amount: number }>();
  if (!debt) return { status: "not_found" };

  if (debt.account_id == null) {
    return {
      status: "rejected",
      reason: "Piutang/utang dari sinkronisasi Retailku belum bisa dikoreksi dari sini.",
    };
  }

  const currentRemaining = await getDebtRemaining(env, debtId);
  const diff = payload.targetRemaining - currentRemaining;
  if (diff === 0) return { status: "no_change" };

  const isDecrease = diff < 0;
  const amount = Math.abs(diff);

  if (isDecrease) {
    const transactionId = await createDebtClosingTransaction(env, {
      debt: { ...debt, account_id: debt.account_id },
      amount,
      date: payload.date,
      note: payload.note,
      syncSource,
    });

    const debtPaymentId = uuidv7();
    const now = nowText();
    await env.DB.prepare(
      `INSERT INTO debt_payments (id, debt_id, amount, account_id, transaction_id, date, note, created_at, updated_at, sync_source)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8, ?9)`
    )
      .bind(debtPaymentId, debtId, amount, debt.account_id, transactionId, payload.date, payload.note, now, syncSource)
      .run();

    const statusShouldBePaid = payload.targetRemaining <= 0;
    if (statusShouldBePaid) {
      await env.DB.prepare("UPDATE debts SET status = 'paid' WHERE id = ?1").bind(debtId).run();
    }

    const actualRemaining = await getDebtRemaining(env, debtId);
    if (actualRemaining !== payload.targetRemaining) {
      if (statusShouldBePaid) {
        await env.DB.prepare("UPDATE debts SET status = 'ongoing' WHERE id = ?1").bind(debtId).run();
      }
      await env.DB.prepare("DELETE FROM debt_payments WHERE id = ?1").bind(debtPaymentId).run();
      await env.DB.prepare("DELETE FROM transactions WHERE id = ?1").bind(transactionId).run();
      throw new DebtRemainingCorrectionMismatchError(payload.targetRemaining, actualRemaining);
    }

    return {
      status: "ok",
      transactionId,
      direction: "decrease",
      diff,
      debtPaymentId,
      debtAmountAdjustmentId: null,
    };
  }

  const transactionId = await createDebtClosingTransaction(env, {
    debt: { ...debt, account_id: debt.account_id },
    amount,
    date: payload.date,
    note: payload.note,
    syncSource,
    closingDirection: "create",
  });

  await env.DB.prepare("UPDATE debts SET amount = amount + ?1 WHERE id = ?2").bind(diff, debtId).run();

  const debtAmountAdjustmentId = uuidv7();
  const now = nowText();
  await env.DB.prepare(
    `INSERT INTO debt_amount_adjustments (id, debt_id, transaction_id, delta, date, created_at, updated_at, sync_source)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6, ?7)`
  )
    .bind(debtAmountAdjustmentId, debtId, transactionId, diff, payload.date, now, syncSource)
    .run();

  const actualRemaining = await getDebtRemaining(env, debtId);
  if (actualRemaining !== payload.targetRemaining) {
    await env.DB.prepare("DELETE FROM debt_amount_adjustments WHERE id = ?1").bind(debtAmountAdjustmentId).run();
    await env.DB.prepare("UPDATE debts SET amount = amount - ?1 WHERE id = ?2").bind(diff, debtId).run();
    await env.DB.prepare("DELETE FROM transactions WHERE id = ?1").bind(transactionId).run();
    throw new DebtRemainingCorrectionMismatchError(payload.targetRemaining, actualRemaining);
  }

  return {
    status: "ok",
    transactionId,
    direction: "increase",
    diff,
    debtPaymentId: null,
    debtAmountAdjustmentId,
  };
}

export type PushDebtResult =
  | { status: "ok"; id: string }
  | { status: "stale" }
  | { status: "rejected"; reason: string };

// Upsert-by-id MURNI utk baris debts yg desktop SUDAH buat sendiri
// (apply-debt-transaction.ts lokal) -- BEDA dari createDirectDebt:
// TIDAK PERNAH membuat transaksi closing (transactionId SUDAH ada,
// adalah transaksi transfer itu sendiri, bukan transaksi baru).
// Dipanggil HANYA dari endpoint POST /debts/push, HANYA relevan utk
// syncSource==='pc' (lihat router.ts) -- payload dipakai APA ADANYA
// (termasuk id, transactionId), bukan di-derive ulang di sini.
export async function pushDebtFromPc(
  env: Env,
  payload: PushDebtPayload,
  syncSource: SyncSource
): Promise<PushDebtResult> {
  const existing = await env.DB.prepare("SELECT updated_at FROM debts WHERE id = ?1")
    .bind(payload.id)
    .first<{ updated_at: string | null }>();

  const incomingUpdatedAt = resolveIncomingUpdatedAt(payload.updatedAt);
  const decision = decideLww(incomingUpdatedAt, existing?.updated_at ?? null);
  if (decision.outcome === "stale") return { status: "stale" };

  const missingParent = await findMissingParent(env, [
    { table: "contacts", id: payload.contactId, label: "Kontak" },
    { table: "accounts", id: payload.accountId, label: "Akun" },
    { table: "transactions", id: payload.transactionId, label: "Transaksi" },
  ]);
  if (missingParent) return { status: "rejected", reason: missingParent };

  const now = nowText();
  if (existing) {
    // `source`/`source_ref` cuma ditimpa kalau payload EKSPLISIT kirim
    // `source` -- PERSIS pola updateTransactionRow (transactions/service.ts),
    // supaya push yg tidak tahu provenance tidak menghapus jejak
    // 'retailku_sync' yg sudah ada.
    await env.DB.prepare(
      `UPDATE debts
       SET type = ?1, contact_id = ?2, amount = ?3, account_id = ?4, transaction_id = ?5,
           status = ?6, note = ?7, date = ?8, updated_at = ?9, deleted_at = NULL,
           source = CASE WHEN ?11 = 1 THEN ?12 ELSE source END,
           source_ref = CASE WHEN ?11 = 1 THEN ?13 ELSE source_ref END
       WHERE id = ?10`
    )
      .bind(
        payload.type,
        payload.contactId ?? null,
        payload.amount,
        payload.accountId ?? null,
        payload.transactionId,
        payload.status ?? "ongoing",
        payload.note ?? null,
        payload.date,
        decision.updatedAt,
        payload.id,
        payload.source !== undefined ? 1 : 0,
        payload.source ?? "manual",
        payload.source !== undefined ? payload.sourceRef ?? null : null
      )
      .run();
    return { status: "ok", id: payload.id };
  }

  await env.DB.prepare(
    `INSERT INTO debts
       (id, type, contact_id, amount, account_id, transaction_id, status, note, date, created_at, updated_at, sync_source,
        source, source_ref)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)`
  )
    .bind(
      payload.id,
      payload.type,
      payload.contactId ?? null,
      payload.amount,
      payload.accountId ?? null,
      payload.transactionId,
      payload.status ?? "ongoing",
      payload.note ?? null,
      payload.date,
      now,
      decision.updatedAt,
      syncSource,
      payload.source ?? "manual",
      payload.source !== undefined ? payload.sourceRef ?? null : null
    )
    .run();

  return { status: "ok", id: payload.id };
}

// Sejajar pushDebtFromPc, utk debt_payments. debtId WAJIB SUDAH ada
// (FK) -- kalau race push debt vs push payment belum selesai, INSERT
// akan gagal FK constraint (sama pola spt categoryId di
// transactions/service.ts, caller/retry queue yg handle).
export async function pushDebtPaymentFromPc(
  env: Env,
  payload: PushDebtPaymentPayload,
  syncSource: SyncSource
): Promise<PushDebtResult> {
  const existing = await env.DB.prepare("SELECT updated_at FROM debt_payments WHERE id = ?1")
    .bind(payload.id)
    .first<{ updated_at: string | null }>();

  const incomingUpdatedAt = resolveIncomingUpdatedAt(payload.updatedAt);
  const decision = decideLww(incomingUpdatedAt, existing?.updated_at ?? null);
  if (decision.outcome === "stale") return { status: "stale" };

  const missingParent = await findMissingParent(env, [
    { table: "debts", id: payload.debtId, label: "Utang/piutang" },
    { table: "accounts", id: payload.accountId, label: "Akun" },
    { table: "transactions", id: payload.transactionId, label: "Transaksi" },
  ]);
  if (missingParent) return { status: "rejected", reason: missingParent };

  const now = nowText();
  if (existing) {
    await env.DB.prepare(
      `UPDATE debt_payments
       SET debt_id = ?1, amount = ?2, account_id = ?3, transaction_id = ?4, note = ?5, date = ?6,
           updated_at = ?7, deleted_at = NULL,
           source = CASE WHEN ?9 = 1 THEN ?10 ELSE source END,
           source_ref = CASE WHEN ?9 = 1 THEN ?11 ELSE source_ref END
       WHERE id = ?8`
    )
      .bind(
        payload.debtId,
        payload.amount,
        payload.accountId ?? null,
        payload.transactionId ?? null,
        payload.note ?? null,
        payload.date,
        decision.updatedAt,
        payload.id,
        payload.source !== undefined ? 1 : 0,
        payload.source ?? "manual",
        payload.source !== undefined ? payload.sourceRef ?? null : null
      )
      .run();
    return { status: "ok", id: payload.id };
  }

  await env.DB.prepare(
    `INSERT INTO debt_payments
       (id, debt_id, amount, account_id, transaction_id, note, date, created_at, updated_at, sync_source,
        source, source_ref)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)`
  )
    .bind(
      payload.id,
      payload.debtId,
      payload.amount,
      payload.accountId ?? null,
      payload.transactionId ?? null,
      payload.note ?? null,
      payload.date,
      now,
      decision.updatedAt,
      syncSource,
      payload.source ?? "manual",
      payload.source !== undefined ? payload.sourceRef ?? null : null
    )
    .run();

  return { status: "ok", id: payload.id };
}

export type DeletePushedDebtResult = { status: "ok" } | { status: "not_found" };

// Soft-delete murni utk baris debts yg PC hapus lokal sbg bagian dari
// RECREATE (applyDebtTransactionEdit: field berbahaya berubah -> hapus
// debt lama, applyDebtTransaction insert baru dgn id BARU). TANPA efek
// samping ke tabel lain (BEDA dari detachDebtForDeletedTransaction yg
// khusus utk delete TRANSAKSI) -- baris debts yg dihapus di sini SUDAH
// tidak py cicilan (dijamin checkDebtEditAllowed di transactions/service.ts
// SEBELUM desktop sampai menghapus lokal), jadi tidak ada debt_payments
// yg perlu diurus. Ditemukan 2026-10-05 lewat test manual: tanpa ini,
// baris lama menumpuk selamanya di D1 krn /debts/push cuma upsert-by-id,
// tidak pernah tahu id LAMA harus dihapus saat desktop ganti ke id baru.
export async function deletePushedDebt(env: Env, id: string): Promise<DeletePushedDebtResult> {
  const existing = await env.DB.prepare("SELECT id FROM debts WHERE id = ?1 AND deleted_at IS NULL")
    .bind(id)
    .first<{ id: string }>();
  if (!existing) return { status: "not_found" };

  const now = nowText();
  await env.DB.prepare("UPDATE debts SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2").bind(now, id).run();
  return { status: "ok" };
}

// Sejajar deletePushedDebt, utk debt_payments. Sama alasannya: baris yg
// dihapus di sini adalah hasil RECREATE (applyDebtTransactionEdit role
// 'payment', dangerousFieldsChanged -- SELALU aman recreate, lihat
// komentar di apply-debt-transaction.ts lokal), bukan hasil hapus
// transaksi (itu jalur detachDebtForDeletedTransaction).
export async function deletePushedDebtPayment(env: Env, id: string): Promise<DeletePushedDebtResult> {
  const existing = await env.DB.prepare("SELECT id FROM debt_payments WHERE id = ?1 AND deleted_at IS NULL")
    .bind(id)
    .first<{ id: string }>();
  if (!existing) return { status: "not_found" };

  const now = nowText();
  await env.DB.prepare("UPDATE debt_payments SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2")
    .bind(now, id)
    .run();
  return { status: "ok" };
}

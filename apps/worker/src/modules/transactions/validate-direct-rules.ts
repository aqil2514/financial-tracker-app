import type { Env } from "../../shared/env";
import { getDebtAccountDirection } from "../debts/service";
import { checkTransactionRules } from "./transaction-rules";
import type { PushTransactionPayload } from "./schema";

// Aturan untuk transaksi yang TIDAK lewat aplikasi (MCP). PC/HP sudah memeriksa di form-nya sendiri dan
// menulis catatan turunannya sendiri; menolak kirimannya hanya membuat baris tersangkut di antrean sync.

type Payload = Omit<PushTransactionPayload, "id">;

async function accountType(env: Env, id: string | null | undefined): Promise<string | null> {
  if (!id) return null;
  const row = await env.DB.prepare("SELECT account_type FROM accounts WHERE id = ?1")
    .bind(id)
    .first<{ account_type: string }>();
  return row?.account_type ?? null;
}

const positive = (value: number | null | undefined) => typeof value === "number" && value > 0;

export async function validateDirectRules(
  env: Env,
  payload: Payload,
  { isNew }: { isNew: boolean }
): Promise<string | null> {
  const source = await accountType(env, payload.accountId);
  const destination = payload.type === "transfer" ? await accountType(env, payload.transferAccountId) : null;

  const general = checkTransactionRules({
    type: payload.type,
    amount: payload.amount,
    accountId: payload.accountId,
    transferAccountId: payload.transferAccountId ?? null,
    accountType: source,
    // Kecocokan kategori sudah diperiksa validateCategoryExists di service.
    categoryType: null,
  });
  if (general) return general;

  const hasContact = Boolean(payload.contactId || payload.contactName?.trim());

  if (source === "third_party" || destination === "third_party") {
    if (payload.type === "transfer") {
      return "Pindah dana titipan butuh pemiliknya, lakukan dari layar Dana Pihak Ketiga di aplikasi";
    }
    if (!hasContact) return "Kontak (pemilik titipan) wajib diisi untuk akun dana pihak ketiga";
  }

  const debtDebt = source === "debt" && destination === "debt";
  if (!debtDebt && (source === "debt" || destination === "debt")) {
    if (!hasContact) return "Kontak wajib diisi untuk transaksi yang melibatkan akun utang piutang";

    const debtAccountId = source === "debt" ? payload.accountId : (payload.transferAccountId as string);
    const direction = await getDebtAccountDirection(env, debtAccountId);
    const settles =
      payload.type === "transfer"
        ? (destination === "debt" && direction === "payable") || (source === "debt" && direction === "receivable")
        : (payload.type === "income" && direction === "payable") ||
          (payload.type === "expense" && direction === "receivable");
    if (isNew && settles && !payload.settleDebtIds?.length) {
      return "Pilih minimal satu piutang/utang yang dilunasi (settleDebtIds)";
    }
  }

  // Pembelian langsung dan write-off lewat transaksi biasa tidak membuat catatan investasinya di sini.
  if (isNew && payload.type !== "transfer" && source === "investment") {
    return "Untuk akun investasi pakai pembelian langsung atau write-off investasi, bukan transaksi biasa";
  }

  if (payload.type === "transfer" && source === "investment" && destination === "cash") {
    if (!positive(payload.unit) || !positive(payload.pricePerUnit)) {
      return "Jumlah unit dan harga jual per unit wajib diisi untuk penjualan investasi";
    }
  }
  if (payload.type === "transfer" && source === "cash" && destination === "investment") {
    if (payload.investmentStatus === "settled" && (!positive(payload.unit) || !positive(payload.pricePerUnit))) {
      return "Jumlah unit dan harga per unit wajib diisi untuk status settled";
    }
  }

  return null;
}

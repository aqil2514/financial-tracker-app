// Aturan umum transaksi, lihat docs/concept/aturan-transaksi.md. Salinan fungsi ini ada di desktop dan mobile
// (shared/transactions/transaction-rules.ts) -- ubah ketiganya bersamaan, termasuk test-nya.

export type RuleTransaction = {
  type: "income" | "expense" | "transfer";
  amount: number;
  accountId: string;
  transferAccountId: string | null;
  accountType: string | null;
  categoryType: "income" | "expense" | null;
};

export function checkTransactionRules(t: RuleTransaction): string | null {
  // Nominal 0 hanya sah untuk perolehan investasi tanpa kas (hibah).
  const freeInvestment = t.type === "income" && t.accountType === "investment";
  if (t.amount < 0 || (t.amount === 0 && !freeInvestment)) return "Nominal harus lebih dari 0";

  if (t.type === "transfer") {
    if (!t.transferAccountId) return "Akun tujuan wajib diisi";
    if (t.transferAccountId === t.accountId) return "Akun tujuan harus berbeda dari akun sumber";
  } else if (t.categoryType != null && t.categoryType !== t.type) {
    return "Tipe kategori tidak sesuai dengan tipe transaksi, pilih ulang kategorinya";
  }

  return null;
}

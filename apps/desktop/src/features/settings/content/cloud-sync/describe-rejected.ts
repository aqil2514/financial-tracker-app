/** Nama ramah dan halaman asal tiap tabel yang bisa ditolak saat sinkronisasi. */
const TABLES: Record<string, { label: string; href: string }> = {
  transactions: { label: "Transaksi", href: "/transactions" },
  transaction_attachments: { label: "Lampiran", href: "/transactions" },
  transaction_labels: { label: "Label transaksi", href: "/transactions" },
  accounts: { label: "Akun", href: "/master-data/accounts" },
  account_labels: { label: "Label akun", href: "/master-data/accounts" },
  account_groups: { label: "Grup akun", href: "/master-data/account-groups" },
  categories: { label: "Kategori", href: "/master-data/categories" },
  category_labels: { label: "Label kategori", href: "/master-data/categories" },
  category_periods: { label: "Periode kategori", href: "/master-data/categories?tab=period" },
  contacts: { label: "Nama pihak", href: "/master-data/contacts" },
  labels: { label: "Label", href: "/master-data/labels" },
  debts: { label: "Utang piutang", href: "/debts" },
  debt_payments: { label: "Pembayaran utang piutang", href: "/debts" },
  investment_accounts: { label: "Akun investasi", href: "/investments" },
  investment_purchases: { label: "Pembelian investasi", href: "/investments" },
  investment_sales: { label: "Penjualan investasi", href: "/investments" },
  forex_accounts: { label: "Akun valas", href: "/forex" },
  forex_purchases: { label: "Pembelian valas", href: "/forex" },
  forex_sales: { label: "Penjualan valas", href: "/forex" },
  third_party_funds: { label: "Dana pihak ketiga", href: "/third-party" },
};

export function describeRejected(tableName: string, rowId: string, detail: string | undefined) {
  const table = TABLES[tableName];
  return {
    title: `${table?.label ?? tableName} · ${detail ?? rowId}`,
    href: table?.href,
  };
}

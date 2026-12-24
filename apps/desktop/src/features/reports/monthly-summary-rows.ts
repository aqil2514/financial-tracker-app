export type MonthlySummaryRow = {
  month: string;
  income: number;
  expense: number;
};

/** Selalu `months` bulan berurutan berakhir di bulan `now` (waktu lokal);
 * bulan tanpa transaksi diisi 0, bulan di luar rentang diabaikan. */
export function buildMonthlySummaryRows(
  rows: { month: string; type: "income" | "expense"; total: number }[],
  months: number,
  now: Date = new Date()
): MonthlySummaryRow[] {
  const result: MonthlySummaryRow[] = [];
  for (let offset = months - 1; offset >= 0; offset--) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    result.push({ month, income: 0, expense: 0 });
  }
  const byMonth = new Map(result.map((row) => [row.month, row]));
  for (const row of rows) {
    const entry = byMonth.get(row.month);
    if (entry) entry[row.type] = row.total;
  }
  return result;
}

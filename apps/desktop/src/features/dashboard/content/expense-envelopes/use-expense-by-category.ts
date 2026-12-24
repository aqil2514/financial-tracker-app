import { useQuery } from "@tanstack/react-query";
import { getDb } from "@/lib/db";
import { currentMonthSummaryQueryKey } from "../current-month-summary/use-current-month-summary";

export type ExpenseByCategoryRow = {
  category_id: string | null;
  total: number;
};

// Turunan dari currentMonthSummaryQueryKey supaya ikut ter-invalidate saat
// transaksi berubah (QUERY_DEPENDENCIES.transactions).
export const expenseByCategoryQueryKey = [...currentMonthSummaryQueryKey, "expense-by-category"];

/** Pengeluaran bulan berjalan per kategori. Filter sama persis dengan
 * useCurrentMonthSummary, jadi jumlah semua baris = "Keluar" di kartu
 * utama Beranda. */
export function useExpenseByCategory() {
  return useQuery({
    queryKey: expenseByCategoryQueryKey,
    queryFn: async () => {
      const db = await getDb();
      return db.select<ExpenseByCategoryRow[]>(
        `SELECT transactions.category_id as category_id, SUM(amount) as total
         FROM transactions
         JOIN accounts ON accounts.id = transactions.account_id
         WHERE type = 'expense'
           AND is_cash_neutral = 0
           AND accounts.account_type != 'third_party'
           AND strftime('%Y-%m', date) = strftime('%Y-%m', 'now', 'localtime')
         GROUP BY transactions.category_id
         ORDER BY total DESC`
      );
    },
  });
}

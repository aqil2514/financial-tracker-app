import { useQuery } from "@tanstack/react-query";
import { getDb } from "@/lib/db";
import { currentMonthSummaryQueryKey } from "./use-current-month-summary";

// Turunan dari currentMonthSummaryQueryKey supaya ikut ter-invalidate saat
// transaksi berubah.
export const previousMonthExpenseQueryKey = [...currentMonthSummaryQueryKey, "previous-month-expense"];

/** Pengeluaran bulan lalu dari tanggal 1 sampai tanggal yang sama dengan hari
 * ini, dengan filter yang sama seperti useCurrentMonthSummary. */
export function usePreviousMonthExpense() {
  return useQuery({
    queryKey: previousMonthExpenseQueryKey,
    queryFn: async () => {
      const db = await getDb();
      const rows = await db.select<{ total: number | null }[]>(
        `SELECT SUM(amount) as total
         FROM transactions
         JOIN accounts ON accounts.id = transactions.account_id
         WHERE type = 'expense'
           AND is_cash_neutral = 0
           AND accounts.account_type != 'third_party'
           AND strftime('%Y-%m', date) = strftime('%Y-%m', 'now', 'localtime', 'start of month', '-1 month')
           AND strftime('%d', date) <= strftime('%d', 'now', 'localtime')`
      );
      return rows[0]?.total ?? 0;
    },
  });
}

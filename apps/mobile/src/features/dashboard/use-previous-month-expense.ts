import { useCallback } from "react";
import { useDatabase } from "@/lib/database";
import { EXCLUDE_THIRD_PARTY_TRANSACTIONS_SQL } from "@/shared/third-party-funds";
import { currentMonth, shiftMonth, toLocalDate } from "@/lib/utils";
import { useReportQuery } from "@/features/reports/shared/use-report-query";

// Pengeluaran bulan lalu dari tanggal 1 sampai tanggal yang sama dengan hari ini,
// filter sama dengan desktop (use-previous-month-expense.ts).
export function usePreviousMonthExpense() {
  const db = useDatabase();
  const previousMonth = shiftMonth(currentMonth(), -1);
  const from = `${previousMonth}-01`;
  const to = `${previousMonth}-${toLocalDate().slice(8, 10)}`;

  const fetcher = useCallback(async () => {
    const row = await db.getFirstAsync<{ total: number | null }>(
      `SELECT SUM(amount) AS total
       FROM transactions
       WHERE type = 'expense'
         AND is_cash_neutral = 0
         AND ${EXCLUDE_THIRD_PARTY_TRANSACTIONS_SQL}
         AND date(date) BETWEEN ? AND ?`,
      [from, to]
    );
    return row?.total ?? 0;
  }, [db, from, to]);

  return useReportQuery(`${from}|${to}`, fetcher, 0);
}

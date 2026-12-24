import { useQuery } from "@tanstack/react-query";
import { getDb } from "@/lib/db";
import { buildMonthlySummaryRows, type MonthlySummaryRow } from "./monthly-summary-rows";

export type { MonthlySummaryRow };

export const monthlySummaryQueryKey = ["reports", "monthly-summary"];

export function useMonthlySummary(months: number) {
  return useQuery({
    queryKey: [...monthlySummaryQueryKey, months],
    queryFn: async () => {
      const db = await getDb();
      const rows = await db.select<
        { month: string; type: "income" | "expense"; total: number }[]
      >(
        `SELECT strftime('%Y-%m', date) as month, type, SUM(amount) as total
         FROM transactions
         JOIN accounts ON accounts.id = transactions.account_id
         WHERE type IN ('income', 'expense')
           AND is_cash_neutral = 0
           AND accounts.account_type != 'third_party'
           AND date >= strftime('%Y-%m', 'now', 'localtime', '-' || $1 || ' months') || '-01'
         GROUP BY month, type
         ORDER BY month ASC`,
        [months - 1]
      );

      return buildMonthlySummaryRows(rows, months);
    },
  });
}

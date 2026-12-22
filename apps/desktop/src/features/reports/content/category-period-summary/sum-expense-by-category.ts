import type { Transaction } from "@/lib/db";

export function sumExpenseByCategory(
  transactions: Pick<Transaction, "type" | "category_id" | "amount">[]
) {
  const totals = new Map<string | null, number>();
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const key = tx.category_id ?? null;
    totals.set(key, (totals.get(key) ?? 0) + tx.amount);
  }
  return Array.from(totals, ([categoryId, total]) => ({ categoryId, total })).sort(
    (a, b) => b.total - a.total
  );
}

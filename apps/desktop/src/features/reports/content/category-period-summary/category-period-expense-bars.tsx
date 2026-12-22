"use client";

import { QueryState } from "@/components/query-state";
import { useCategories } from "@/hooks/resources";
import { BarList } from "@/components/bar-list";
import { sumExpenseByCategory } from "./sum-expense-by-category";
import { useCategoryPeriodTransactions } from "./use-category-period-transactions";

export function CategoryPeriodExpenseBars({ periodId }: { periodId: string }) {
  const { data: transactions, isLoading, error } = useCategoryPeriodTransactions(periodId);
  const { data: categories } = useCategories();

  if (isLoading || error || !transactions) {
    return <QueryState isLoading={isLoading} error={error} />;
  }

  const items = sumExpenseByCategory(transactions).map(({ categoryId, total }) => ({
    key: categoryId ?? "",
    label: categories?.find((category) => category.id === categoryId)?.name ?? "Tanpa Kategori",
    total,
  }));

  if (items.length === 0) {
    return <p className="text-muted-foreground text-sm">Belum ada pengeluaran pada periode ini.</p>;
  }

  return <BarList items={items} />;
}

"use client";

import { QueryState } from "@/components/query-state";
import { SummaryBand } from "../summary-band";
import { useCategoryPeriodSummary } from "./use-category-period-summary";

export function CategoryPeriodSummaryCards({ periodId }: { periodId: string }) {
  const { data, isLoading, error } = useCategoryPeriodSummary(periodId);

  if (isLoading || error) {
    return <QueryState isLoading={isLoading} error={error} />;
  }

  if (!data) return null;

  return <SummaryBand income={data.income} expense={data.expense} />;
}

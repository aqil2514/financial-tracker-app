"use client";

import { QueryState } from "@/components/query-state";
import { SummaryBand } from "../summary-band";
import { useCashflowSummary } from "./use-cashflow-summary";

export function CashflowSummaryCards({ from, to }: { from: string; to: string }) {
  const { data, isLoading, error } = useCashflowSummary(from, to);

  if (isLoading || error) {
    return <QueryState isLoading={isLoading} error={error} />;
  }

  if (!data) return null;

  return <SummaryBand income={data.income} expense={data.expense} />;
}

"use client";

import { useMemo, useState } from "react";

import type { FilterConfig } from "@/components/query/filters/filter.interface";
import type { AccountType } from "@/lib/account-types";
import { PeriodChips } from "../period-chips";
import { usePeriodPreset } from "../use-period-preset";
import { BalanceTrendFilterPanel } from "./balance-trend-filter";
import { BalanceTrendChart } from "./balance-trend-chart";
import { useBalanceTrend, type BalanceTrendFilter, type Granularity } from "./use-balance-trend";

const DEFAULT_FILTERS: FilterConfig[] = [
  { filterKey: "account_type", filterOperator: "eq", filterValue: ["cash"] },
];

// `FilterPanel` generik mengembalikan FilterConfig[] (field+operator+value
// dinamis) — di-translate ke bentuk filter akun yang dipahami query. Hanya
// operator "eq" yang didukung (sesuai "Tren Keuangan — filter level akun":
// 3 filter cuma INCLUDE, tidak ada mode exclude/neq).
function toBalanceTrendFilter(filters: FilterConfig[]): BalanceTrendFilter {
  const valuesOf = (key: string): string[] => {
    const match = filters.find((f) => f.filterKey === key && f.filterOperator === "eq");
    return Array.isArray(match?.filterValue) ? match.filterValue.map(String) : [];
  };

  return {
    accountTypes: valuesOf("account_type") as AccountType[],
    groupIds: valuesOf("group_id"),
    accountIds: valuesOf("account_id"),
  };
}

export function BalanceTrendSection() {
  const { preset, range, selectPreset, setRange } = usePeriodPreset();
  const [filters, setFilters] = useState<FilterConfig[]>(DEFAULT_FILTERS);
  const [granularity, setGranularity] = useState<Granularity>("day");

  const accountFilter = useMemo(() => toBalanceTrendFilter(filters), [filters]);
  const { data, isLoading, error } = useBalanceTrend(
    range.from,
    range.to,
    granularity,
    accountFilter
  );

  return (
    <div className="space-y-4">
      <BalanceTrendFilterPanel
        filters={filters}
        granularity={granularity}
        onFiltersChange={setFilters}
        onGranularityChange={setGranularity}
      />
      <PeriodChips
        preset={preset}
        range={range}
        onPresetChange={selectPreset}
        onRangeChange={setRange}
      />
      <BalanceTrendChart
        data={data}
        isLoading={isLoading}
        error={error}
        granularity={granularity}
      />
    </div>
  );
}

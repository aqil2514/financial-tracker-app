"use client";

import { FilterPanel } from "@/components/query/filters/panel";
import type { FilterKeyOption, SelectOptionsMap } from "@/components/query/filters/panel/panel.interface";
import type { FilterConfig } from "@/components/query/filters/filter.interface";
import { ACCOUNT_TYPE_OPTIONS } from "@/lib/account-types";
import { useAccounts, useAccountGroups } from "@/hooks/resources";
import { SegmentedControl } from "@/components/segmented-control";
import type { Granularity } from "./use-balance-trend";

const FILTER_CONFIG: FilterKeyOption[] = [
  { key: "account_type", label: "Tipe Akun", type: "select" },
  { key: "group_id", label: "Grup Akun", type: "combobox" },
  { key: "account_id", label: "Akun", type: "combobox" },
];

const GRANULARITY_OPTIONS: { value: Granularity; label: string }[] = [
  { value: "day", label: "Harian" },
  { value: "week", label: "Mingguan" },
  { value: "month", label: "Bulanan" },
  { value: "year", label: "Tahunan" },
];

export function BalanceTrendFilterPanel({
  filters,
  granularity,
  onFiltersChange,
  onGranularityChange,
}: {
  filters: FilterConfig[];
  granularity: Granularity;
  onFiltersChange: (filters: FilterConfig[]) => void;
  onGranularityChange: (value: Granularity) => void;
}) {
  const { data: accounts } = useAccounts();
  const { data: accountGroups } = useAccountGroups();

  const selectOptions: SelectOptionsMap = {
    account_type: ACCOUNT_TYPE_OPTIONS.map((option) => ({
      value: option.value,
      label: option.label,
    })),
    group_id: (accountGroups ?? []).map((g) => ({ value: g.id, label: g.name })),
    account_id: (accounts ?? []).map((a) => ({
      value: a.id,
      label: a.is_active ? a.name : `${a.name} (Nonaktif)`,
    })),
  };

  const activeLabels = filters.flatMap((filter) => {
    const key = FILTER_CONFIG.find((option) => option.key === filter.filterKey);
    const values = Array.isArray(filter.filterValue) ? filter.filterValue.map(String) : [];
    if (!key || values.length === 0) return [];
    const options = selectOptions[key.key] ?? [];
    const summary =
      values.length > 1
        ? `${values.length} dipilih`
        : (options.find((option) => option.value === values[0])?.label ?? values[0]);
    return [`${key.label}: ${summary}`];
  });

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <SegmentedControl
        label="Rentang per titik"
        options={GRANULARITY_OPTIONS}
        value={granularity}
        onChange={onGranularityChange}
      />

      <div className="flex flex-wrap items-center gap-2">
        {activeLabels.map((label) => (
          <span key={label} className="bg-muted rounded-full px-3.5 py-1.5 text-[13px] font-bold">
            {label}
          </span>
        ))}
        <FilterPanel
          config={FILTER_CONFIG}
          selectOptions={selectOptions}
          initialValue={filters}
          onApplyFilter={onFiltersChange}
        />
      </div>
    </div>
  );
}

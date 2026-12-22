"use client";

import { useState } from "react";
import { format } from "date-fns";

import { SearchInput } from "@/components/master-list";
import { QueryState } from "@/components/query-state";
import type { FilterConfig } from "@/components/query/filters/filter.interface";
import type { SortConfig } from "@/components/query/sort/sort.interface";
import { SegmentedControl } from "@/components/segmented-control";
import { useCategoryPeriods } from "../hooks/use-category-periods";
import { PeriodCard } from "./period-card";
import { CategoryPeriodFilter } from "./period-filter";
import { CategoryPeriodSort } from "./period-sort";
import { periodStatus } from "./period-status";

const STATUS_FILTERS = [
  { value: "all", label: "Semua" },
  { value: "ongoing", label: "Berlangsung" },
  { value: "done", label: "Selesai" },
] as const;

export function CategoryPeriodList() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]["value"]>("all");
  const [filters, setFilters] = useState<FilterConfig[]>([]);
  const [sorts, setSorts] = useState<SortConfig[]>([]);
  const { data: periods, isLoading, error } = useCategoryPeriods(filters, sorts);

  const today = format(new Date(), "yyyy-MM-dd");
  const query = search.trim().toLowerCase();
  const visible = (periods ?? []).filter(
    (period) =>
      period.name.toLowerCase().includes(query) &&
      (status === "all" || periodStatus(period.start_date, period.end_date, today) === status)
  );
  const hasQuery = query !== "" || status !== "all" || filters.length > 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Cari nama periode..." value={search} onChange={setSearch} />
        <SegmentedControl label="Status" options={[...STATUS_FILTERS]} value={status} onChange={setStatus} />
        <CategoryPeriodFilter filters={filters} onApplyFilter={setFilters} />
        <CategoryPeriodSort sorts={sorts} onChange={setSorts} />
      </div>

      <QueryState isLoading={isLoading} error={error} />

      {periods && visible.length === 0 && (
        <p className="text-muted-foreground text-sm">
          {hasQuery ? "Tidak ada periode yang cocok." : "Belum ada periode. Tambahkan lewat tombol di atas."}
        </p>
      )}

      {visible.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] items-start gap-3">
          {visible.map((period) => (
            <PeriodCard key={period.id} period={period} today={today} />
          ))}
        </div>
      )}
    </div>
  );
}

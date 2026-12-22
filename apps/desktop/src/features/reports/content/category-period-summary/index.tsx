"use client";

import { useState } from "react";
import { parseAsString, useQueryState } from "nuqs";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QueryState } from "@/components/query-state";
import { useCategoryPeriods } from "@/features/categories/content/period/hooks/use-category-periods";
import { formatDate } from "@/lib/format-date";
import { SegmentedControl } from "@/components/segmented-control";
import { CategoryPeriodExpenseBars } from "./category-period-expense-bars";
import { CategoryPeriodLineChart } from "./category-period-line-chart";
import { CategoryPeriodPicker } from "./category-period-picker";
import { CategoryPeriodSummaryCards } from "./category-period-summary-cards";
import { CategoryPeriodTransactionList } from "./category-period-transaction-list";

type ChartType = "detail" | "trend";

const CHART_TYPE_OPTIONS: { value: ChartType; label: string }[] = [
  { value: "detail", label: "Rincian" },
  { value: "trend", label: "Tren" },
];

/** Jumlah periode yang tampil sebagai chip; sisanya lewat pencarian. */
const CHIP_LIMIT = 5;

export function CategoryPeriodSummarySection() {
  const { data: periods, isLoading, error } = useCategoryPeriods();
  // Di URL supaya tautan "Lihat di Laporan" bisa memilih periodenya.
  const [selectedId, setSelectedId] = useQueryState("periode", parseAsString);
  const [chartType, setChartType] = useState<ChartType>("detail");

  if (isLoading || error || !periods) {
    return <QueryState isLoading={isLoading} error={error} />;
  }

  // Urutan query: periode berjalan dulu, lalu yang terbaru.
  const selected = periods.find((period) => period.id === selectedId) ?? periods[0];

  if (!selected) {
    return <p className="text-muted-foreground text-sm">Belum ada periode kategori.</p>;
  }

  const chips = periods.slice(0, CHIP_LIMIT);
  const others = periods.slice(CHIP_LIMIT).map((p) => ({ value: p.id, label: p.name }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {chips.map((period) => (
          <Button
            key={period.id}
            type="button"
            variant={period.id === selected.id ? "default" : "outline"}
            className="rounded-full"
            aria-pressed={period.id === selected.id}
            onClick={() => setSelectedId(period.id)}
          >
            {period.name}
          </Button>
        ))}
        {others.length > 0 && (
          <CategoryPeriodPicker
            options={others}
            value={others.find((option) => option.value === selected.id) ?? null}
            onChange={(option) => setSelectedId(option?.value ?? null)}
          />
        )}
      </div>
      <p className="text-muted-foreground text-[13px]">
        {formatDate(selected.start_date, "date-only")} sampai{" "}
        {formatDate(selected.end_date, "date-only")}
      </p>

      <CategoryPeriodSummaryCards periodId={selected.id} />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-extrabold">
              {chartType === "detail" ? "Pengeluaran per kategori" : "Tren harian"}
            </CardTitle>
            <SegmentedControl
              label="Tampilan"
              options={CHART_TYPE_OPTIONS}
              value={chartType}
              onChange={setChartType}
            />
          </CardHeader>
          <CardContent>
            {chartType === "detail" ? (
              <CategoryPeriodExpenseBars periodId={selected.id} />
            ) : (
              <CategoryPeriodLineChart periodId={selected.id} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-extrabold">Daftar transaksi</CardTitle>
          </CardHeader>
          <CardContent>
            <CategoryPeriodTransactionList periodId={selected.id} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

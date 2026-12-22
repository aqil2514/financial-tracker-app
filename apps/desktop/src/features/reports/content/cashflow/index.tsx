"use client";

import { useState } from "react";

import { PeriodChips } from "../period-chips";
import { SegmentedControl } from "@/components/segmented-control";
import { usePeriodPreset } from "../use-period-preset";
import { CashflowColumn } from "./cashflow-column";
import { CashflowSummaryCards } from "./cashflow-summary-cards";
import { CashflowTransactionsDialog, type CashflowDrillDownTarget } from "./cashflow-transactions-dialog";
import type { CashflowGroupBy } from "./use-cashflow-breakdown";

const GROUP_BY_OPTIONS: { value: CashflowGroupBy; label: string }[] = [
  { value: "account_group", label: "Grup akun" },
  { value: "parent_category", label: "Kategori induk" },
  { value: "label", label: "Label" },
];

export function CashflowSection() {
  const { preset, range, selectPreset, setRange } = usePeriodPreset();
  const [groupBy, setGroupBy] = useState<CashflowGroupBy>("account_group");
  const [drillDown, setDrillDown] = useState<CashflowDrillDownTarget | null>(null);

  return (
    <div className="space-y-4">
      <PeriodChips
        preset={preset}
        range={range}
        onPresetChange={selectPreset}
        onRangeChange={setRange}
      />
      <CashflowSummaryCards from={range.from} to={range.to} />
      <SegmentedControl
        label="Kelompokkan berdasarkan"
        options={GROUP_BY_OPTIONS}
        value={groupBy}
        onChange={setGroupBy}
      />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {(["expense", "income"] as const).map((type) => (
          <CashflowColumn
            key={type}
            title={type === "expense" ? "Pengeluaran" : "Pemasukan"}
            type={type}
            from={range.from}
            to={range.to}
            groupBy={groupBy}
            onRowClick={(row) => setDrillDown({ type, groupBy, ...row })}
          />
        ))}
      </div>
      <p className="text-muted-foreground text-[13px]">Klik satu baris untuk melihat transaksinya.</p>

      <CashflowTransactionsDialog
        target={drillDown}
        from={range.from}
        to={range.to}
        onOpenChange={(open) => !open && setDrillDown(null)}
      />
    </div>
  );
}

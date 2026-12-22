"use client";

import { useState } from "react";

import { BarList } from "@/components/bar-list";
import { SegmentedControl } from "@/components/segmented-control";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { aggregateInvestmentByLabel } from "@/shared/investments/aggregate-by-label";
import { formatProfit } from "@/lib/format-profit";
import type { useInvestmentOverview } from "./use-investment-overview";

type Mode = "account" | "label";

function profitDetail(profit: number) {
  return { text: formatProfit(profit), className: profit >= 0 ? "text-income" : "text-expense" };
}

export function Distribution({ overview }: { overview: ReturnType<typeof useInvestmentOverview> }) {
  const [mode, setMode] = useState<Mode>("account");

  // Per jenis: akun dengan lebih dari satu label dihitung penuh di setiap
  // labelnya (lihat aggregate-by-label.ts), jadi jumlahnya bisa lebih besar.
  const bars =
    mode === "account"
      ? [...overview.items]
          .sort((a, b) => b.marketValue - a.marketValue)
          .map((item) => ({ key: item.account.id, label: item.account.name, total: item.marketValue }))
      : aggregateInvestmentByLabel(
          overview.investmentAccounts,
          overview.marketValueByAccountId,
          overview.accountLabels
        ).map((row) => ({
          key: row.label,
          label: row.label,
          total: row.totalMarketValue,
          detail: profitDetail(row.totalPl),
        }));

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle className="text-lg font-extrabold">Distribusi nilai pasar</CardTitle>
        <SegmentedControl
          label="Kelompokkan"
          options={[
            { value: "account", label: "Per akun" },
            { value: "label", label: "Per jenis" },
          ]}
          value={mode}
          onChange={setMode}
        />
      </CardHeader>
      <CardContent className="space-y-2">
        <BarList items={bars} />
        {mode === "label" && (
          <p className="text-muted-foreground text-[13px]">
            Akun dengan lebih dari satu jenis dihitung penuh di setiap jenisnya.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

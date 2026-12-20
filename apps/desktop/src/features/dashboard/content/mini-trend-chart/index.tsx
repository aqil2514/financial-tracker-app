"use client";

import { QueryState } from "@/components/query-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMonthlySummary } from "@/features/reports";
import { ChartContent } from "./chart-content";

const MONTHS = 6;

export function MiniTrendChart() {
  const { isLoading, error } = useMonthlySummary(MONTHS);

  return (
    <Card className="rounded-3xl">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-lg">Arus kas 6 bulan</CardTitle>
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="flex items-center gap-1.5"><span className="bg-mint size-2.5 rounded-full" />Masuk</span>
          <span className="flex items-center gap-1.5"><span className="bg-coral size-2.5 rounded-full" />Keluar</span>
        </div>
      </CardHeader>
      <CardContent className="h-56">
        <QueryState isLoading={isLoading} error={error} />
        <ChartContent />
      </CardContent>
    </Card>
  );
}

"use client";

import { useMemo } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { QueryState } from "@/components/query-state";
import { formatCurrency } from "@/lib/format-currency";
import { ChartTooltip } from "./chart-tooltip";
import { CHART_COLORS } from "@/lib/kantong-palette";

const TOP_N = 5;
const COLORS = CHART_COLORS;

interface BalanceRow {
  name: string;
  balance: number;
}

export function BalancePie({
  data,
  isLoading,
  error,
  emptyMessage,
  compact = false,
}: {
  data: BalanceRow[] | undefined;
  isLoading: boolean;
  error: Error | null;
  emptyMessage: string;
  /** Diagram lebih kecil dan legenda tanpa nominal, untuk kolom sempit.
   * Nominalnya tetap ada di tooltip. */
  compact?: boolean;
}) {
  const chartData = useMemo(() => {
    if (!data) return undefined;

    const top = data.slice(0, TOP_N);
    const total = top.reduce((sum, row) => sum + row.balance, 0);

    return top.map((row, index) => ({
      ...row,
      percent: total > 0 ? (row.balance / total) * 100 : 0,
      color: COLORS[index % COLORS.length],
    }));
  }, [data]);

  return (
    <div className="space-y-4">
      <QueryState isLoading={isLoading} error={error} />
      {chartData && chartData.length === 0 && (
        <p className="text-muted-foreground text-sm">{emptyMessage}</p>
      )}

      {chartData && chartData.length > 0 && (
        <>
          <div className={compact ? "h-48" : "h-64"}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="balance"
                  nameKey="name"
                  innerRadius="55%"
                  outerRadius="90%"
                  paddingAngle={2}
                >
                  {chartData.map((row) => (
                    <Cell key={row.name} fill={row.color} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className={compact ? "space-y-2" : "divide-y"}>
            {chartData.map((row) =>
              compact ? (
                <li key={row.name} className="flex items-center gap-2 text-sm">
                  <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: row.color }} />
                  <span className="min-w-0 flex-1 truncate">{row.name}</span>
                  <span className="font-bold tabular-nums">{row.percent.toFixed(0)}%</span>
                </li>
              ) : (
                <li
                  key={row.name}
                  className="flex items-center justify-between gap-3 py-2 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full px-2 py-0.5 text-xs font-medium text-white"
                      style={{ backgroundColor: row.color }}
                    >
                      {row.percent.toFixed(0)}%
                    </span>
                    <span>{row.name}</span>
                  </div>
                  <span className="text-muted-foreground">
                    {formatCurrency(row.balance, "IDR")}
                  </span>
                </li>
              )
            )}
          </ul>
        </>
      )}
    </div>
  );
}

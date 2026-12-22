"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent } from "@/components/ui/card";
import { QueryState } from "@/components/query-state";
import { formatCompactNotation } from "@/lib/format";
import { formatCurrency } from "@/lib/format-currency";
import type { BalanceTrend, Granularity } from "./use-balance-trend";
import { KANTONG } from "@/lib/kantong-palette";
import { cn } from "@/lib/utils";

function formatPointLabel(label: string, granularity: Granularity) {
  if (granularity === "day") {
    return new Date(`${label}T00:00`).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
    });
  }
  if (granularity === "month") {
    const [year, month] = label.split("-");
    return new Date(Number(year), Number(month) - 1).toLocaleDateString("id-ID", {
      month: "short",
      year: "2-digit",
    });
  }
  if (granularity === "year") return label;

  const [year, week] = label.split("-");
  return `M${Number(week)} '${year.slice(2)}`;
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: { label: string; balance: number } }[];
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;

  return (
    <div className="bg-popover rounded-lg border p-3 text-sm shadow-md">
      <p className="font-medium">{row.label}</p>
      <p className="text-muted-foreground">{formatCurrency(row.balance, "IDR")}</p>
    </div>
  );
}

export function BalanceTrendChart({
  data,
  isLoading,
  error,
  granularity,
}: {
  data: BalanceTrend | undefined;
  isLoading: boolean;
  error: unknown;
  granularity: Granularity;
}) {
  if (isLoading || error || !data) {
    return <QueryState isLoading={isLoading} error={error} />;
  }

  const chartData = data.points.map((point) => ({
    ...point,
    displayLabel: formatPointLabel(point.label, granularity),
  }));
  const closing = chartData.at(-1)?.balance ?? data.openingBalance;
  const change = closing - data.openingBalance;
  const isUp = change >= 0;

  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1">
            <p className="text-muted-foreground text-[13px]">Saldo akhir periode</p>
            <p className="text-3xl font-extrabold sm:text-4xl">{formatCurrency(closing, "IDR")}</p>
            <p className="text-muted-foreground text-[13px]">
              Awal periode {formatCurrency(data.openingBalance, "IDR")}
            </p>
          </div>
          <span
            className={cn(
              "rounded-full px-3.5 py-2 text-sm font-extrabold",
              isUp ? "bg-income/10 text-income" : "bg-expense/10 text-expense"
            )}
          >
            {isUp ? "+" : "-"} {formatCurrency(Math.abs(change), "IDR")}
          </span>
        </div>

        {chartData.length === 0 ? (
          <p className="text-muted-foreground text-sm">Belum ada transaksi pada periode ini.</p>
        ) : (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="balanceTrendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={KANTONG.grape} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={KANTONG.grape} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="displayLabel" fontSize={12} tickMargin={8} />
                <YAxis
                  fontSize={12}
                  tickFormatter={(value: number) => formatCompactNotation(value)}
                  width={56}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="balance"
                  stroke={KANTONG.grape}
                  strokeWidth={3}
                  fill="url(#balanceTrendFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

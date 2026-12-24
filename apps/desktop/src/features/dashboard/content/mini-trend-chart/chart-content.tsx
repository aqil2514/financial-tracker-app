"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

import { useMonthlySummary } from "@/features/reports";
import { ChartTooltip } from "./chart-tooltip";
import { EXPENSE_COLOR, INCOME_COLOR } from "@/lib/kantong-palette";
import { APP_LOCALE } from "@/lib/locale";

const MONTHS = 6;

// "2026-07" -> "Jul"
const shortMonth = (value: string) =>
  new Intl.DateTimeFormat(APP_LOCALE, { month: "short" }).format(new Date(`${value}-01T00:00`));

export function ChartContent() {
  const { data } = useMonthlySummary(MONTHS);

  if (!data) return null;

  if (data.every((row) => row.income === 0 && row.expense === 0)) {
    return <p className="text-muted-foreground text-sm">Belum ada data.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} barGap={4}>
        <XAxis dataKey="month" tickFormatter={shortMonth} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", radius: 12 }} />
        <Bar dataKey="income" fill={INCOME_COLOR} radius={8} maxBarSize={22} />
        <Bar dataKey="expense" fill={EXPENSE_COLOR} radius={8} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}

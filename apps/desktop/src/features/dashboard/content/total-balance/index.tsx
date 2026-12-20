"use client";

import { QueryState } from "@/components/query-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ACCOUNT_TYPE_OPTIONS } from "@/lib/account-types";
import { formatCurrency } from "@/lib/format-currency";
import { formatCompactNotation } from "@/lib/format";
import { CHART_COLORS } from "@/lib/kantong-palette";
import { useAccountBalances } from "@/features/reports";
import { useBalancesByAccountType } from "@/features/reports/content/account-type/use-balances-by-account-type";

const TYPE_COLORS = [CHART_COLORS[2], CHART_COLORS[4], CHART_COLORS[3], CHART_COLORS[5], CHART_COLORS[0]];

export function TotalBalanceCard() {
  const { data, isLoading, error } = useAccountBalances();
  const { data: byType } = useBalancesByAccountType();

  // Angka utama tetap sama dengan kartu "Total Saldo" lama.
  const total = data?.reduce((sum, row) => sum + row.balance, 0) ?? 0;
  const parts = (byType ?? [])
    .filter((row) => row.total > 0)
    .map((row, index) => ({
      key: row.account_type,
      label: ACCOUNT_TYPE_OPTIONS.find((option) => option.value === row.account_type)?.label ?? row.account_type,
      value: row.total,
      color: TYPE_COLORS[index % TYPE_COLORS.length],
    }));

  return (
    <Card className="rounded-3xl">
      <CardHeader>
        <CardTitle className="text-lg">Total saldo</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <QueryState isLoading={isLoading} error={error} />
        {data && (
          <p className="text-3xl font-extrabold tracking-tight tabular-nums">{formatCurrency(total, "IDR")}</p>
        )}
        {parts.length > 0 && (
          <>
            <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
              {parts.map((part) => (
                <div key={part.key} style={{ flexGrow: part.value, backgroundColor: part.color }} />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              {parts.map((part) => (
                <div key={part.key} className="flex items-center gap-1.5">
                  <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: part.color }} />
                  <span className="text-muted-foreground truncate">{part.label}</span>
                  <span className="ml-auto font-bold tabular-nums">{formatCompactNotation(part.value)}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

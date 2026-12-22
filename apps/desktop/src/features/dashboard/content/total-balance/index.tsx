"use client";

import { QueryState } from "@/components/query-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ACCOUNT_TYPE_OPTIONS, type AccountType } from "@/lib/account-types";
import { formatCurrency } from "@/lib/format-currency";
import { formatCompactNotation } from "@/lib/format";
import { CHART_COLORS } from "@/lib/kantong-palette";
import { useAccountBalances } from "@/features/reports";
import { useBalancesByAccountType } from "@/features/reports/content/account-type/use-balances-by-account-type";

// Warna per tipe akun dibuat tetap, supaya tidak bertukar saat urutan nilainya berubah.
const TYPE_COLORS: Record<AccountType, string> = {
  cash: CHART_COLORS[0],
  investment: CHART_COLORS[2],
  forex: CHART_COLORS[1],
  debt: CHART_COLORS[4],
  third_party: CHART_COLORS[3],
};

// Nama pendek untuk legenda; tipe lain memakai label standarnya.
const SHORT_LABELS: Partial<Record<AccountType, string>> = {
  debt: "Piutang",
  third_party: "Titipan",
};

export function TotalBalanceCard() {
  const { data, isLoading, error } = useAccountBalances();
  const { data: byType } = useBalancesByAccountType();

  // Angka utama tetap sama dengan kartu "Total Saldo" lama.
  const total = data?.reduce((sum, row) => sum + row.balance, 0) ?? 0;
  const parts = (byType ?? [])
    .filter((row) => row.total > 0)
    .map((row) => ({
      key: row.account_type,
      label:
        SHORT_LABELS[row.account_type] ??
        ACCOUNT_TYPE_OPTIONS.find((option) => option.value === row.account_type)?.label ??
        row.account_type,
      value: row.total,
      color: TYPE_COLORS[row.account_type],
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

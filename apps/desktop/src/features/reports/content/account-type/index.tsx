"use client";

import { Card, CardContent } from "@/components/ui/card";
import { QueryState } from "@/components/query-state";
import { ACCOUNT_TYPE_OPTIONS } from "@/lib/account-types";
import { formatCurrency } from "@/lib/format-currency";
import { cn } from "@/lib/utils";
import { BarList } from "@/components/bar-list";
import { useBalancesByAccountType } from "./use-balances-by-account-type";

function accountTypeLabel(accountType: string) {
  return ACCOUNT_TYPE_OPTIONS.find((option) => option.value === accountType)?.label ?? accountType;
}

export function AccountTypeSection() {
  const { data, isLoading, error } = useBalancesByAccountType();

  if (isLoading || error || !data) {
    return <QueryState isLoading={isLoading} error={error} />;
  }

  if (data.length === 0) {
    return <p className="text-muted-foreground text-sm">Belum ada akun.</p>;
  }

  const total = data.reduce((sum, row) => sum + row.total, 0);
  // Untung/rugi belum terealisasi cuma relevan utk tipe investment — MURNI
  // informasional, tidak ikut `total` (docs/concept/konsep-investasi.md).
  const investment = data.find((row) => row.total_market_value != null);
  const profit =
    investment?.total_market_value != null ? investment.total_market_value - investment.total : null;

  return (
    <div className="space-y-4">
      <div className="bg-navy rounded-3xl px-6 py-5 text-white">
        <p className="text-[13px] text-white/80">Total saldo semua akun</p>
        <p className="text-3xl font-extrabold sm:text-4xl">{formatCurrency(total, "IDR")}</p>
      </div>

      <Card>
        <CardContent>
          <BarList
            items={data.map((row) => ({
              key: row.account_type,
              label: accountTypeLabel(row.account_type),
              total: row.total,
            }))}
          />
        </CardContent>
      </Card>

      {profit != null && (
        <Card>
          <CardContent className="flex flex-wrap items-center gap-3">
            <div className="flex-[1_1_260px]">
              <h2 className="text-lg font-extrabold">Investasi: untung atau rugi belum terealisasi</h2>
              <p className="text-muted-foreground text-[13px]">
                Hanya informasi, tidak ikut dihitung dalam total saldo.
              </p>
            </div>
            <p className={cn("text-2xl font-extrabold", profit >= 0 ? "text-income" : "text-expense")}>
              {profit >= 0 ? "+" : "-"} {formatCurrency(Math.abs(profit), "IDR")}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

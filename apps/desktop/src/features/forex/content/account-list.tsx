"use client";

import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { resolveAccountColorText } from "@/lib/account-colors";
import { formatCurrency } from "@/lib/format-currency";
import { formatProfit, formatProfitPercent } from "@/lib/format-profit";
import { cn } from "@/lib/utils";
import { formatForexUnit, formatRate } from "@/shared/forex/forex-format";
import type { ForexOverviewItem } from "./use-forex-overview";

const COLUMNS = "md:grid-cols-[minmax(0,1fr)_150px_130px_130px_130px_20px]";

export function AccountList({ items }: { items: ForexOverviewItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-extrabold">Akun valas</CardTitle>
      </CardHeader>
      <CardContent>
        <div
          aria-hidden
          className={cn("text-muted-foreground hidden gap-3.5 px-1 pb-2 text-xs font-bold md:grid", COLUMNS)}
        >
          <span>Akun</span>
          <span className="text-right">Dipegang</span>
          <span className="text-right">Modal</span>
          <span className="text-right">Nilai terkini</span>
          <span className="text-right">Untung/rugi</span>
        </div>
        <ul>
          {items.map((item) => (
            <AccountRow key={item.account.id} item={item} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function AccountRow({ item }: { item: ForexOverviewItem }) {
  const router = useRouter();
  const { account, country, currency, modal, unit, rate } = item;
  const value = rate > 0 ? unit * rate : null;
  const profit = value != null ? value - modal : null;
  const profitColor = profit == null ? "" : profit >= 0 ? "text-income" : "text-expense";

  return (
    <li className="border-t">
      <button
        type="button"
        onClick={() => router.push(`/forex/detail?id=${account.id}`)}
        className={cn(
          "hover:bg-muted/60 focus-visible:ring-ring/50 grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5 rounded-xl px-1 py-3 text-left text-sm outline-none focus-visible:ring-3",
          COLUMNS
        )}
      >
        <span className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "bg-accent flex size-11 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold",
              resolveAccountColorText(account.color)
            )}
          >
            {currency.slice(0, 4)}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-bold">{account.name}</span>
            <span className="text-muted-foreground flex flex-wrap items-center gap-1 text-xs">
              {country}
              {account.group_name && <Badge variant="secondary">{account.group_name}</Badge>}
              {!account.is_active && <Badge variant="outline">Nonaktif</Badge>}
            </span>
            {/* Di layar sempit kolom Dipegang pindah ke sini. */}
            <span className="block text-xs font-bold md:hidden">{formatForexUnit(unit, currency)}</span>
          </span>
        </span>
        <span className="hidden text-right tabular-nums md:block">
          <span className="block font-bold">{formatForexUnit(unit, currency)}</span>
          <span className="text-muted-foreground block text-xs">
            {rate > 0 ? `@ ${formatRate(rate)}` : "Kurs belum diisi"}
          </span>
        </span>
        <span className="hidden text-right tabular-nums md:block">{formatCurrency(modal, "IDR")}</span>
        <span className="hidden text-right font-bold tabular-nums md:block">
          {value != null ? formatCurrency(value, "IDR") : "—"}
        </span>
        <span className="text-right tabular-nums">
          <span className="block font-bold md:hidden">
            {value != null ? formatCurrency(value, "IDR") : "Kurs belum diisi"}
          </span>
          <span className={cn("block font-bold", profitColor)}>
            {profit == null ? <span className="hidden md:inline">—</span> : formatProfit(profit)}
            {profit != null && <span className="block text-xs">{formatProfitPercent(profit, modal)}</span>}
          </span>
        </span>
        <ChevronRight className="text-muted-foreground hidden size-4 md:block" />
      </button>
    </li>
  );
}

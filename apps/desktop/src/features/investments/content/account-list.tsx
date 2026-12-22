"use client";

import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { resolveAccountColorText } from "@/lib/account-colors";
import { resolveAccountIcon } from "@/lib/account-icons";
import { formatCurrency } from "@/lib/format-currency";
import { cn } from "@/lib/utils";
import { formatProfit, formatProfitPercent } from "@/lib/format-profit";
import type { InvestmentOverviewItem } from "./use-investment-overview";

const COLUMNS = "md:grid-cols-[minmax(0,1fr)_140px_140px_150px_20px]";

export function AccountList({ items }: { items: InvestmentOverviewItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-extrabold">Akun investasi</CardTitle>
      </CardHeader>
      <CardContent>
        <div
          aria-hidden
          className={cn("text-muted-foreground hidden gap-3.5 px-1 pb-2 text-xs font-bold md:grid", COLUMNS)}
        >
          <span>Akun</span>
          <span className="text-right">Modal</span>
          <span className="text-right">Nilai pasar</span>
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

function AccountRow({ item }: { item: InvestmentOverviewItem }) {
  const router = useRouter();
  const { account, marketValue, profit, labels } = item;
  const Icon = resolveAccountIcon(account.icon);

  return (
    <li className="border-t">
      <button
        type="button"
        onClick={() => router.push(`/investments/detail?id=${account.id}`)}
        className={cn(
          "hover:bg-muted/60 focus-visible:ring-ring/50 grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5 rounded-xl px-1 py-3 text-left text-sm outline-none focus-visible:ring-3",
          COLUMNS
        )}
      >
        <span className="flex min-w-0 items-center gap-3">
          <Icon className={cn("size-5 shrink-0", resolveAccountColorText(account.color))} />
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-bold">{account.name}</span>
            <span className="flex flex-wrap gap-1">
              {account.group_name && <Badge variant="secondary">{account.group_name}</Badge>}
              {labels.map((label) => (
                <Badge key={label} variant="outline">
                  {label}
                </Badge>
              ))}
              {!account.is_active && <Badge variant="outline">Nonaktif</Badge>}
            </span>
          </span>
        </span>
        <span className="hidden text-right tabular-nums md:block">
          {formatCurrency(account.balance, "IDR")}
        </span>
        <span className="hidden text-right font-bold tabular-nums md:block">
          {formatCurrency(marketValue, "IDR")}
        </span>
        <span className="text-right tabular-nums">
          {/* Di layar sempit kolom nilai pasar digabung ke sini. */}
          <span className="block font-bold md:hidden">{formatCurrency(marketValue, "IDR")}</span>
          <span className={cn("block font-bold", profit >= 0 ? "text-income" : "text-expense")}>
            {formatProfit(profit)}
            <span className="block text-xs">{formatProfitPercent(profit, account.balance)}</span>
          </span>
        </span>
        <ChevronRight className="text-muted-foreground hidden size-4 md:block" />
      </button>
    </li>
  );
}

"use client";

import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";

import { formatCurrency } from "@/lib/format-currency";
import { EXPENSE_COLOR, INCOME_COLOR, TRANSFER_COLOR } from "@/lib/kantong-palette";
import { useAccounts } from "@/features/accounts";
import { useCategories } from "@/features/categories";
import { useTransactionsDialog } from "@/features/transactions";
import { formatRecentDate } from "./format-recent-date";
import { useRecentTransactions } from "./use-recent-transactions";

const typeConfig = {
  income: { icon: ArrowDownLeft, color: INCOME_COLOR, amountClass: "text-income", sign: "+" },
  expense: { icon: ArrowUpRight, color: EXPENSE_COLOR, amountClass: "text-foreground", sign: "-" },
  transfer: { icon: ArrowLeftRight, color: TRANSFER_COLOR, amountClass: "text-foreground", sign: "" },
};

export function ListContent() {
  const { data: transactions } = useRecentTransactions(7);
  const { data: accounts } = useAccounts();
  const { data: categories } = useCategories();
  const { openDialog } = useTransactionsDialog();

  const accountName = (id: string | null) =>
    accounts?.find((account) => account.id === id)?.name ?? "-";

  const categoryName = (id: string | null) =>
    categories?.find((category) => category.id === id)?.name ?? null;

  if (!transactions) return null;

  if (transactions.length === 0) {
    return <p className="text-muted-foreground text-sm">Belum ada transaksi.</p>;
  }

  return (
    <ul className="divide-border/70 divide-y">
      {transactions.map((tx) => {
        const config = typeConfig[tx.type];
        const Icon = config.icon;
        const account =
          tx.type === "transfer"
            ? `${accountName(tx.account_id)} → ${accountName(tx.transfer_account_id)}`
            : accountName(tx.account_id);
        const title = tx.note || categoryName(tx.category_id) || account;

        return (
          <li key={tx.id}>
            <button
              type="button"
              onClick={() => openDialog("detail", String(tx.id))}
              className="hover:bg-muted/60 focus-visible:ring-ring/50 flex min-h-15 w-full cursor-pointer items-center gap-3 rounded-xl px-1 py-2 text-left outline-none focus-visible:ring-3"
            >
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-2xl text-white"
                style={{ backgroundColor: config.color }}
              >
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{title}</span>
                <span className="text-muted-foreground block truncate text-xs">
                  {account} · {formatRecentDate(tx.date)}
                </span>
              </span>
              <span className={`shrink-0 text-sm font-bold tabular-nums ${config.amountClass}`}>
                {config.sign}
                {formatCurrency(tx.amount, "IDR")}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

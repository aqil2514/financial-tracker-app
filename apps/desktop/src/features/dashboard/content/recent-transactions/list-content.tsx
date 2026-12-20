"use client";

import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";

import { formatDate } from "@/lib/format-date";
import { formatCurrency } from "@/lib/format-currency";
import { EXPENSE_COLOR, INCOME_COLOR, TRANSFER_COLOR } from "@/lib/kantong-palette";
import { useAccounts } from "@/features/accounts";
import { useCategories } from "@/features/categories";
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

  const accountName = (id: string | null) =>
    accounts?.find((account) => account.id === id)?.name ?? "-";

  const categoryName = (id: string | null) =>
    categories?.find((category) => category.id === id)?.name ?? null;

  if (!transactions) return null;

  if (transactions.length === 0) {
    return <p className="text-muted-foreground text-sm">Belum ada transaksi.</p>;
  }

  return (
    <>
      {transactions.map((tx) => {
        const config = typeConfig[tx.type];
        const Icon = config.icon;
        const account =
          tx.type === "transfer"
            ? `${accountName(tx.account_id)} → ${accountName(tx.transfer_account_id)}`
            : accountName(tx.account_id);
        const title = tx.note || categoryName(tx.category_id) || account;

        return (
          <div key={tx.id} className="flex items-center gap-3 py-1.5">
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-2xl text-white"
              style={{ backgroundColor: config.color }}
            >
              <Icon className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{title}</p>
              <p className="text-muted-foreground truncate text-xs">
                {[categoryName(tx.category_id), account].filter((part) => part && part !== title).join(" · ")}
                {" · "}
                {formatDate(tx.date, "date-time")}
              </p>
            </div>
            <p className={`shrink-0 font-bold tabular-nums ${config.amountClass}`}>
              {config.sign}
              {formatCurrency(tx.amount, "IDR")}
            </p>
          </div>
        );
      })}
    </>
  );
}

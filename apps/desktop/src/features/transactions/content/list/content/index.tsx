"use client";

import { QueryState } from "@/components/query-state";
import { CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatCurrency } from "@/lib/format-currency";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import { useList } from "../context";
import { TransactionListItem } from "./item";
import type { TransactionListRow } from "../use-transactions";

// Total income/expense dihitung dari data yg sedang tampil di halaman ini
// (sudah kena filter aktif), BUKAN query terpisah per-tanggal spt kalender
// (use-transaction-days.ts) -- supaya angkanya match apa yg user lihat,
// termasuk saat difilter per akun/tipe. `transfer` di-skip, konsisten dgn
// definisi income/expense di tempat lain (lihat calendar-day-button.tsx).
function summarizeDay(transactions: TransactionListRow[]) {
  return transactions.reduce(
    (acc, tx) => {
      if (tx.type === "income") acc.income += tx.amount;
      if (tx.type === "expense") acc.expense += tx.amount;
      return acc;
    },
    { income: 0, expense: 0 }
  );
}

export function ListCardContent({
  scrollable = true,
}: {
  /** `false` = daftar memanjang mengikuti halaman, tanpa kotak gulir sendiri. */
  scrollable?: boolean;
}) {
  const { transactions, isLoading, isFiltered, error } = useList().data;

  // Grup per tanggal (bagian sebelum "T") supaya urutan hasil query (sudah
  // terurut lewat ORDER BY, lihat use-transactions) tetap dipakai apa adanya
  // -- cukup disisipi header tiap kali tanggalnya berubah.
  const groups: { dateKey: string; rows: TransactionListRow[] }[] = [];
  for (const tx of transactions ?? []) {
    const dateKey = tx.date.slice(0, 10);
    const currentGroup = groups.at(-1);
    if (currentGroup?.dateKey === dateKey) {
      currentGroup.rows.push(tx);
    } else {
      groups.push({ dateKey, rows: [tx] });
    }
  }

  const list = (
    <div className={scrollable ? "pr-4" : undefined}>
      {groups.map((group) => {
        const { income, expense } = summarizeDay(group.rows);

        return (
          <div key={group.dateKey}>
            <div
              className={cn(
                "flex items-baseline justify-between gap-3 px-1 pt-4 pb-2",
                scrollable && "bg-card/90 sticky top-0 z-10 backdrop-blur-sm"
              )}
            >
              <p className="text-muted-foreground text-xs font-extrabold tracking-tight">
                {formatDate(group.dateKey, "full-date")}
              </p>
              <p className="text-xs font-medium">
                {income > 0 && <span className="text-income">+{formatCurrency(income, "IDR")}</span>}
                {income > 0 && expense > 0 && <span className="text-muted-foreground mx-1">·</span>}
                {expense > 0 && <span className="text-expense">-{formatCurrency(expense, "IDR")}</span>}
              </p>
            </div>
            <div className="divide-y border-t">
              {group.rows.map((tx) => (
                <TransactionListItem key={tx.id} tx={tx} />
              ))}
            </div>
          </div>
        );
      })}
      {transactions && transactions.length === 0 && (
        <p className="text-muted-foreground py-4 text-sm">
          {isFiltered
            ? "Tidak ada transaksi yang cocok."
            : "Belum ada transaksi. Tambahkan lewat tombol di atas."}
        </p>
      )}
    </div>
  );

  return (
    <CardContent>
      <QueryState isLoading={isLoading} error={error} />
      {scrollable ? <ScrollArea className="h-120">{list}</ScrollArea> : list}
    </CardContent>
  );
}

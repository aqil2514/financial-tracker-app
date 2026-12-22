"use client";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/format-date";
import { useTransactionsPage } from "../../../page/transactions-page-context";
import { useList } from "../context";
import type { ListContextFilter } from "../context/interface";
import { TransactionListFilter } from "./filter";
import { TransactionListSort } from "./sort";

const typeChips: { value: ListContextFilter["typeFilter"]; label: string }[] = [
  { value: undefined, label: "Semua" },
  { value: "expense", label: "Pengeluaran" },
  { value: "income", label: "Pemasukan" },
  { value: "transfer", label: "Transfer" },
];

export function ListCardHeader() {
  const { query, setQuery, typeFilter, setTypeFilter } = useList().filter;
  const { selectedDate, setSelectedDate, dateFilter } = useTransactionsPage();

  return (
    <CardHeader className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="Cari catatan"
          placeholder="Cari catatan..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-48 flex-1"
        />
        <TransactionListSort />
        <TransactionListFilter />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {typeChips.map((chip) => (
          <Button
            key={chip.label}
            type="button"
            size="sm"
            variant={typeFilter === chip.value ? "default" : "outline"}
            className="rounded-full"
            aria-pressed={typeFilter === chip.value}
            onClick={() => setTypeFilter(chip.value)}
          >
            {chip.label}
          </Button>
        ))}
        {selectedDate && dateFilter && (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="rounded-full"
            aria-label="Hapus filter tanggal"
            onClick={() => setSelectedDate(undefined)}
          >
            {formatDate(dateFilter, "date-only")}
            <X />
          </Button>
        )}
      </div>
    </CardHeader>
  );
}

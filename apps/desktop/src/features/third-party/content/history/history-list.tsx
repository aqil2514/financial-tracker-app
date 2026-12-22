"use client";

import { Fragment, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import { QueryState } from "@/components/query-state";
import type { FilterConfig } from "@/components/query/filters/filter.interface";
import { FilterPanel } from "@/components/query/filters/panel";
import type { FilterKeyOption, SelectOptionsMap } from "@/components/query/filters/panel/panel.interface";
import { SortDropdown, type SortConfig, type SortKeyOption } from "@/components/query/sort";
import { useAccounts } from "@/hooks/resources";
import { useDeleteTransaction } from "@/features/transactions";
import { formatCurrency } from "@/lib/format-currency";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import { EditThirdPartyFundDialog } from "./edit-form/edit-third-party-fund-dialog";
import { useThirdPartyFunds, type ThirdPartyFundRow } from "./use-third-party-funds";

const DIRECTION_LABEL: Record<"in" | "out", string> = {
  in: "Titip",
  out: "Ambil",
};

// Key SUDAH diprefix `third_party_funds.` -- harus sama persis dengan
// FILTERABLE_COLUMNS/SORTABLE_COLUMNS di use-third-party-funds.ts (lihat
// komentar di sana soal kenapa prefix wajib ada, bukan sekadar gaya).
const FILTER_CONFIG: FilterKeyOption[] = [
  { key: "third_party_funds.direction", label: "Arah", type: "select" },
  { key: "third_party_funds.account_id", label: "Akun", type: "select" },
];

const SORT_CONFIG: SortKeyOption[] = [
  { key: "third_party_funds.date", label: "Tanggal" },
  { key: "third_party_funds.amount", label: "Jumlah" },
];

function useFilterSelectOptions(): SelectOptionsMap {
  const { data: accounts } = useAccounts();

  return useMemo(
    () => ({
      "third_party_funds.direction": [
        { value: "in", label: "Titip" },
        { value: "out", label: "Ambil" },
      ],
      "third_party_funds.account_id": (accounts ?? [])
        .filter((account) => account.account_type === "third_party")
        .map((account) => ({ value: account.id, label: account.name })),
    }),
    [accounts]
  );
}

export function ThirdPartyHistoryList() {
  const [filters, setFilters] = useState<FilterConfig[]>([]);
  const [sorts, setSorts] = useState<SortConfig[]>([]);
  const selectOptions = useFilterSelectOptions();
  const { data: funds, isLoading, error } = useThirdPartyFunds(filters, sorts);
  const [editingFund, setEditingFund] = useState<ThirdPartyFundRow | null>(null);
  const [deletingFund, setDeletingFund] = useState<ThirdPartyFundRow | null>(null);
  const deleteTransaction = useDeleteTransaction();

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <FilterPanel
        config={FILTER_CONFIG}
        selectOptions={selectOptions}
        initialValue={filters}
        onApplyFilter={setFilters}
      />
      <SortDropdown config={SORT_CONFIG} value={sorts} onChange={setSorts} />
    </div>
  );

  // Judul tanggal hanya masuk akal kalau urutannya menurut tanggal.
  const groupByDay = !sorts.some((sort) => sort.sortKey === "third_party_funds.amount");

  return (
    <div className="space-y-3">
      {toolbar}
      <Card>
        <CardContent>
          {isLoading || error ? (
            <QueryState isLoading={isLoading} error={error} />
          ) : !funds || funds.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {filters.length > 0
                ? "Tidak ada riwayat yang cocok dengan filter."
                : "Belum ada riwayat titip/ambil. Catat lewat tombol di atas."}
            </p>
          ) : (
            <ul>
              {funds.map((fund, index) => {
                const day = fund.date.slice(0, 10);
                const showDay = groupByDay && day !== funds[index - 1]?.date.slice(0, 10);

                return (
                  <Fragment key={fund.id}>
                    {showDay && (
                      <li className="text-muted-foreground pt-4 pb-1.5 text-xs font-extrabold first:pt-0">
                        {formatDate(day, "date-only")}
                      </li>
                    )}
                    <FundRow
                      fund={fund}
                      when={formatDate(fund.date, groupByDay ? "time-only" : "date-time")}
                      onEdit={() => setEditingFund(fund)}
                      onDelete={() => setDeletingFund(fund)}
                    />
                  </Fragment>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {editingFund && (
        <EditThirdPartyFundDialog
          fund={editingFund}
          open
          onOpenChange={(next) => {
            if (!next) setEditingFund(null);
          }}
        />
      )}

      <ConfirmDeleteDialog
        open={deletingFund != null}
        onOpenChange={(next) => {
          if (!next) setDeletingFund(null);
        }}
        onConfirm={() => {
          if (!deletingFund?.transaction_id) return;
          deleteTransaction.mutate(deletingFund.transaction_id, {
            onSuccess: () => setDeletingFund(null),
          });
        }}
        isPending={deleteTransaction.isPending}
        title={deletingFund?.transaction_type === "transfer" ? "Hapus perpindahan ini?" : "Hapus riwayat ini?"}
        description={
          deletingFund?.transaction_type === "transfer"
            ? "Ini bagian dari perpindahan titipan. Sisi keluar dan masuk terhapus sekaligus. Tidak bisa dibatalkan."
            : "Transaksi jejaknya ikut terhapus. Tidak bisa dibatalkan."
        }
      />
    </div>
  );
}

function FundRow({
  fund,
  when,
  onEdit,
  onDelete,
}: {
  fund: ThirdPartyFundRow;
  when: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isIn = fund.direction === "in";
  const Icon = isIn ? ArrowDown : ArrowUp;
  const tone = isIn ? "text-income" : "text-expense";
  // Baris perpindahan (sepasang keluar dan masuk) belum bisa diubah dari sini.
  const canEdit = fund.transaction_type === "income" || fund.transaction_type === "expense";

  return (
    <li className="flex min-h-16 items-center gap-3 border-t text-sm">
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", isIn ? "bg-income/10" : "bg-expense/10", tone)}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold">
          {DIRECTION_LABEL[fund.direction]} · {fund.contact_name}
        </p>
        <p className="text-muted-foreground text-xs">
          {[fund.account_name, when, fund.note].filter(Boolean).join(" · ")}
        </p>
      </div>
      <p className={cn("font-bold", tone)}>
        {isIn ? "+" : "-"} {formatCurrency(fund.amount, "IDR")}
      </p>
      <div className="flex w-16 justify-end gap-1">
        {canEdit && (
          <Button variant="ghost" size="icon-sm" aria-label="Ubah riwayat" onClick={onEdit}>
            <Pencil className="size-4" />
          </Button>
        )}
        <Button variant="ghost" size="icon-sm" aria-label="Hapus riwayat" className="text-destructive" onClick={onDelete}>
          <Trash2 className="size-4" />
        </Button>
      </div>
    </li>
  );
}

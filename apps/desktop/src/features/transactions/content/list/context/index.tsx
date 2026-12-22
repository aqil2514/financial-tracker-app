"use client";

import { createContext, useContext, useMemo } from "react";

import type { FilterConfig } from "@/components/query/filters/filter.interface";
import { useAccounts } from "@/features/accounts";
import { useCategories } from "@/features/categories";
import { useLabels } from "@/shared/labels/use-labels";
import { useTransactionsPage } from "../../../page/transactions-page-context";
import { useListData } from "./hooks/use-list-data";
import { useListFilter } from "./hooks/use-list-filter";
import { useListLookup } from "./hooks/use-list-lookup";
import { useListPageControl } from "./hooks/use-list-page-control";
import type { ListContextType } from "./interface";

const ListContext = createContext<ListContextType | undefined>(undefined);

export function ListProvider({
  children,
  accountId,
}: {
  children: React.ReactNode;
  /** Scoped ke satu akun (dipakai halaman detail akun) — dicocokkan baik
   * sebagai akun utama maupun akun tujuan transfer. Tanpa ini, list
   * menampilkan semua transaksi seperti biasa. */
  accountId?: string;
}) {
  const { dateFilter } = useTransactionsPage();
  const { data: accounts } = useAccounts();
  const { data: categories } = useCategories();
  const { data: labels } = useLabels("transaction_category");

  const { page, setPage, limit, setLimit } = useListPageControl();
  const filter = useListFilter(categories, accounts, labels);
  // Pencarian dan chip tipe digabung dengan filter panel jadi satu daftar.
  const activeFilters = useMemo<FilterConfig[]>(() => {
    const quick: FilterConfig[] = [];
    const query = filter.query.trim();
    if (query) quick.push({ filterKey: "note", filterOperator: "ilike", filterValue: query });
    if (filter.typeFilter) {
      quick.push({ filterKey: "type", filterOperator: "eq", filterValue: filter.typeFilter });
    }
    return [...filter.filters, ...quick];
  }, [filter.filters, filter.query, filter.typeFilter]);
  const data = useListData(
    page,
    limit,
    setPage,
    dateFilter,
    filter.sorts,
    activeFilters,
    accountId,
    filter.dateRange
  );
  const lookup = useListLookup(accounts, categories);

  return (
    <ListContext.Provider value={{ data, filter, pageControl: { setPage, setLimit }, lookup }}>
      {children}
    </ListContext.Provider>
  );
}

export function useList() {
  const context = useContext(ListContext);
  if (!context) {
    throw new Error("useList must be used within ListProvider");
  }
  return context;
}

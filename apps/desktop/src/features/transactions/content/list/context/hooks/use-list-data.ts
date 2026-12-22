import { useEffect } from "react";

import type { FilterConfig } from "@/components/query/filters/filter.interface";
import type { SortConfig } from "@/components/query/sort";
import { useTransactions } from "../../use-transactions";
import type { ListContextData } from "../interface";

export function useListData(
  page: number,
  limit: number,
  setPage: (page: number) => void,
  dateFilter: string | undefined,
  sorts: SortConfig[],
  filters: FilterConfig[],
  accountId?: string,
  dateRange?: { from: string; to: string }
): ListContextData {
  const { data, isLoading, error } = useTransactions(
    page,
    limit,
    dateFilter,
    sorts,
    filters,
    accountId,
    dateRange
  );

  useEffect(() => {
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFilter, filters, sorts, dateRange]);

  return {
    transactions: data?.transactions,
    pagination: data?.pagination,
    isLoading,
    isFiltered: filters.length > 0 || dateFilter != null || dateRange != null,
    error: error as Error | null,
  };
}

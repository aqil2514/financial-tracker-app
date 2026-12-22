import type { FilterConfig } from "@/components/query/filters/filter.interface";
import type { SelectOptionsMap } from "@/components/query/filters/panel/panel.interface";
import type { SortConfig } from "@/components/query/sort";
import type { Pagination } from "@/lib/pagination";
import type { TransactionListRow } from "../use-transactions";

export interface ListContextData {
  transactions: TransactionListRow[] | undefined;
  pagination: Pagination | undefined;
  isLoading: boolean;
  /** Ada pencarian/filter/tanggal aktif -- membedakan pesan list kosong. */
  isFiltered: boolean;
  error: Error | null;
}

export interface ListContextFilter {
  /** Pencarian cepat di kolom catatan. */
  query: string;
  setQuery: (query: string) => void;
  /** Chip tipe transaksi; `undefined` = semua. */
  typeFilter: "income" | "expense" | "transfer" | undefined;
  setTypeFilter: (type: ListContextFilter["typeFilter"]) => void;
  filters: FilterConfig[];
  setFilters: (filters: FilterConfig[]) => void;
  filterSelectOptions: SelectOptionsMap;
  sorts: SortConfig[];
  setSorts: (sorts: SortConfig[]) => void;
  /** Rentang tanggal dari `PeriodPicker` (`components/query/period-picker`)
   * — terpisah dari `filters` generik karena butuh `date(date) BETWEEN`,
   * bukan operator `buildWhereClause` biasa (lihat `build-where-conditions.ts`). */
  dateRange: { from: string; to: string } | undefined;
  setDateRange: (range: { from: string; to: string } | undefined) => void;
}

export interface ListContextPageControl {
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
}

export interface ListContextLookup {
  accountName: (id: string | null) => string;
  accountNameParts: (id: string | null) => { name: string; group: string | null };
  categoryName: (id: string | null) => string | null;
}

export interface ListContextType {
  data: ListContextData;
  filter: ListContextFilter;
  pageControl: ListContextPageControl;
  lookup: ListContextLookup;
}

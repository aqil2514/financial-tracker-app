import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getDb } from "@/lib/db";
import type { FilterConfig } from "@/components/query/filters/filter.interface";
import { buildOrderClause } from "@/components/query/sort/builders/sql";
import type { SortConfig } from "@/components/query/sort/sort.interface";
import { buildLimitOffset } from "@/components/query/pagination/builders/sql";
import { buildWhereConditions } from "./build-where-conditions";
import { extractAttachmentCondition } from "./extract-attachment-condition";
import { extractLabelCondition } from "./extract-label-condition";
import { runTransactionsQueries } from "./run-transactions-queries";
import { toTransactionsPageResult } from "./to-transactions-page-result";

export type { TransactionListRow } from "./interface";
export { splitEffectiveLabels } from "./interface";

export const transactionsQueryKey = ["transactions"];

const DEFAULT_ORDER_CLAUSE = "date DESC, id DESC";

// Kolom transactions yang boleh muncul sebagai sortKey — harus
// sinkron dengan SORT_CONFIG di list-card-header.tsx.
const SORTABLE_COLUMNS = ["date", "amount"] as const;

export function useTransactions(
  page: number,
  limit: number,
  date?: string,
  sorts: SortConfig[] = [],
  filters: FilterConfig[] = [],
  accountId?: string,
  dateRange?: { from: string; to: string }
) {
  return useQuery({
    queryKey: [...transactionsQueryKey, page, limit, date, sorts, filters, accountId, dateRange],
    // Daftar lama tetap tampil selagi hasil pencarian baru dimuat.
    placeholderData: keepPreviousData,
    queryFn: async () => {
      // 1. Buka koneksi database.
      const db = await getDb();

      // 2. Pisahkan filter `has_attachment` (butuh EXISTS subquery) dari
      // filter kolom biasa.
      const { remaining: afterAttachment, extraConditions: attachmentConditions } =
        extractAttachmentCondition(filters);

      // 2b. Sama utk filter `label` -- nilai efektifnya hasil fallback
      // transaksi->kategori, bukan kolom asli. `startIndex` dihitung dari
      // JUMLAH PARAM extraCondition attachment yg sudah diproses duluan
      // di atas (attachment SELALU lebih dulu di pipeline ini, lihat
      // urutan push extraConditions di buildWhereClause) supaya numbered
      // placeholder tidak bentrok.
      const labelStartIndex =
        1 + attachmentConditions.reduce((sum, c) => sum + (c.params?.length ?? 0), 0);
      const { remaining, extraConditions: labelConditions } = extractLabelCondition(
        afterAttachment,
        labelStartIndex
      );
      const extraConditions = [...attachmentConditions, ...labelConditions];

      // 3. Bangun klausa WHERE/ORDER BY/LIMIT OFFSET beserta parameternya.
      const { whereClause, params } = buildWhereConditions(
        remaining,
        date,
        extraConditions,
        accountId,
        dateRange
      );
      const orderClause = buildOrderClause(sorts, SORTABLE_COLUMNS, DEFAULT_ORDER_CLAUSE);
      const { clause: limitOffsetClause, params: limitOffsetParams } = buildLimitOffset(
        page,
        limit,
        params.length + 1
      );

      // 4. Jalankan query baris + query total secara paralel.
      const [rows, countResult] = await runTransactionsQueries(db, {
        whereClause,
        params,
        orderClause,
        limitOffsetClause,
        limitOffsetParams,
        accountId,
      });

      // 5. Bentuk hasil: baris transaksi + info pagination dari total.
      return toTransactionsPageResult(rows, countResult, page, limit);
    },
  });
}

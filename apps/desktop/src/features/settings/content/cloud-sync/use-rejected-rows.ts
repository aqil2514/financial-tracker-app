import { useQuery } from "@tanstack/react-query";

import { getDb } from "@/lib/db";
import { formatCurrency } from "@/lib/format-currency";
import { getRejectedLog, rejectedLogQueryKey } from "@/shared/cloud-sync/rejected-log";
import { describeRejected } from "./describe-rejected";

const NAMED_TABLES = ["accounts", "account_groups", "categories", "category_periods", "contacts", "labels"];

async function rowDetail(tableName: string, rowId: string): Promise<string | undefined> {
  const db = await getDb();
  if (tableName === "transactions") {
    const [row] = await db.select<{ note: string | null; amount: number }[]>(
      "SELECT note, amount FROM transactions WHERE id = $1",
      [rowId]
    );
    if (!row) return undefined;
    return [row.note, formatCurrency(row.amount, "IDR")].filter(Boolean).join(", ");
  }
  // Nama tabel dicocokkan ke daftar tetap dulu karena disisipkan ke SQL.
  if (!NAMED_TABLES.includes(tableName)) return undefined;
  const [row] = await db.select<{ name: string }[]>(`SELECT name FROM ${tableName} WHERE id = $1`, [rowId]);
  return row?.name;
}

export function useRejectedRows() {
  return useQuery({
    queryKey: [...rejectedLogQueryKey, "detail"],
    queryFn: async () => {
      const entries = await getRejectedLog();
      return Promise.all(
        entries.map(async (entry) => ({
          ...entry,
          ...describeRejected(entry.tableName, entry.rowId, await rowDetail(entry.tableName, entry.rowId)),
        }))
      );
    },
  });
}

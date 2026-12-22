import { useQuery } from "@tanstack/react-query";
import { getDb } from "@/lib/db";

export type CategoryUsage = { transactionCount: number; labels: string[] };

/** Jumlah transaksi dan nama label tiap kategori. */
export function useCategoryUsage() {
  return useQuery({
    queryKey: ["categories", "usage"],
    queryFn: async (): Promise<Map<string, CategoryUsage>> => {
      const db = await getDb();
      const [counts, labels] = await Promise.all([
        db.select<{ category_id: string; count: number }[]>(
          "SELECT category_id, COUNT(*) AS count FROM transactions WHERE category_id IS NOT NULL GROUP BY category_id"
        ),
        db.select<{ category_id: string; name: string }[]>(
          `SELECT cl.category_id, l.name FROM category_labels cl
           JOIN labels l ON l.id = cl.label_id AND l.deleted_at IS NULL
           WHERE cl.deleted_at IS NULL
           ORDER BY l.name COLLATE NOCASE`
        ),
      ]);

      const usage = new Map<string, CategoryUsage>();
      const get = (id: string) => {
        const entry = usage.get(id) ?? { transactionCount: 0, labels: [] };
        usage.set(id, entry);
        return entry;
      };
      for (const row of counts) get(row.category_id).transactionCount = row.count;
      for (const row of labels) get(row.category_id).labels.push(row.name);
      return usage;
    },
  });
}

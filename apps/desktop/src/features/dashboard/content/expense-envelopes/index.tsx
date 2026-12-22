"use client";

import Link from "next/link";

import { QueryState } from "@/components/query-state";
import { useCategories } from "@/hooks/resources";
import { formatCurrency } from "@/lib/format-currency";
import { CHART_COLORS } from "@/lib/kantong-palette";
import { EnvelopeRing } from "./envelope-ring";
import { useExpenseByCategory } from "./use-expense-by-category";

const MAX_ENVELOPES = 4;

/**
 * "Amplop" pengeluaran bulan ini per kategori. Cincin menunjukkan porsi
 * kategori itu dari total pengeluaran bulan ini — BUKAN anggaran, karena
 * aplikasi belum menyimpan nominal anggaran per kategori.
 */
export function ExpenseEnvelopes() {
  const { data, isLoading, error } = useExpenseByCategory();
  const { data: categories } = useCategories();

  const total = data?.reduce((sum, row) => sum + row.total, 0) ?? 0;
  const categoryName = (id: string | null) =>
    id ? (categories?.find((category) => category.id === id)?.name ?? "Kategori") : "Tanpa kategori";

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold tracking-tight">Pengeluaran per kategori</h2>
        <Link href="/reports" className="text-grape text-sm font-bold">
          Laporan
        </Link>
      </div>
      <QueryState isLoading={isLoading} error={error} />
      {data && data.length === 0 && (
        <p className="text-muted-foreground bg-card rounded-3xl p-5 text-sm">Belum ada pengeluaran bulan ini.</p>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
        {data?.slice(0, MAX_ENVELOPES).map((row, index) => {
          const share = total > 0 ? row.total / total : 0;
          const color = CHART_COLORS[index % CHART_COLORS.length];
          return (
            <Link
              key={row.category_id ?? "none"}
              href="/reports"
              className="bg-card ring-border/70 hover:ring-grape/50 focus-visible:ring-ring/50 block rounded-3xl p-4 ring-1 outline-none focus-visible:ring-3"
            >
              <EnvelopeRing fraction={share} color={color}>
                <span className="text-xs font-extrabold">{Math.round(share * 100)}%</span>
              </EnvelopeRing>
              <p className="mt-3 truncate font-bold">{categoryName(row.category_id)}</p>
              <p className="text-muted-foreground text-sm tabular-nums">{formatCurrency(row.total, "IDR")}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

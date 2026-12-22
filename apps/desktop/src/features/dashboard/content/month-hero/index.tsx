"use client";

import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

import { formatCurrency } from "@/lib/format-currency";
import { APP_LOCALE } from "@/lib/locale";
import { useCurrentMonthSummary } from "../current-month-summary/use-current-month-summary";
import { usePreviousMonthExpense } from "../current-month-summary/use-previous-month-expense";
import { describeExpenseChange } from "./describe-expense-change";

/**
 * Kartu utama Beranda (tema Kantong Warna): selisih uang masuk dan keluar
 * bulan berjalan. Angkanya sama persis dengan kartu "Bulan Ini" lama
 * (useCurrentMonthSummary) — cuma tampilannya yang berubah. Mockup
 * menampilkan "aman dibelanjakan" dari anggaran, tapi aplikasi belum
 * punya nominal anggaran, jadi yang ditampilkan selisih bulan ini.
 */
export function MonthHeroCard() {
  const { data, isLoading, error } = useCurrentMonthSummary();
  const income = data?.income ?? 0;
  const expense = data?.expense ?? 0;
  const net = income - expense;
  const { data: previousExpense } = usePreviousMonthExpense();

  const now = new Date();
  const previousMonthName = new Intl.DateTimeFormat(APP_LOCALE, { month: "long" }).format(
    new Date(now.getFullYear(), now.getMonth() - 1, 1)
  );
  const expenseChange = describeExpenseChange(expense, previousExpense ?? 0, previousMonthName);

  return (
    <section className="bg-navy relative overflow-hidden rounded-3xl p-6 text-white sm:p-7">
      <div className="bg-grape/60 pointer-events-none absolute -top-20 -right-16 size-64 rounded-full" />

      <div className="relative">
        <p className="text-sm text-white/70">{new Intl.DateTimeFormat(APP_LOCALE, { month: "long", year: "numeric" }).format(now)}</p>
        <p className="mt-3 text-lg font-bold">Selisih uang masuk dan keluar</p>
        {isLoading && <p className="mt-2 text-white/70">Memuat...</p>}
        {!!error && (
          <p className="mt-2 text-white/80">
            Gagal memuat: {error instanceof Error ? error.message : String(error)}
          </p>
        )}
        {data && (
          <>
            <p className="mt-1 text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">
              {net > 0 ? "+" : ""}
              {formatCurrency(net, "IDR")}
            </p>
            <p className="mt-1 text-sm text-white/75">
              {net >= 0 ? "Masih surplus bulan ini." : "Pengeluaran lebih besar dari pemasukan bulan ini."}
              {expenseChange && ` ${expenseChange}`}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">
                <ArrowDownLeft className="size-3.5 text-[#9ff0cf]" />
                Masuk {formatCurrency(income, "IDR")}
              </span>
              <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">
                <ArrowUpRight className="size-3.5 text-[#ffb8a3]" />
                Keluar {formatCurrency(expense, "IDR")}
              </span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

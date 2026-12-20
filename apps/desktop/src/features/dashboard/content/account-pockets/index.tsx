"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { QueryState } from "@/components/query-state";
import { resolveAccountIcon } from "@/lib/account-icons";
import { formatCurrency } from "@/lib/format-currency";
import { pocketColor } from "@/lib/kantong-palette";
import { useAccountPockets } from "./use-account-pockets";

const MAX_POCKETS = 5;

/** Deretan "kantong": akun kas/bank sebagai kartu berwarna (warna dan icon
 * dari pengaturan akun). Klik kantong membuka detail akun. */
export function AccountPockets() {
  const { data, isLoading, error } = useAccountPockets();
  const total = data?.reduce((sum, row) => sum + row.balance, 0) ?? 0;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold tracking-tight">Kantong uang</h2>
        <div className="flex items-center gap-4 text-sm">
          {data && <span className="text-muted-foreground">Total {formatCurrency(total, "IDR")}</span>}
          <Link href="/master-data/accounts" className="text-grape flex items-center gap-1 font-bold">
            Semua akun <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
      <QueryState isLoading={isLoading} error={error} />
      {data && data.length === 0 && (
        <p className="text-muted-foreground text-sm">Belum ada akun kas/bank.</p>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {data?.slice(0, MAX_POCKETS).map((account, index) => {
          const Icon = resolveAccountIcon(account.icon);
          return (
            <Link
              key={account.id}
              href={`/accounts/detail?id=${account.id}`}
              style={{ backgroundColor: pocketColor(account.color, index) }}
              className="relative flex h-32 flex-col justify-between overflow-hidden rounded-3xl p-4 text-white transition-transform hover:-translate-y-0.5"
            >
              <span className="pointer-events-none absolute inset-x-0 top-0 h-8 rounded-b-[50%] bg-white/15" />
              <span className="relative flex size-8 items-center justify-center rounded-xl bg-white/25">
                <Icon className="size-4" />
              </span>
              <span className="relative">
                <span className="block truncate text-sm font-semibold opacity-90">{account.name}</span>
                <span className="block truncate text-lg font-extrabold tracking-tight tabular-nums">
                  {formatCurrency(account.balance, "IDR")}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

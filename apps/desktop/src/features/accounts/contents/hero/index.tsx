"use client";

import { QueryState } from "@/components/query-state";
import { formatCurrency } from "@/lib/format-currency";
import { groupColor } from "../summary/group-color";
import { useAccountGroupBalances } from "../summary/use-account-group-balances";

/** Total saldo semua akun aktif beserta komposisinya per grup. */
export function AccountsHero() {
  const { data, isLoading, error } = useAccountGroupBalances();

  if (!data) return <QueryState isLoading={isLoading} error={error} />;

  const total = data.reduce((sum, row) => sum + row.balance, 0);
  // Grup bersaldo nol atau minus tidak punya porsi di batang.
  const parts = data.filter((row) => row.balance > 0);
  const positiveTotal = parts.reduce((sum, row) => sum + row.balance, 0);

  return (
    <section className="bg-navy space-y-3 rounded-3xl p-6 text-white">
      <div>
        <p className="text-sm text-white/70">Total saldo semua akun</p>
        <p className="text-4xl font-extrabold tracking-tight tabular-nums">{formatCurrency(total, "IDR")}</p>
      </div>
      {parts.length > 0 && (
        <>
          <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
            {parts.map((row) => (
              <span key={row.name} style={{ flexGrow: row.balance, backgroundColor: groupColor(data, row.name) }} />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {parts.map((row) => (
              <li key={row.name} className="flex items-center gap-2">
                <span className="size-2.5 rounded-sm" style={{ backgroundColor: groupColor(data, row.name) }} />
                {row.name}
                <b className="tabular-nums">{Math.round((row.balance / positiveTotal) * 100)}%</b>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

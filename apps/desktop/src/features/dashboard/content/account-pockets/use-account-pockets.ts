import { useQuery } from "@tanstack/react-query";
import { getDb } from "@/lib/db";
import { accountBalancesQueryKey } from "@/features/reports/use-account-balances";

export type AccountPocketRow = {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  balance: number;
};

// Turunan dari accountBalancesQueryKey supaya ikut ter-invalidate oleh
// QUERY_DEPENDENCIES (transaksi & akun) tanpa daftar baru.
export const accountPocketsQueryKey = [...accountBalancesQueryKey, "pockets"];

/** Akun kas/bank aktif beserta saldo, warna, dan icon-nya — dipakai kartu
 * "Kantong uang" di Beranda. Rumus saldo sama dengan useAccountBalances. */
export function useAccountPockets() {
  return useQuery({
    queryKey: accountPocketsQueryKey,
    queryFn: async () => {
      const db = await getDb();
      return db.select<AccountPocketRow[]>(
        `SELECT a.id as id, a.name as name, a.icon as icon, a.color as color,
           a.initial_balance
             + COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id = a.id AND type = 'income'), 0)
             - COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id = a.id AND type = 'expense'), 0)
             - COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id = a.id AND type = 'transfer'), 0)
             + COALESCE((SELECT SUM(amount) FROM transactions WHERE transfer_account_id = a.id AND type = 'transfer'), 0)
             as balance
         FROM accounts a
         WHERE a.is_active = 1 AND a.account_type = 'cash'
         ORDER BY balance DESC`
      );
    },
  });
}

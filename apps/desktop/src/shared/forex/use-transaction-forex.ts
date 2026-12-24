import { useQuery } from "@tanstack/react-query";
import { getDb, type Transaction } from "@/lib/db";
import { findForexRecord } from "./forex-transaction";

export const transactionForexQueryKey = ["forex_records", "transaction"];

/** Riwayat valas sebuah transaksi + transaksi utamanya, untuk mengisi form edit. */
export function useTransactionForex(transactionId: string) {
  return useQuery({
    queryKey: [...transactionForexQueryKey, transactionId],
    queryFn: async () => {
      const db = await getDb();
      const record = await findForexRecord(db, transactionId);
      if (!record) return null;
      const rows = await db.select<Transaction[]>("SELECT * FROM transactions WHERE id = $1", [record.transactionId]);
      return { record, main: rows[0] };
    },
  });
}

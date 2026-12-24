"use client";

import { toast } from "sonner";

import { useDbMutation } from "@/hooks/use-db-mutation";
import { QUERY_DEPENDENCIES } from "@/lib/query-dependencies";
import type { DeletedTransactionDebtInfo } from "@/shared/debts/apply-debt-transaction";
import { deleteTransaction } from "@/shared/transactions/delete-transaction";

function describeDebtInfo(debtInfo: DeletedTransactionDebtInfo): string | null {
  if (debtInfo.role === "none") return null;
  if (debtInfo.role === "payment") {
    return "Transaksi ini adalah pelunasan piutang/utang — pelunasannya ikut dibatalkan.";
  }
  return "Transaksi ini adalah pokok piutang/utang — piutang/utangnya tetap ada, tapi kehilangan jejak transaksi asal.";
}

export function useDeleteTransaction() {
  return useDbMutation({
    mutationFn: deleteTransaction,
    onSuccess: (debtInfo) => {
      const message = describeDebtInfo(debtInfo);
      if (message) toast.info(message);
    },
    invalidateKey: QUERY_DEPENDENCIES.transactions,
    successMessage: "Transaksi berhasil dihapus",
    errorMessage: "Gagal menghapus transaksi",
  });
}

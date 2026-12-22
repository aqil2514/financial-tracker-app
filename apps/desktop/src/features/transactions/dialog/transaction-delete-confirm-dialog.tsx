"use client";

import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import { formatCurrency } from "@/lib/format-currency";
import { formatDate } from "@/lib/format-date";
import { useDeleteTransaction } from "../shared/hooks/use-delete-transaction";
import { useTransactionById } from "../shared/hooks/use-transaction-by-id";
import { useTransactionsDialog } from "./context";

export function TransactionDeleteConfirmDialog() {
  const { dialog, closeDialog } = useTransactionsDialog();
  const open = dialog?.type === "delete-confirm";
  const transactionId = open && dialog.dataId ? dialog.dataId : null;

  const deleteTransaction = useDeleteTransaction();
  const { data: transaction } = useTransactionById(transactionId);
  // Sebut transaksinya supaya tidak salah hapus.
  const description = transaction
    ? `${transaction.note || "Tanpa catatan"}, ${formatCurrency(transaction.amount, "IDR")}, ${formatDate(transaction.date, "date-only")}. Tindakan ini tidak bisa dibatalkan.`
    : undefined;

  function handleConfirm() {
    if (transactionId == null) return;
    deleteTransaction.mutate(transactionId, { onSuccess: closeDialog });
  }

  return (
    <ConfirmDeleteDialog
      open={open}
      onOpenChange={(next) => !next && closeDialog()}
      onConfirm={handleConfirm}
      isPending={deleteTransaction.isPending}
      title="Hapus transaksi ini?"
      description={description}
    />
  );
}

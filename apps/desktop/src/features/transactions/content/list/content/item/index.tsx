"use client";

import { useTransactionsDialog } from "../../../../dialog";
import type { TransactionListRow } from "../../use-transactions";
import { ItemActions } from "./actions";
import { ItemAmount } from "./amount";
import { ItemInfo } from "./info";

export const TransactionListItem = ({ tx }: { tx: TransactionListRow }) => {
  const { openDialog } = useTransactionsDialog();

  return (
    <div className="flex items-center gap-2">
      {/* Menu aksi sengaja di luar tombol ini: tombol tidak boleh bersarang. */}
      <button
        type="button"
        onClick={() => openDialog("detail", String(tx.id))}
        className="hover:bg-muted/60 focus-visible:ring-ring/50 flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 rounded-xl px-1 py-3 text-left transition-colors outline-none focus-visible:ring-3"
      >
        <ItemInfo tx={tx} />
        <ItemAmount tx={tx} />
      </button>
      <ItemActions tx={tx} />
    </div>
  );
};

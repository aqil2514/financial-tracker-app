"use client";

import { Eye, Pencil, Trash2 } from "lucide-react";

import { ListItemActionsMenu } from "@/components/list-item-actions-menu";
import { useTransactionsDialog } from "../../../../dialog";
import type { TransactionListRow } from "../../use-transactions";

export const ItemActions = ({ tx }: { tx: TransactionListRow }) => {
  const { openDialog } = useTransactionsDialog();

  return (
    <ListItemActionsMenu
      actions={[
        { label: "Lihat Detail", icon: Eye, onClick: () => openDialog("detail", String(tx.id)) },
        { label: "Edit", icon: Pencil, onClick: () => openDialog("edit", String(tx.id)) },
        {
          label: "Hapus",
          icon: Trash2,
          variant: "destructive",
          onClick: () => openDialog("delete-confirm", String(tx.id)),
        },
      ]}
    />
  );
};

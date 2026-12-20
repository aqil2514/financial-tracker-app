"use client";

import type { TransactionListRow } from "../../use-transactions";
import { ItemActions } from "./actions";
import { ItemInfo } from "./info";

export const TransactionListItem = ({ tx }: { tx: TransactionListRow }) => {
  return (
    <div className="bg-muted/50 hover:bg-muted flex items-center justify-between gap-3 rounded-2xl p-3.5 transition-colors">
      <ItemInfo tx={tx} />
      <ItemActions tx={tx} />
    </div>
  );
};

import { formatCurrency } from "@/lib/format-currency";
import { formatDate } from "@/lib/format-date";
import { typeConfig } from "../../../../shared/constants";
import type { TransactionListRow } from "../../use-transactions";

export const ItemAmount = ({ tx }: { tx: TransactionListRow }) => {
  const config = typeConfig[tx.type];
  const time = formatDate(tx.date, "time-only");

  return (
    <span className="block shrink-0 text-right">
      <span className={`block font-bold tabular-nums ${config.className}`}>
        {tx.type === "expense" ? "-" : tx.type === "income" ? "+" : ""}
        {formatCurrency(tx.amount, "IDR")}
      </span>
      {tx.running_balance != null && (
        <span className="text-muted-foreground block text-xs">
          Saldo {formatCurrency(tx.running_balance, "IDR")}
        </span>
      )}
      {time && <span className="text-muted-foreground block text-xs">{time}</span>}
    </span>
  );
};

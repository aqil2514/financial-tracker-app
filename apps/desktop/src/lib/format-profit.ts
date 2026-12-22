import { formatCurrency } from "@/lib/format-currency";

export function formatProfit(profit: number) {
  return `${profit >= 0 ? "+" : "-"} ${formatCurrency(Math.abs(profit), "IDR")}`;
}

/** Persen terhadap modal posisi aktif, bukan modal historis. */
export function formatProfitPercent(profit: number, modal: number) {
  const percent = modal !== 0 ? (profit / modal) * 100 : 0;
  return `${percent >= 0 ? "+" : ""}${percent.toLocaleString("id-ID", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}%`;
}

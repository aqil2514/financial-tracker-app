import { formatCurrency } from "@/lib/format-currency";
import { cn } from "@/lib/utils";
import { formatProfit, formatProfitPercent } from "@/lib/format-profit";
import type { InvestmentOverviewItem } from "./use-investment-overview";

export function InvestmentsHero({ items }: { items: InvestmentOverviewItem[] }) {
  const modal = items.reduce((sum, item) => sum + item.account.balance, 0);
  const marketValue = items.reduce((sum, item) => sum + item.marketValue, 0);
  const profit = marketValue - modal;

  return (
    <div className="bg-navy flex flex-wrap items-end gap-6 rounded-3xl px-6 py-5 text-white">
      <div className="flex-[2_1_280px]">
        <p className="text-[13px] text-white/80">Total nilai pasar</p>
        <p className="text-3xl font-extrabold sm:text-4xl">{formatCurrency(marketValue, "IDR")}</p>
      </div>
      <div className="flex-[1_1_170px]">
        <p className="text-[13px] text-white/80">Total modal</p>
        <p className="text-xl font-extrabold">{formatCurrency(modal, "IDR")}</p>
      </div>
      <div className="flex-[1_1_220px]">
        <p className="text-[13px] text-white/80">Belum terealisasi (posisi aktif)</p>
        <p className={cn("text-xl font-extrabold", profit >= 0 ? "text-emerald-300" : "text-rose-300")}>
          {formatProfit(profit)} · {formatProfitPercent(profit, modal)}
        </p>
      </div>
    </div>
  );
}

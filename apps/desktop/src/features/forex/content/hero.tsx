import { formatCurrency } from "@/lib/format-currency";
import { formatProfit, formatProfitPercent } from "@/lib/format-profit";
import { cn } from "@/lib/utils";
import { summarizeForex, type ForexValuation } from "./summarize-forex";

export function ForexHero({ items }: { items: ForexValuation[] }) {
  const { value, modal, profit, unratedCount } = summarizeForex(items);

  return (
    <div className="bg-navy flex flex-wrap items-end gap-6 rounded-3xl px-6 py-5 text-white">
      <div className="flex-[2_1_280px]">
        <p className="text-[13px] text-white/80">Total nilai terkini</p>
        <p className="text-3xl font-extrabold sm:text-4xl">{formatCurrency(value, "IDR")}</p>
        {unratedCount > 0 && (
          <p className="text-[13px] text-white/80">{unratedCount} akun belum diisi kursnya, tidak ikut dihitung</p>
        )}
      </div>
      <div className="flex-[1_1_170px]">
        <p className="text-[13px] text-white/80">Modal akun berkurs</p>
        <p className="text-xl font-extrabold">{formatCurrency(modal, "IDR")}</p>
      </div>
      <div className="flex-[1_1_220px]">
        <p className="text-[13px] text-white/80">Selisih kurs belum terealisasi</p>
        <p className={cn("text-xl font-extrabold", profit >= 0 ? "text-emerald-300" : "text-rose-300")}>
          {formatProfit(profit)} · {formatProfitPercent(profit, modal)}
        </p>
      </div>
    </div>
  );
}

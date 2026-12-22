"use client";

import { formatCurrency } from "@/lib/format-currency";
import { formatProfit } from "@/lib/format-profit";
import { useDebtsSummaryPage } from "../page";
import { summarizeDebts } from "./summarize-debts";

export function DebtsHero() {
  const { receivables, payables } = useDebtsSummaryPage();
  const { receivable, payable, net } = summarizeDebts(receivables, payables);

  return (
    <div className="bg-navy flex flex-wrap gap-6 rounded-3xl px-6 py-5 text-white">
      <HeroFigure label="Piutang belum dibayar" value={formatCurrency(receivable, "IDR")} className="text-emerald-300" />
      <HeroFigure label="Utang belum Anda bayar" value={formatCurrency(payable, "IDR")} className="text-rose-300" />
      <HeroFigure label="Selisih bersih" value={formatProfit(net)} />
    </div>
  );
}

function HeroFigure({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="flex-[1_1_220px]">
      <p className="text-[13px] text-white/80">{label}</p>
      <p className={`text-2xl font-extrabold sm:text-3xl ${className ?? ""}`}>{value}</p>
    </div>
  );
}

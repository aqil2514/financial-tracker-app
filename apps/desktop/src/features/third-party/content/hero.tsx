"use client";

import { formatCurrency } from "@/lib/format-currency";
import { useThirdPartySummary } from "./balances/use-third-party-summary";
import { summarizeThirdParty } from "./summarize-third-party";

export function ThirdPartyHero() {
  const { data: rows } = useThirdPartySummary();
  const { total, ownerCount, accountCount } = summarizeThirdParty(rows ?? []);

  return (
    <div className="bg-navy flex flex-wrap items-end gap-6 rounded-3xl px-6 py-5 text-white">
      <div className="flex-[2_1_320px]">
        <p className="text-[13px] text-white/80">Total titipan yang Anda pegang</p>
        <p className="text-3xl font-extrabold sm:text-4xl">{formatCurrency(total, "IDR")}</p>
      </div>
      <div className="flex-[1_1_140px]">
        <p className="text-[13px] text-white/80">Pemilik</p>
        <p className="text-xl font-extrabold">{ownerCount} orang</p>
      </div>
      <div className="flex-[1_1_140px]">
        <p className="text-[13px] text-white/80">Tempat</p>
        <p className="text-xl font-extrabold">{accountCount} akun</p>
      </div>
    </div>
  );
}

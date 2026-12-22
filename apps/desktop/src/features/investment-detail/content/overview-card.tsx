"use client";

import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";
import { InfoIcon } from "lucide-react";

import { QueryState } from "@/components/query-state";
import { Card, CardContent } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatCurrency } from "@/lib/format-currency";
import { cn } from "@/lib/utils";
import { UpdateMarketValueDialog } from "@/shared/investments/update-market-value/update-market-value-dialog";
import { useInvestmentAccount } from "@/shared/investments/use-investment-account";
import { useInvestmentPurchases } from "@/shared/investments/use-investment-purchases";
import { summarizePurchases } from "./summarize-purchases";

/** Nilai pasar, untung/rugi belum terealisasi, dan ringkasan pembelian satu
 * akun investasi. Persen dihitung dari `balance` (modal posisi AKTIF), bukan
 * modal historis — lihat docs/concept/konsep-investasi.md. */
export function OverviewCard({ accountId, balance }: { accountId: string; balance: number }) {
  const { data: investmentAccount, isLoading, error } = useInvestmentAccount(accountId);
  const { data: purchases } = useInvestmentPurchases(accountId);

  if (isLoading || error) {
    return (
      <Card>
        <CardContent>
          <QueryState isLoading={isLoading} error={error} />
        </CardContent>
      </Card>
    );
  }

  if (!investmentAccount) return null;

  const marketValue = investmentAccount.current_market_value;
  const profit = marketValue - balance;
  const percent = balance !== 0 ? (profit / balance) * 100 : 0;
  const { totalUnit, pending, settled, unvaluedCount } = summarizePurchases(purchases ?? []);
  const unitName = investmentAccount.unit_label;
  // `updated_at` dari SQLite datetime('now') selalu UTC ("YYYY-MM-DD HH:mm:ss"),
  // jadi "Z" wajib supaya selisih waktunya tidak meleset sebesar zona waktu.
  const updatedAgo = formatDistanceToNow(new Date(`${investmentAccount.updated_at.replace(" ", "T")}Z`), {
    addSuffix: true,
    locale: id,
  });
  const sign = profit >= 0 ? "+" : "-";

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-[1_1_280px]">
            <p className="text-muted-foreground text-[13px]">Nilai pasar terkini</p>
            <p className="text-3xl font-extrabold sm:text-4xl">{formatCurrency(marketValue, "IDR")}</p>
            <p className="text-muted-foreground text-[13px]">Diperbarui {updatedAgo}</p>
          </div>
          <span
            className={cn(
              "rounded-full px-4 py-2 text-sm font-extrabold",
              profit >= 0 ? "bg-income/10 text-income" : "bg-expense/10 text-expense"
            )}
          >
            {sign} {formatCurrency(Math.abs(profit), "IDR")} · {sign}
            {Math.abs(percent).toLocaleString("id-ID", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}%
          </span>
          <UpdateMarketValueDialog
            accountId={accountId}
            currentValue={marketValue}
            balance={balance}
            updatedAgo={updatedAgo}
          />
        </div>

        <div className="flex flex-wrap gap-4 border-t pt-4">
          <Stat
            label="Modal"
            value={formatCurrency(balance, "IDR")}
            info="Total uang yang ditanamkan lewat transfer kas ke akun ini (saldo akun), bukan nilai pasar. Tidak terpengaruh pembaruan nilai pasar."
          />
          <Stat
            label={`Rata-rata beli per ${unitName}`}
            value={totalUnit !== 0 ? formatCurrency(balance / totalUnit, "IDR") : "—"}
          />
          <Stat
            label="Pembelian selesai"
            value={formatCurrency(settled, "IDR")}
            info="Dihitung dari jumlah × harga di riwayat pembelian, bukan dari nominal transfer (Modal), jadi keduanya boleh berbeda."
          />
          <Stat
            label="Pembelian pending"
            value={formatCurrency(pending, "IDR")}
            note={unvaluedCount > 0 ? `${unvaluedCount} transaksi belum diketahui nilainya` : undefined}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function Stat({
  label,
  value,
  info,
  note,
}: {
  label: string;
  value: string;
  info?: string;
  note?: string;
}) {
  return (
    <div className="flex-[1_1_180px]">
      <div className="text-muted-foreground flex items-center gap-1 text-[13px]">
        {label}
        {info && (
          <Tooltip>
            <TooltipTrigger
              render={
                <button type="button" className="hover:text-foreground" aria-label={`Penjelasan ${label}`} />
              }
            >
              <InfoIcon className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent side="right" className="max-w-xs">
              {info}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
      <p className="text-xl font-extrabold">{value}</p>
      {note && <p className="text-muted-foreground text-xs">{note}</p>}
    </div>
  );
}

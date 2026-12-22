"use client";

import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";

import { QueryState } from "@/components/query-state";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format-currency";
import { formatProfit, formatProfitPercent } from "@/lib/format-profit";
import { cn } from "@/lib/utils";
import { formatForexUnit, formatRate } from "@/shared/forex/forex-format";
import { UpdateForexRateDialog } from "@/shared/forex/update-rate/update-forex-rate-dialog";
import { useForexAccount } from "@/shared/forex/use-forex-account";
import { useForexHoldingSummary } from "@/shared/forex/use-forex-queries";

// Nilai terkini = unit × kurs, untung/rugi belum terealisasi = nilai terkini − modal (accounts.balance).
// Modal tetap dari saldo akun, tidak terpengaruh update kurs. Persentase berbasis posisi aktif.
export function OverviewCard({ accountId, balance }: { accountId: string; balance: number }) {
  const { data: forexAccount, isLoading, error } = useForexAccount(accountId);
  const { data: holding } = useForexHoldingSummary(accountId);

  if (isLoading || error) {
    return (
      <Card>
        <CardContent>
          <QueryState isLoading={isLoading} error={error} />
        </CardContent>
      </Card>
    );
  }
  if (!forexAccount) return null;

  const unit = holding?.remainingUnit ?? 0;
  const averageCost = holding?.averageCostPerUnit ?? 0;
  const rate = forexAccount.current_rate;
  const hasRate = rate > 0;
  const value = unit * rate;
  const profit = value - balance;

  // updated_at dari SQLite datetime('now') bernilai UTC, "Z" wajib supaya selisih ke sekarang benar.
  const updatedAgo = formatDistanceToNow(new Date(`${forexAccount.updated_at.replace(" ", "T")}Z`), {
    addSuffix: true,
    locale: id,
  });

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-[1_1_280px]">
            <p className="text-muted-foreground text-[13px]">Jumlah dipegang</p>
            <p className="text-3xl font-extrabold sm:text-4xl">{formatForexUnit(unit, forexAccount.currency)}</p>
            <p className="text-muted-foreground text-[13px]">
              {hasRate ? `≈ ${formatCurrency(value, "IDR")}` : "Isi kurs untuk melihat nilainya dalam rupiah"}
            </p>
          </div>
          {hasRate && (
            <span
              className={cn(
                "rounded-full px-4 py-2 text-sm font-extrabold",
                profit >= 0 ? "bg-income/10 text-income" : "bg-expense/10 text-expense"
              )}
            >
              {formatProfit(profit)} · {formatProfitPercent(profit, balance)}
            </span>
          )}
          <UpdateForexRateDialog accountId={accountId} currentRate={rate} />
        </div>

        <div className="flex flex-wrap gap-4 border-t pt-4">
          <Stat label="Modal" value={formatCurrency(balance, "IDR")} />
          <Stat
            label={`Rata-rata beli per ${forexAccount.currency}`}
            value={averageCost > 0 ? formatRate(averageCost) : "—"}
          />
          <Stat label="Kurs terkini" value={hasRate ? formatRate(rate) : "Belum diisi"} />
          <Stat label="Kurs diperbarui" value={updatedAgo} />
        </div>
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-[1_1_180px]">
      <p className="text-muted-foreground text-[13px]">{label}</p>
      <p className="text-xl font-extrabold first-letter:uppercase">{value}</p>
    </div>
  );
}

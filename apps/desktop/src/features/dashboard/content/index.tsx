import { AccountPockets } from "./account-pockets";
import { ExpenseEnvelopes } from "./expense-envelopes";
import { MiniTrendChart } from "./mini-trend-chart";
import { MonthHeroCard } from "./month-hero";
import { OweSummary } from "./owe-summary";
import { RecentTransactionsCard } from "./recent-transactions";
import { TotalBalanceCard } from "./total-balance";

/** Beranda tema "Kantong Warna": kartu selisih bulan ini + total saldo,
 * deretan kantong (akun kas/bank), ringkasan
 * piutang/utang/titipan, amplop pengeluaran per kategori, tren
 * arus kas, dan transaksi terbaru. */
export function DashboardContent() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <MonthHeroCard />
        <TotalBalanceCard />
      </div>

      <AccountPockets />

      <OweSummary />

      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <ExpenseEnvelopes />
          <MiniTrendChart />
        </div>
        <RecentTransactionsCard />
      </div>
    </div>
  );
}

import { Pressable, ScrollView, View } from "react-native";
import { Link } from "expo-router";
import { Plus } from "lucide-react-native";
import { AccountPockets } from "./account-pockets";
import { ExpenseEnvelopes } from "./expense-envelopes";
import { MonthHero } from "./month-hero";
import { OweSummary } from "./owe-summary";
import { RecentTransactions } from "./recent-transactions";
import { TotalBalance } from "./total-balance";
import { TrendCard } from "./trend-card";

// Beranda tema Kantong Warna, isinya sama dengan desktop: kartu selisih bulan ini, total saldo,
// deretan kantong (akun kas/bank), ringkasan piutang/utang/titipan, amplop pengeluaran per
// kategori, tren arus kas, transaksi terbaru, dan tombol "+" untuk mencatat transaksi.
export function DashboardContent() {
  return (
    <View className="flex-1">
      <ScrollView contentContainerClassName="gap-5 px-4 pb-28 pt-1">
        <MonthHero />
        <TotalBalance />
        <AccountPockets />
        <OweSummary />
        <ExpenseEnvelopes />
        <TrendCard />
        <RecentTransactions />
      </ScrollView>
      <Link href="/transactions/new" asChild>
        <Pressable
          accessibilityLabel="Catat transaksi"
          className="absolute bottom-5 right-5 size-14 items-center justify-center rounded-full bg-coral shadow-lg"
        >
          <Plus size={26} color="#FFFFFF" strokeWidth={2.6} />
        </Pressable>
      </Link>
    </View>
  );
}

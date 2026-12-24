import { Text, View } from "react-native";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react-native";
import { Skeleton } from "@/components/skeleton";
import { currentMonth, formatCurrency, MONTH_NAMES, monthDateRange, shiftMonth } from "@/lib/utils";
import { useCashflowSummary } from "@/features/reports/cashflow/use-cashflow-summary";
import { describeExpenseChange } from "./describe-expense-change";
import { usePreviousMonthExpense } from "./use-previous-month-expense";

// Kartu utama Beranda tema Kantong Warna: selisih uang masuk dan keluar
// bulan ini (angka sama dengan kartu "Bulan Ini" lama). Mockup menampilkan
// "aman dibelanjakan" dari anggaran, tapi aplikasi belum menyimpan nominal
// anggaran, jadi yang tampil selisih bulan ini.
export function MonthHero() {
  const month = currentMonth();
  const { from, to } = monthDateRange(month);
  const { data, isLoading } = useCashflowSummary(from, to);
  const net = data.income - data.expense;
  const [year, monthNumber] = month.split("-").map(Number);
  const { data: previousExpense } = usePreviousMonthExpense();
  const previousMonthName = MONTH_NAMES[Number(shiftMonth(month, -1).slice(5, 7)) - 1];
  const expenseChange = describeExpenseChange(data.expense, previousExpense, previousMonthName);

  return (
    <View className="overflow-hidden rounded-3xl bg-navy p-5">
      <View className="absolute -right-12 -top-16 size-48 rounded-full bg-grape opacity-50" />
      <View className="absolute -bottom-20 right-10 size-40 rounded-full bg-coral opacity-40" />
      <Text className="text-xs text-white/70">
        {MONTH_NAMES[monthNumber - 1]} {year}
      </Text>
      <Text className="mt-2 text-base font-bold text-white">Selisih uang masuk dan keluar</Text>
      {isLoading ? (
        <Skeleton className="mt-2 h-9 w-52" />
      ) : (
        <Text className="mt-1 text-[32px] font-extrabold text-white" numberOfLines={1} adjustsFontSizeToFit>
          {net > 0 ? "+" : net < 0 ? "-" : ""}
          {formatCurrency(Math.abs(net))}
        </Text>
      )}
      {!isLoading && (
        <Text className="mt-1 text-xs text-white/75">
          {net >= 0 ? "Masih surplus bulan ini." : "Pengeluaran lebih besar dari pemasukan bulan ini."}
          {expenseChange && ` ${expenseChange}`}
        </Text>
      )}
      <View className="mt-3 flex-row flex-wrap gap-2">
        <View className="flex-row items-center gap-1 rounded-full bg-white/15 px-3 py-1.5">
          <ArrowDownLeft size={13} color="#9FF0CF" />
          <Text className="text-xs font-bold text-white">Masuk {formatCurrency(data.income)}</Text>
        </View>
        <View className="flex-row items-center gap-1 rounded-full bg-white/15 px-3 py-1.5">
          <ArrowUpRight size={13} color="#FFB8A3" />
          <Text className="text-xs font-bold text-white">Keluar {formatCurrency(data.expense)}</Text>
        </View>
      </View>
    </View>
  );
}

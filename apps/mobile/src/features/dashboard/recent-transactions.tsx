import { Pressable, Text, View } from "react-native";
import { Link } from "expo-router";
import { Skeleton } from "@/components/skeleton";
import { TransactionItem } from "@/features/transactions/content/transaction-list-item";
import { useRecentTransactions } from "./use-recent-transactions";

export function RecentTransactions() {
  const { data: transactions, isLoading } = useRecentTransactions();

  return (
    <View className="gap-2">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-base font-extrabold text-neutral-900">Baru saja</Text>
        <Link href="/transactions" asChild>
          <Pressable>
            <Text className="text-xs font-bold text-grape">Lihat semua</Text>
          </Pressable>
        </Link>
      </View>
      {isLoading ? (
        [0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full rounded-lg" />)
      ) : transactions.length === 0 ? (
        <Text className="text-sm text-neutral-500">Belum ada transaksi.</Text>
      ) : (
        transactions.map((transaction) => (
          <TransactionItem key={transaction.id} transaction={transaction} />
        ))
      )}
    </View>
  );
}

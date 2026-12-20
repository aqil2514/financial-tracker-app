import { Badge } from "@/components/badge";
import { AMOUNT_COLOR, TYPE_LABEL } from "@/constants";
import { descriptionToPlainText, formatCurrency } from "@/lib/utils";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react-native";
import { TransactionListItem } from "../types";

// Kotak icon berwarna per tipe transaksi (tema Kantong Warna).
const TYPE_ICON = {
  income: { icon: ArrowDownLeft, bg: "#22B88F" },
  expense: { icon: ArrowUpRight, bg: "#FF7A59" },
  transfer: { icon: ArrowLeftRight, bg: "#3FA9F5" },
} as const;

export function TransactionItem({ transaction }: { transaction: TransactionListItem }) {
  const router = useRouter();
  const isTransfer = transaction.type === "transfer";
  // date = "YYYY-MM-DDTHH:mm"; baris lama bisa hanya tanggal (tanpa jam).
  const time = transaction.date.split("T")[1]?.slice(0, 5).replace(":", ".");
  const description = descriptionToPlainText(transaction.description).replace(/\s*\n\s*/g, " · ");
  const typeIcon = TYPE_ICON[transaction.type];
  const Icon = typeIcon.icon;

  return (
    <Pressable
      className="flex-row gap-3 rounded-3xl bg-white p-3"
      onPress={() =>
        router.push({
          pathname: "/transactions/[id]/edit",
          params: { id: transaction.id },
        })
      }
    >
      <View
        className="size-10 items-center justify-center rounded-2xl"
        style={{ backgroundColor: typeIcon.bg }}
      >
        <Icon size={18} color="#FFFFFF" />
      </View>
      <View className="flex-1">
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-2">
            <Text className="font-bold text-neutral-900">{transaction.note}</Text>
            {description && (
              <Text className="mt-0.5 text-xs text-neutral-500" numberOfLines={1}>
                {description}
              </Text>
            )}
            <Text className="mt-1 text-xs text-neutral-500">
              {isTransfer
                ? `${transaction.account} → ${transaction.transferAccount}`
                : transaction.account}
            </Text>
          </View>
          <View className="items-end">
            <Text className={`font-extrabold ${AMOUNT_COLOR[transaction.type]}`}>
              {transaction.type === "expense" ? "-" : transaction.type === "income" ? "+" : ""}
              {formatCurrency(transaction.amount)}
            </Text>
            {time && <Text className="mt-0.5 text-xs text-neutral-500">{time}</Text>}
          </View>
        </View>

        <View className="mt-2 flex-row items-center gap-2">
          <Badge label={TYPE_LABEL[transaction.type]} />
          {transaction.category && <Badge label={transaction.category} />}
          {transaction.labels?.map((name) => (
            <Badge key={name} label={`# ${name}`} />
          ))}
          {transaction.hasAttachment && <Badge label="📎" />}
        </View>
      </View>
    </Pressable>
  );
}

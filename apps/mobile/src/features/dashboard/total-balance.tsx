import { Text, View } from "react-native";
import { Skeleton } from "@/components/skeleton";
import { ACCOUNT_TYPE_OPTIONS } from "@/lib/account-types";
import { formatCurrency, formatCurrencyShort } from "@/lib/utils";
import {
  useBalancesByAccountType,
  type AccountTypeBalanceRow,
} from "@/features/reports/account-type/use-balances-by-account-type";

// Warna per tipe akun dibuat tetap (sama dengan desktop), supaya tidak bertukar saat urutan nilainya berubah.
const TYPE_COLORS: Record<AccountTypeBalanceRow["account_type"], string> = {
  cash: "#7C5CFF",
  investment: "#3FA9F5",
  forex: "#FF7A59",
  debt: "#FFBE2E",
  third_party: "#22B88F",
};

// Nama pendek untuk legenda; tipe lain memakai label standarnya.
const SHORT_LABELS: Partial<Record<AccountTypeBalanceRow["account_type"], string>> = {
  debt: "Piutang",
  third_party: "Titipan",
};

// Total semua akun aktif beserta porsinya per tipe akun, sama dengan desktop.
export function TotalBalance() {
  const { data, isLoading } = useBalancesByAccountType();
  const total = data.reduce((sum, row) => sum + row.total, 0);
  const parts = data.filter((row) => row.total > 0);

  return (
    <View className="gap-3 rounded-3xl bg-white p-4">
      <Text className="text-sm font-bold text-neutral-500">Total saldo</Text>
      {isLoading ? (
        <Skeleton className="h-8 w-48" />
      ) : (
        <Text
          className={`text-3xl font-extrabold ${total < 0 ? "text-red-600" : "text-neutral-900"}`}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatCurrency(total)}
        </Text>
      )}
      {parts.length > 0 && (
        <>
          <View className="h-3 flex-row gap-0.5 overflow-hidden rounded-full">
            {parts.map((part) => (
              <View
                key={part.account_type}
                style={{ flexGrow: part.total, flexBasis: 0, backgroundColor: TYPE_COLORS[part.account_type] }}
              />
            ))}
          </View>
          <View className="flex-row flex-wrap justify-between gap-y-1.5">
            {parts.map((part) => (
              <View key={part.account_type} className="w-[48%] flex-row items-center gap-1.5">
                <View className="size-2 rounded-full" style={{ backgroundColor: TYPE_COLORS[part.account_type] }} />
                <Text className="flex-1 text-xs text-neutral-500" numberOfLines={1}>
                  {SHORT_LABELS[part.account_type] ?? ACCOUNT_TYPE_OPTIONS[part.account_type].label}
                </Text>
                <Text className="text-xs font-bold text-neutral-900">{formatCurrencyShort(part.total)}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

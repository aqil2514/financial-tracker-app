import { useCallback } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Skeleton } from "@/components/skeleton";
import { useDatabase } from "@/lib/database";
import { formatCurrency } from "@/lib/utils";
import { getThirdPartySummary, type ThirdPartySummaryRow } from "@/shared/third-party-funds";
import { useContactSummary } from "@/features/debts/content/use-contact-summary";
import { useReportQuery } from "@/features/reports/shared/use-report-query";

const EMPTY: ThirdPartySummaryRow[] = [];

// Tiga angka yang tidak terlihat di kantong: piutang, utang, dan titipan (sama dengan desktop).
export function OweSummary() {
  const router = useRouter();
  const db = useDatabase();
  const debts = useContactSummary();
  const fetcher = useCallback(() => getThirdPartySummary(db), [db]);
  const thirdParty = useReportQuery("third-party", fetcher, EMPTY);

  const receivables = debts.summary.filter((row) => row.receivable_remaining > 0);
  const payables = debts.summary.filter((row) => row.payable_remaining > 0);
  const owners = new Set(thirdParty.data.map((row) => row.contactId));

  const items: { href: Href; label: string; value: number; caption: string; className: string }[] = [
    {
      href: "/debts",
      label: "Piutang belum dibayar",
      value: receivables.reduce((sum, row) => sum + row.receivable_remaining, 0),
      caption: `${receivables.length} orang`,
      className: "text-emerald-600",
    },
    {
      href: "/debts",
      label: "Utang belum Anda bayar",
      value: payables.reduce((sum, row) => sum + row.payable_remaining, 0),
      caption: `${payables.length} orang`,
      className: "text-red-600",
    },
    {
      href: "/third-party",
      label: "Titipan yang Anda pegang",
      value: thirdParty.data.reduce((sum, row) => sum + row.remaining, 0),
      caption: `${owners.size} pemilik`,
      className: "text-navy",
    },
  ];

  // Refetch saat layar kembali fokus tidak boleh memunculkan skeleton lagi.
  const isFirstLoad = thirdParty.isLoading || (debts.isLoading && debts.summary.length === 0);
  if (isFirstLoad) return <Skeleton className="h-56 w-full rounded-3xl" />;

  return (
    <View className="gap-3">
      {items.map((item) => (
        <Pressable
          key={item.label}
          onPress={() => router.push(item.href)}
          className="flex-row items-center justify-between gap-3 rounded-3xl bg-white p-4"
        >
          <View className="flex-1">
            <Text className="text-xs text-neutral-500">{item.label}</Text>
            <Text className={`text-xl font-extrabold ${item.className}`} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(item.value)}
            </Text>
            <Text className="text-xs text-neutral-400">{item.caption}</Text>
          </View>
          <ChevronRight size={18} color="#A5A3BA" />
        </Pressable>
      ))}
    </View>
  );
}

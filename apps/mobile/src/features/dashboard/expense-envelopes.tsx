import { useCallback } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Svg, { Circle } from "react-native-svg";
import { Skeleton } from "@/components/skeleton";
import { useDatabase } from "@/lib/database";
import { currentMonth, formatCurrency, monthDateRange } from "@/lib/utils";
import { EXCLUDE_THIRD_PARTY_TRANSACTIONS_SQL } from "@/shared/third-party-funds";
import { useReportQuery } from "@/features/reports/shared/use-report-query";

type Row = { category_id: string | null; category_name: string | null; total: number };

const EMPTY: Row[] = [];
const MAX_ENVELOPES = 4;
const COLORS = ["#7C5CFF", "#FF7A59", "#3FA9F5", "#22B88F"];
const SIZE = 64;
const THICKNESS = 9;

// "Amplop" pengeluaran bulan ini per kategori, sama dengan desktop: cincin menunjukkan porsi
// kategori dari total pengeluaran bulan ini (BUKAN anggaran). Filter sama dengan kartu utama.
export function ExpenseEnvelopes() {
  const router = useRouter();
  const db = useDatabase();
  const { from, to } = monthDateRange(currentMonth());

  const fetcher = useCallback(
    () =>
      db.getAllAsync<Row>(
        `SELECT transactions.category_id AS category_id,
                (SELECT name FROM categories WHERE categories.id = transactions.category_id) AS category_name,
                SUM(amount) AS total
         FROM transactions
         WHERE type = 'expense'
           AND is_cash_neutral = 0
           AND ${EXCLUDE_THIRD_PARTY_TRANSACTIONS_SQL}
           AND date(date) BETWEEN ? AND ?
         GROUP BY transactions.category_id
         ORDER BY total DESC`,
        [from, to]
      ),
    [db, from, to]
  );

  const { data, isLoading } = useReportQuery(`${from}|${to}`, fetcher, EMPTY);
  const total = data.reduce((sum, row) => sum + row.total, 0);
  const openReports = () => router.push("/reports");

  return (
    <View className="gap-2">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-base font-extrabold text-neutral-900">Pengeluaran per kategori</Text>
        <Pressable onPress={openReports}>
          <Text className="text-xs font-bold text-grape">Laporan</Text>
        </Pressable>
      </View>
      {isLoading ? (
        <Skeleton className="h-36 w-full rounded-3xl" />
      ) : data.length === 0 ? (
        <Text className="text-sm text-neutral-500">Belum ada pengeluaran bulan ini.</Text>
      ) : (
        <View className="flex-row flex-wrap justify-between gap-y-3">
          {data.slice(0, MAX_ENVELOPES).map((row, index) => (
            <Pressable
              key={row.category_id ?? "none"}
              onPress={openReports}
              className="w-[48%] rounded-3xl bg-white p-4"
            >
              <Ring fraction={total > 0 ? row.total / total : 0} color={COLORS[index % COLORS.length]} />
              <Text className="mt-3 font-bold text-neutral-900" numberOfLines={1}>
                {row.category_id ? (row.category_name ?? "Kategori") : "Tanpa kategori"}
              </Text>
              <Text className="text-xs text-neutral-500" numberOfLines={1}>
                {formatCurrency(row.total)}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

function Ring({ fraction, color }: { fraction: number; color: string }) {
  const radius = (SIZE - THICKNESS) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, fraction));
  const circle = { cx: SIZE / 2, cy: SIZE / 2, r: radius, fill: "none", strokeWidth: THICKNESS };

  return (
    <View style={{ width: SIZE, height: SIZE }}>
      <Svg width={SIZE} height={SIZE} style={{ transform: [{ rotate: "-90deg" }] }}>
        <Circle {...circle} stroke="#ECEAF6" />
        <Circle
          {...circle}
          stroke={color}
          strokeLinecap="round"
          strokeDasharray={[circumference * clamped, circumference]}
        />
      </Svg>
      <View className="absolute inset-0 items-center justify-center">
        <Text className="text-xs font-extrabold text-neutral-900">{Math.round(fraction * 100)}%</Text>
      </View>
    </View>
  );
}

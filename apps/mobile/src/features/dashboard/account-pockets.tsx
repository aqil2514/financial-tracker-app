import { createElement } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Link, useRouter } from "expo-router";
import { Skeleton } from "@/components/skeleton";
import { resolveAccountIcon } from "@/lib/account-icons";
import { ACCOUNT_COLORS } from "@/lib/account-colors";
import { formatCurrency } from "@/lib/utils";
import { useAccounts } from "@/features/accounts/content/use-accounts";

// Warna bergilir untuk akun yang belum diberi warna, supaya deretan kantong
// tetap warna-warni (sama dengan desktop: lib/kantong-palette.ts).
const FALLBACK_COLORS = ["#7C5CFF", "#FF7A59", "#3FA9F5", "#22B88F", "#F0A417", "#F25C9B"];

const MAX_POCKETS = 5;

function pocketColor(color: string | null, index: number): string {
  if (color && ACCOUNT_COLORS[color]) return ACCOUNT_COLORS[color].hex;
  return FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

// Akun kas/bank aktif sebagai "kantong" berwarna yang bisa digeser.
export function AccountPockets() {
  const router = useRouter();
  const { accounts, isLoading } = useAccounts();
  const pockets = accounts
    .filter((account) => account.isActive && account.accountType === "cash")
    .sort((a, b) => b.balance - a.balance);
  const total = pockets.reduce((sum, account) => sum + account.balance, 0);

  return (
    <View className="gap-2">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-base font-extrabold text-neutral-900">Kantong uang</Text>
        <Link href="/accounts" asChild>
          <Pressable>
            <Text className="text-xs font-bold text-grape">
              Total {formatCurrency(total)} · Semua akun
            </Text>
          </Pressable>
        </Link>
      </View>
      {isLoading ? (
        <Skeleton className="h-32 w-full rounded-3xl" />
      ) : pockets.length === 0 ? (
        <Text className="text-sm text-neutral-500">Belum ada akun kas/bank.</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3">
          {pockets.slice(0, MAX_POCKETS).map((account, index) => (
            <Pressable
              key={account.id}
              onPress={() => router.push({ pathname: "/accounts/[id]/edit", params: { id: account.id } })}
              style={{ backgroundColor: pocketColor(account.color, index) }}
              className="h-32 w-40 justify-between overflow-hidden rounded-3xl p-4"
            >
              <View className="absolute inset-x-0 top-0 h-7 rounded-b-full bg-white/15" />
              <View className="size-8 items-center justify-center rounded-xl bg-white/25">
                {createElement(resolveAccountIcon(account.icon), { size: 16, color: "#FFFFFF" })}
              </View>
              <View>
                <Text className="text-xs font-semibold text-white/90" numberOfLines={1}>
                  {account.name}
                </Text>
                <Text className="text-base font-extrabold text-white" numberOfLines={1} adjustsFontSizeToFit>
                  {formatCurrency(account.balance)}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

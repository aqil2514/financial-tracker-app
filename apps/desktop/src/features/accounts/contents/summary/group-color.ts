import { CHART_COLORS } from "@/lib/kantong-palette";
import type { AccountGroupBalanceRow } from "./use-account-group-balances";

/** Warna grup mengikuti urutannya di useAccountGroupBalances, supaya warna di
 * batang komposisi dan di daftar akun selalu sama. */
export function groupColor(groups: AccountGroupBalanceRow[] | undefined, name: string) {
  const index = groups?.findIndex((group) => group.name === name) ?? -1;
  return index < 0 ? "var(--muted-foreground)" : CHART_COLORS[index % CHART_COLORS.length];
}

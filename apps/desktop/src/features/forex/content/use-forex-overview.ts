import { useAccounts } from "@/features/accounts";
import { useAllForexAccountSummaries } from "@/shared/forex/use-forex-queries";

/** Akun valas beserta jumlah dipegang dan kursnya. Modal tetap dari `accounts.balance`. */
export function useForexOverview() {
  const accounts = useAccounts();
  const summaries = useAllForexAccountSummaries();

  const summaryByAccountId = new Map((summaries.data ?? []).map((row) => [row.account_id, row]));
  const items = (accounts.data ?? [])
    .filter((account) => account.account_type === "forex")
    .map((account) => {
      const summary = summaryByAccountId.get(account.id);
      return {
        account,
        country: summary?.country ?? "",
        currency: summary?.currency ?? "",
        modal: account.balance,
        unit: summary?.remaining_unit ?? 0,
        rate: summary?.current_rate ?? 0,
      };
    });

  return {
    items,
    isLoading: accounts.isLoading || summaries.isLoading,
    error: accounts.error ?? summaries.error,
  };
}

export type ForexOverviewItem = ReturnType<typeof useForexOverview>["items"][number];

import { useAccounts } from "@/features/accounts";
import { useAllInvestmentAccounts } from "@/shared/investments/use-all-investment-accounts";
import { useInvestmentAccountLabels } from "@/shared/investments/use-investment-account-labels";

/** Akun investasi beserta nilai pasar, untung/rugi, dan labelnya. Modal
 * tetap dari `accounts.balance` (docs/concept/konsep-investasi.md). */
export function useInvestmentOverview() {
  const accounts = useAccounts();
  const marketValues = useAllInvestmentAccounts();
  const labels = useInvestmentAccountLabels();

  // Akun tanpa baris investment_accounts dianggap bernilai 0, bukan hilang.
  const marketValueByAccountId = new Map(
    (marketValues.data ?? []).map((row) => [row.account_id, row.current_market_value])
  );
  const investmentAccounts = (accounts.data ?? []).filter(
    (account) => account.account_type === "investment"
  );
  const items = investmentAccounts.map((account) => {
    const marketValue = marketValueByAccountId.get(account.id) ?? 0;
    return {
      account,
      marketValue,
      profit: marketValue - account.balance,
      labels: (labels.data ?? []).filter((row) => row.account_id === account.id).map((row) => row.name),
    };
  });

  return {
    items,
    investmentAccounts,
    marketValueByAccountId,
    accountLabels: labels.data ?? [],
    isLoading: accounts.isLoading || marketValues.isLoading,
    error: accounts.error ?? marketValues.error,
  };
}

export type InvestmentOverviewItem = ReturnType<typeof useInvestmentOverview>["items"][number];

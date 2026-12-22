"use client";

import { useInvestmentDetailPage } from "../page/investment-detail-page-context";
import { HistoryCard } from "./history-card";
import { OverviewCard } from "./overview-card";

export function InvestmentDetailContent() {
  const { account } = useInvestmentDetailPage();

  if (!account) return null;

  return (
    <div className="space-y-4">
      <OverviewCard accountId={account.id} balance={account.balance} />
      <HistoryCard accountId={account.id} />
    </div>
  );
}

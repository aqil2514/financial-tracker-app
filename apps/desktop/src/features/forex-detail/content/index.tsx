"use client";

import { useForexDetailPage } from "../page/forex-detail-page-context";
import { HistoryCard } from "./history-card";
import { OverviewCard } from "./overview-card";

export function ForexDetailContent() {
  const { account } = useForexDetailPage();

  if (!account) return null;

  return (
    <div className="space-y-4">
      <OverviewCard accountId={account.id} balance={account.balance} />
      <HistoryCard accountId={account.id} />
    </div>
  );
}

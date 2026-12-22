"use client";

import { QueryState } from "@/components/query-state";
import { groupByOwner } from "../summarize-third-party";
import { BalanceCard } from "./balance-card";
import { useThirdPartySummary } from "./use-third-party-summary";

export function OwnerBalances() {
  const { data: rows, isLoading, error } = useThirdPartySummary();

  if (isLoading || error) {
    return <QueryState isLoading={isLoading} error={error} />;
  }

  if (!rows || rows.length === 0) {
    return <p className="text-muted-foreground text-sm">Belum ada titipan yang berjalan.</p>;
  }

  return (
    <div className="space-y-3">
      {groupByOwner(rows).map((owner) => (
        <BalanceCard
          key={owner.contactId}
          leading={
            <span aria-hidden className="bg-accent flex size-10 shrink-0 items-center justify-center rounded-full font-extrabold">
              {owner.contactName.charAt(0).toUpperCase()}
            </span>
          }
          title={owner.contactName}
          total={owner.total}
          rows={owner.rows.map((row) => ({ key: row.account_id, label: row.account_name, amount: row.remaining }))}
        />
      ))}
    </div>
  );
}

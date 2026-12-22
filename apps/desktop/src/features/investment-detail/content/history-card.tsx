"use client";

import { useState } from "react";

import { SegmentedControl } from "@/components/segmented-control";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useInvestmentPurchases } from "@/shared/investments/use-investment-purchases";
import { useInvestmentSales } from "@/shared/investments/use-investment-sales";
import { PurchaseHistoryTable } from "./purchase-history-table";
import { SalesHistoryTable } from "./sales-history-table";

type Tab = "purchases" | "sales";

export function HistoryCard({ accountId }: { accountId: string }) {
  const [tab, setTab] = useState<Tab>("purchases");
  const { data: purchases } = useInvestmentPurchases(accountId);
  const { data: sales } = useInvestmentSales(accountId);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle className="text-lg font-extrabold">Riwayat</CardTitle>
        <SegmentedControl
          label="Jenis riwayat"
          options={[
            { value: "purchases", label: `Pembelian (${purchases?.length ?? 0})` },
            { value: "sales", label: `Penjualan (${sales?.length ?? 0})` },
          ]}
          value={tab}
          onChange={setTab}
        />
      </CardHeader>
      <CardContent>
        {tab === "purchases" ? (
          <PurchaseHistoryTable accountId={accountId} />
        ) : (
          <SalesHistoryTable accountId={accountId} />
        )}
      </CardContent>
    </Card>
  );
}

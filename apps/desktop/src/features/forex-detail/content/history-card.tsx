"use client";

import { useState } from "react";

import { SegmentedControl } from "@/components/segmented-control";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useForexPurchases, useForexSales } from "@/shared/forex/use-forex-queries";
import { PurchaseHistoryTable } from "./purchase-history-table";
import { SalesHistoryTable } from "./sales-history-table";

type Tab = "purchases" | "sales";

export function HistoryCard({ accountId }: { accountId: string }) {
  const [tab, setTab] = useState<Tab>("purchases");
  const { data: purchases } = useForexPurchases(accountId);
  const { data: sales } = useForexSales(accountId);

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
      <CardContent className="space-y-3">
        {tab === "purchases" ? (
          <PurchaseHistoryTable accountId={accountId} />
        ) : (
          <SalesHistoryTable accountId={accountId} />
        )}
        <p className="text-muted-foreground text-[13px]">Koreksi atau hapus lewat halaman Transaksi.</p>
      </CardContent>
    </Card>
  );
}

"use client";

import { Suspense } from "react";

import { BaseTabsUrl } from "@/components/pattern/base-tabs-url";
import { Card, CardContent } from "@/components/ui/card";
import { DebtListTable } from "@/features/debts";
import { Toolbar } from "./toolbar";
import { CardGrid } from "./card-grid";

const debtTabs = [
  {
    value: "contacts",
    label: "Per kontak",
    content: (
      <div className="space-y-4">
        <Toolbar />
        <CardGrid />
      </div>
    ),
  },
  {
    value: "receivables",
    label: "Piutang",
    content: (
      <Card>
        <CardContent>
          <DebtListTable type="receivable" />
        </CardContent>
      </Card>
    ),
  },
  {
    value: "payables",
    label: "Utang",
    content: (
      <Card>
        <CardContent>
          <DebtListTable type="payable" />
        </CardContent>
      </Card>
    ),
  },
];

export function DebtsSummaryContent() {
  // nuqs membaca search params, wajib di dalam Suspense untuk static export.
  return (
    <Suspense fallback={null}>
      <BaseTabsUrl items={debtTabs} />
    </Suspense>
  );
}

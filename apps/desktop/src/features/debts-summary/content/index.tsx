"use client";

import { Suspense } from "react";
import { parseAsStringEnum, useQueryState } from "nuqs";

import { SegmentedControl } from "@/components/segmented-control";
import { DebtListTable } from "@/features/debts";
import { ContactList } from "./contact-list";
import { DebtsHero } from "./hero";
import { Toolbar } from "./toolbar";

const TABS = [
  { value: "contacts", label: "Per kontak" },
  { value: "receivables", label: "Piutang" },
  { value: "payables", label: "Utang" },
] as const;

type TabValue = (typeof TABS)[number]["value"];

export function DebtsSummaryContent() {
  return (
    <>
      <DebtsHero />
      {/* nuqs membaca search params, wajib di dalam Suspense untuk static export. */}
      <Suspense fallback={null}>
        <DebtTabs />
      </Suspense>
    </>
  );
}

function DebtTabs() {
  const [tab, setTab] = useQueryState(
    "tab",
    parseAsStringEnum<TabValue>(TABS.map((item) => item.value)).withDefault("contacts")
  );

  return (
    <div className="space-y-4">
      <SegmentedControl label="Tampilan" options={[...TABS]} value={tab} onChange={setTab} />
      {tab === "contacts" && (
        <div className="space-y-3">
          <Toolbar />
          <ContactList />
        </div>
      )}
      {/* key: filter dan halaman tabel tidak terbawa saat pindah tab. */}
      {tab === "receivables" && <DebtListTable key="receivable" type="receivable" />}
      {tab === "payables" && <DebtListTable key="payable" type="payable" />}
    </div>
  );
}

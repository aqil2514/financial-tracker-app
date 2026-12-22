"use client";

import { parseAsStringEnum, useQueryState } from "nuqs";

import { SegmentedControl } from "@/components/segmented-control";
import { BalancesSection } from "./balances";
import { ThirdPartyHero } from "./hero";
import { ThirdPartyHistoryList } from "./history/history-list";

const TABS = [
  { value: "balances", label: "Saldo titipan" },
  { value: "history", label: "Riwayat" },
] as const;

type TabValue = (typeof TABS)[number]["value"];

export function ThirdPartyContent() {
  const [tab, setTab] = useQueryState(
    "tab",
    parseAsStringEnum<TabValue>(TABS.map((item) => item.value)).withDefault("balances")
  );

  return (
    <>
      <ThirdPartyHero />
      <div className="space-y-4">
        <SegmentedControl label="Tampilan" options={[...TABS]} value={tab} onChange={setTab} />
        {tab === "balances" ? <BalancesSection /> : <ThirdPartyHistoryList />}
      </div>
    </>
  );
}

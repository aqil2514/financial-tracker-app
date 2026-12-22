"use client";

import { useState } from "react";

import { SegmentedControl } from "@/components/segmented-control";
import { AccountBalances } from "./account-balances";
import { OwnerBalances } from "./owner-balances";

const VIEWS = [
  { value: "account", label: "Per akun" },
  { value: "owner", label: "Per pemilik" },
] as const;

export function BalancesSection() {
  const [view, setView] = useState<(typeof VIEWS)[number]["value"]>("account");

  return (
    <div className="space-y-3">
      <SegmentedControl label="Kelompokkan" options={[...VIEWS]} value={view} onChange={setView} />
      {view === "account" ? <AccountBalances /> : <OwnerBalances />}
    </div>
  );
}

"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { QueryState } from "@/components/query-state";
import { useThirdPartySummary } from "@/features/third-party/content/balances/use-third-party-summary";
import { formatCurrency } from "@/lib/format-currency";
import { useContactSummary } from "@/shared/debts/use-contact-summary";

/** Tiga angka yang tidak terlihat di kantong: piutang, utang, dan titipan. */
export function OweSummary() {
  const debts = useContactSummary();
  const thirdParty = useThirdPartySummary();

  const receivables = (debts.data ?? []).filter((row) => row.receivable_remaining > 0);
  const payables = (debts.data ?? []).filter((row) => row.payable_remaining > 0);
  const owners = new Set((thirdParty.data ?? []).map((row) => row.contact_id));

  const items = [
    {
      href: "/debts?tab=receivables",
      label: "Piutang belum dibayar",
      value: receivables.reduce((sum, row) => sum + row.receivable_remaining, 0),
      caption: `${receivables.length} orang`,
      className: "text-income",
    },
    {
      href: "/debts?tab=payables",
      label: "Utang belum Anda bayar",
      value: payables.reduce((sum, row) => sum + row.payable_remaining, 0),
      caption: `${payables.length} orang`,
      className: "text-expense",
    },
    {
      href: "/third-party",
      label: "Titipan yang Anda pegang",
      value: (thirdParty.data ?? []).reduce((sum, row) => sum + row.remaining, 0),
      caption: `${owners.size} pemilik`,
      className: "text-navy dark:text-foreground",
    },
  ];

  if (!debts.data || !thirdParty.data) {
    return <QueryState isLoading={debts.isLoading || thirdParty.isLoading} error={debts.error ?? thirdParty.error} />;
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="bg-card ring-border/70 hover:ring-grape/50 focus-visible:ring-ring/50 flex items-center justify-between gap-3 rounded-3xl p-5 ring-1 outline-none focus-visible:ring-3"
        >
          <span className="min-w-0">
            <span className="text-muted-foreground block text-sm">{item.label}</span>
            <span className={`block truncate text-2xl font-extrabold tabular-nums ${item.className}`}>
              {formatCurrency(item.value, "IDR")}
            </span>
            <span className="text-muted-foreground block text-xs">{item.caption}</span>
          </span>
          <ChevronRight className="text-muted-foreground size-5 shrink-0" />
        </Link>
      ))}
    </div>
  );
}

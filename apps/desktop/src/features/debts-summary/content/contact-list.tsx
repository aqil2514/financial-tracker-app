"use client";

import { QueryState } from "@/components/query-state";
import { Card, CardContent } from "@/components/ui/card";
import { useDebtsSummaryPage } from "../page";
import { ContactRow } from "./contact-row";
import { findOldestOngoing } from "./utils";

/** Satu baris per kontak, piutang dan utang berdampingan — kontak yang
 * punya keduanya tetap tampil sebagai satu identitas. */
export function ContactList() {
  const { summary, isLoading, filters, receivables, payables } = useDebtsSummaryPage();

  if (isLoading) {
    return <QueryState isLoading={isLoading} />;
  }

  if (!summary || summary.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        {filters.length > 0
          ? "Tidak ada kontak yang cocok dengan filter."
          : "Belum ada kontak yang punya piutang/utang tercatat."}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <Card>
        <CardContent className="divide-y">
          {summary.map((contact) => (
            <ContactRow
              key={contact.contact_id}
              contact={contact}
              oldestReceivable={findOldestOngoing(receivables, contact.contact_id)}
              oldestPayable={findOldestOngoing(payables, contact.contact_id)}
            />
          ))}
        </CardContent>
      </Card>
      <p className="text-muted-foreground text-[13px]">
        Tombol bayar di baris kontak mengisi utang atau piutang yang paling lama.
      </p>
    </div>
  );
}

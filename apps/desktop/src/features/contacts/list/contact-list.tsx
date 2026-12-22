"use client";

import { useState } from "react";

import { LetterAvatar, ListCard, ListRow, SearchInput } from "@/components/master-list";
import { QueryState } from "@/components/query-state";
import { RichTextViewer } from "@/components/rich-text";
import { SegmentedControl } from "@/components/segmented-control";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format-currency";
import { ContactDetailDialog } from "@/shared/debts/contact-detail/detail-dialog";
import { useContactSummary, type ContactDebtSummary } from "@/shared/debts/use-contact-summary";
import { useContacts } from "@/shared/contacts/use-contacts";
import type { Contact } from "@/lib/db";
import { ContactEditDialog } from "../form/contact-edit-dialog";
import { DeleteContactDialog } from "./delete-contact-dialog";

const DEBT_FILTERS = [
  { value: "all", label: "Semua" },
  { value: "receivable", label: "Ada piutang" },
  { value: "payable", label: "Ada utang" },
] as const;

type DebtFilter = (typeof DEBT_FILTERS)[number]["value"];

export function ContactList() {
  const { data: contacts, isLoading, error } = useContacts();
  const { data: summary } = useContactSummary();
  const [search, setSearch] = useState("");
  const [debtFilter, setDebtFilter] = useState<DebtFilter>("all");

  if (isLoading || error || !contacts) {
    return <QueryState isLoading={isLoading} error={error} />;
  }

  const byContact = new Map((summary ?? []).map((row) => [row.contact_id, row]));
  const query = search.trim().toLowerCase();
  const filtered = contacts.filter((contact) => {
    if (!contact.name.toLowerCase().includes(query)) return false;
    if (debtFilter === "all") return true;
    return (byContact.get(contact.id)?.[`${debtFilter}_remaining`] ?? 0) > 0;
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Cari nama..." value={search} onChange={setSearch} />
        <SegmentedControl label="Saring" options={[...DEBT_FILTERS]} value={debtFilter} onChange={setDebtFilter} />
      </div>
      <ListCard
        empty={
          filtered.length === 0 &&
          (contacts.length === 0 ? "Belum ada nama. Tambahkan lewat tombol di atas." : "Tidak ada nama yang cocok.")
        }
      >
        {filtered.map((contact) => (
          <ContactRow key={contact.id} contact={contact} debt={byContact.get(contact.id)} />
        ))}
      </ListCard>
    </div>
  );
}

function ContactRow({ contact, debt }: { contact: Contact; debt: ContactDebtSummary | undefined }) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const note = contact.note ? JSON.parse(contact.note) : null;
  const receivable = debt?.receivable_remaining ?? 0;
  const payable = debt?.payable_remaining ?? 0;

  return (
    <ListRow
      leading={<LetterAvatar name={contact.name} />}
      title={contact.name}
      subtitle={note ? <RichTextViewer value={note} className="text-muted-foreground text-[13px]" /> : "Belum ada catatan"}
    >
      <div className="text-right whitespace-nowrap">
        {receivable > 0 && <Owed amount={receivable} caption="Piutang belum dibayar" className="text-income" />}
        {payable > 0 && <Owed amount={payable} caption="Utang Anda" className="text-expense" />}
        {receivable <= 0 && payable <= 0 && <p className="text-muted-foreground text-xs">Tidak ada tagihan</p>}
      </div>
      <Button variant="outline" size="sm" onClick={() => setHistoryOpen(true)}>
        Riwayat
      </Button>
      <div className="flex gap-1">
        <ContactEditDialog contact={contact} />
        <DeleteContactDialog contact={contact} receivable={receivable} payable={payable} />
      </div>
      <ContactDetailDialog
        contactId={contact.id}
        contactName={contact.name}
        open={historyOpen}
        onOpenChange={setHistoryOpen}
      />
    </ListRow>
  );
}

function Owed({ amount, caption, className }: { amount: number; caption: string; className: string }) {
  return (
    <div>
      <p className={`font-bold ${className}`}>{formatCurrency(amount, "IDR")}</p>
      <p className="text-muted-foreground text-xs">{caption}</p>
    </div>
  );
}

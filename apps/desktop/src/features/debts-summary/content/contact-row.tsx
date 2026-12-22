"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format-currency";
import { cn } from "@/lib/utils";
import type { ContactDebtSummary } from "@/shared/debts/use-contact-summary";
import type { DebtListRow } from "@/shared/debts/use-debts-list";
import { PayDebtDialog } from "@/shared/debts/pay-debt-form/pay-debt-dialog";
import { ContactDetailDialog } from "@/shared/debts/contact-detail/detail-dialog";

export function ContactRow({
  contact,
  oldestReceivable,
  oldestPayable,
}: {
  contact: ContactDebtSummary;
  oldestReceivable: DebtListRow | undefined;
  oldestPayable: DebtListRow | undefined;
}) {
  const [payingDebt, setPayingDebt] = useState<DebtListRow | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-5 py-4 first:pt-0 last:pb-0">
      <button
        type="button"
        onClick={() => setDetailOpen(true)}
        className="focus-visible:ring-ring/50 flex w-48 min-w-0 items-center gap-3 rounded-xl text-left outline-none focus-visible:ring-3"
      >
        <span aria-hidden className="bg-accent flex size-10 shrink-0 items-center justify-center rounded-full font-extrabold">
          {contact.contact_name.charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-bold">{contact.contact_name}</span>
          <span className="text-muted-foreground text-xs underline">Lihat riwayat</span>
        </span>
      </button>

      <DebtSide
        label="Piutang"
        active={contact.receivable_active}
        paid={contact.receivable_paid}
        remaining={contact.receivable_remaining}
        textClassName="text-income"
        barClassName="bg-income"
        payLabel="Catat pelunasan"
        onPay={oldestReceivable ? () => setPayingDebt(oldestReceivable) : undefined}
      />
      <DebtSide
        label="Utang"
        active={contact.payable_active}
        paid={contact.payable_paid}
        remaining={contact.payable_remaining}
        textClassName="text-expense"
        barClassName="bg-expense"
        payLabel="Bayar"
        onPay={oldestPayable ? () => setPayingDebt(oldestPayable) : undefined}
      />

      {payingDebt && (
        <PayDebtDialog
          debt={payingDebt}
          open
          onOpenChange={(next) => {
            if (!next) setPayingDebt(null);
          }}
        />
      )}
      <ContactDetailDialog
        contactId={contact.contact_id}
        contactName={contact.contact_name}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </div>
  );
}

function DebtSide({
  label,
  active,
  paid,
  remaining,
  textClassName,
  barClassName,
  payLabel,
  onPay,
}: {
  label: string;
  active: number;
  paid: number;
  remaining: number;
  textClassName: string;
  barClassName: string;
  payLabel: string;
  onPay: (() => void) | undefined;
}) {
  if (active <= 0) {
    return (
      <p className="text-muted-foreground flex-[1_1_320px] text-[13px]">
        Tidak ada {label.toLowerCase()} berjalan
      </p>
    );
  }

  return (
    <div className="flex flex-[1_1_320px] items-center gap-3">
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-2 text-[13px]">
          <span className="text-muted-foreground">{label}</span>
          <span className={cn("text-[17px] font-extrabold", textClassName)}>
            {formatCurrency(remaining, "IDR")}
          </span>
        </div>
        <div className="bg-muted my-1.5 h-2 overflow-hidden rounded-full">
          <div className={cn("h-full", barClassName)} style={{ width: `${Math.min(100, (paid / active) * 100)}%` }} />
        </div>
        <p className="text-muted-foreground text-xs">
          Terbayar {formatCurrency(paid, "IDR")} dari {formatCurrency(active, "IDR")}
        </p>
      </div>
      {onPay && (
        <Button variant="outline" onClick={onPay}>
          {payLabel}
        </Button>
      )}
    </div>
  );
}

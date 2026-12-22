"use client";

import { QueryState } from "@/components/query-state";
import { formatCurrency } from "@/lib/format-currency";
import { Figures } from "@/shared/investments/form-parts";
import { useContactDebts, type ContactDebtRow } from "@/shared/debts/use-contact-debts";
import { DebtRow } from "./debt-row";

/** Total sepanjang waktu (SEMUA status, termasuk lunas/dihapuskan) —
 * beda dari agregat "aktif" di card ringkasan (ContactDebtSummary, cuma
 * hitung status ongoing) — dihitung di client dari hasil useContactDebts
 * yang sudah di-fetch buat daftar individual, bukan query SQL terpisah. */
function summarize(debts: ContactDebtRow[], type: "receivable" | "payable") {
  const filtered = debts.filter((debt) => debt.type === type);
  return {
    total: filtered.reduce((sum, debt) => sum + debt.amount, 0),
    remaining: filtered.reduce((sum, debt) => sum + debt.remaining, 0),
    count: filtered.length,
  };
}

function summaryFigure(label: string, summary: ReturnType<typeof summarize>, className: string) {
  return {
    label,
    value: formatCurrency(summary.total, "IDR"),
    hint: `Sisa ${formatCurrency(summary.remaining, "IDR")} · ${summary.count} catatan`,
    className,
  };
}

export function ContactDetailContent({ contactId }: { contactId: string }) {
  const { data: debts, isLoading } = useContactDebts(contactId);

  if (isLoading || !debts) {
    return <QueryState isLoading={isLoading} />;
  }

  const receivableSummary = summarize(debts, "receivable");
  const payableSummary = summarize(debts, "payable");

  return (
    <div className="space-y-4">
      <Figures
        items={[
          summaryFigure("Total piutang (semua riwayat)", receivableSummary, "text-income"),
          summaryFigure("Total utang (semua riwayat)", payableSummary, "text-expense"),
        ]}
      />

      {debts.length === 0 ? (
        <p className="text-muted-foreground text-sm">Belum ada riwayat piutang/utang.</p>
      ) : (
        <div className="space-y-2">
          {debts.map((debt) => (
            <DebtRow key={debt.id} debt={debt} />
          ))}
        </div>
      )}
    </div>
  );
}

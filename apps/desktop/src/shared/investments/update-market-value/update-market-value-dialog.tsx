"use client";

import { Button } from "@/components/ui/button";
import { EntityFormDialog } from "@/components/forms/entity-form-dialog";
import { formatCurrency } from "@/lib/format-currency";
import { AmountHero, Figures, FormBody, FormFooter, profitFigure, useAccountName } from "../form-parts";
import { useUpdateMarketValue } from "./use-update-market-value";

/** Dialog satu isian untuk memperbarui `current_market_value` dari kartu
 * nilai pasar — lihat use-update-market-value.ts untuk alasan kenapa ini
 * terpisah dari dialog "Ubah akun" penuh. */
export function UpdateMarketValueDialog({
  accountId,
  currentValue,
  balance,
  updatedAgo,
}: {
  accountId: string;
  currentValue: number;
  /** Modal akun, untuk pratinjau untung/rugi. */
  balance: number;
  updatedAgo: string;
}) {
  const { open, setOpen, form, onSubmit, isPending } = useUpdateMarketValue(accountId, currentValue, () =>
    setOpen(false)
  );
  const accountName = useAccountName(accountId);
  const value = Number(form.watch("current_market_value")) || 0;

  return (
    <EntityFormDialog
      trigger={<Button variant="outline">Perbarui nilai pasar</Button>}
      title="Perbarui nilai pasar"
      open={open}
      onOpenChange={setOpen}
      contentClassName="sm:!max-w-md"
    >
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <FormBody subtitle={`${accountName ?? ""} · diperbarui ${updatedAgo}`}>
          <AmountHero form={form} name="current_market_value" label="Nilai pasar seluruh unit" />
          <Figures
            items={[
              { label: "Modal", value: formatCurrency(balance, "IDR") },
              profitFigure("Untung/rugi jadinya", value - balance),
            ]}
          />
        </FormBody>
        <FormFooter isPending={isPending} />
      </form>
    </EntityFormDialog>
  );
}

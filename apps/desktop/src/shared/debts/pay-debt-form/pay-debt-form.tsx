"use client";

import { Controller, useWatch, type UseFormReturn } from "react-hook-form";

import { SegmentedControl } from "@/components/segmented-control";
import { Button } from "@/components/ui/button";
import { FormFieldCombobox, FormFieldText } from "@/components/forms/form-fields";
import { FormFieldDateShortcuts } from "@/components/forms/form-fields/form-field-date-shortcuts";
import { useAccounts } from "@/features/accounts";
import { formatCurrency } from "@/lib/format-currency";
import { formatDate } from "@/lib/format-date";
import type { DebtListRow } from "@/shared/debts/use-debts-list";
import { AmountHero, FormBody, FormFooter } from "@/shared/investments/form-parts";
import type { PayDebtFormOutput, PayDebtFormValues } from "./schema";

type PayDebtFormProps = {
  debt: DebtListRow;
  form: UseFormReturn<PayDebtFormValues, unknown, PayDebtFormOutput>;
  onSubmit: (values: PayDebtFormOutput) => void;
  isPending: boolean;
};

const settlementModeOptions: { value: "cash" | "non_cash"; label: string }[] = [
  { value: "cash", label: "Dengan uang" },
  { value: "non_cash", label: "Tanpa uang" },
];

export function PayDebtForm({ debt, form, onSubmit, isPending }: PayDebtFormProps) {
  const { data: accounts } = useAccounts();

  const settlementMode = useWatch({ control: form.control, name: "settlement_mode" });
  const amount = Number(useWatch({ control: form.control, name: "amount" })) || 0;
  const isCash = settlementMode === "cash";
  const isOver = amount > debt.remaining;

  const cashAccountOptions =
    accounts
      ?.filter((account) => account.account_type === "cash" && account.is_active)
      .map((account) => ({
        value: String(account.id),
        label: account.group_name ? `${account.name} — ${account.group_name}` : account.name,
      })) ?? [];

  const subtitle = `${debt.contact_name ?? "—"} · dipinjam ${formatDate(debt.date, "date-only")} · sisa ${formatCurrency(debt.remaining, "IDR")}`;

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormBody subtitle={subtitle}>
        <div className="space-y-1.5">
          <Controller
            control={form.control}
            name="settlement_mode"
            render={({ field }) => (
              <SegmentedControl
                fullWidth
                label="Cara menyelesaikan"
                options={settlementModeOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <p className="text-muted-foreground text-[13px]">
            {isCash
              ? "Uang benar-benar berpindah lewat akun kas."
              : "Tidak ada uang berpindah: dibayar barang atau jasa, atau dikompensasi."}
          </p>
        </div>
        <div className="space-y-2">
          <AmountHero
            form={form}
            name="amount"
            label={isCash ? "Nominal dibayar" : "Nominal diselesaikan"}
            hint={isOver ? undefined : `Sisa setelahnya ${formatCurrency(debt.remaining - amount, "IDR")}`}
          />
          <div className="flex justify-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => form.setValue("amount", debt.remaining, { shouldDirty: true, shouldValidate: true })}
            >
              Lunasi semua
            </Button>
          </div>
          {isOver && (
            <p role="alert" className="text-destructive text-center text-[13px] font-bold">
              Melebihi sisa. Catat kelebihannya sebagai transaksi terpisah.
            </p>
          )}
        </div>
        {isCash && (
          <FormFieldCombobox
            form={form}
            name="cash_account_id"
            label={debt.type === "receivable" ? "Masuk ke akun kas" : "Dibayar dari akun kas"}
            placeholder="Cari akun kas..."
            options={cashAccountOptions}
          />
        )}
        <FormFieldText
          form={form}
          name="note"
          label="Catatan"
          placeholder={isCash ? "Mis. Cicilan pertama" : "Jelaskan alasannya"}
        />
        <FormFieldDateShortcuts form={form} name="date" />
      </FormBody>
      <FormFooter isPending={isPending} disabled={isOver} />
    </form>
  );
}

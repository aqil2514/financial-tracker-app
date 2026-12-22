"use client";

import { useWatch, type UseFormReturn } from "react-hook-form";

import { FormFieldText } from "@/components/forms/form-fields";
import { FormFieldDateShortcuts } from "@/components/forms/form-fields/form-field-date-shortcuts";
import { formatCurrency } from "@/lib/format-currency";
import type { DebtListRow } from "@/shared/debts/use-debts-list";
import { AmountHero, FormBody, FormFooter } from "@/shared/investments/form-parts";
import type { CorrectDebtRemainingFormOutput, CorrectDebtRemainingFormValues } from "./schema";

type CorrectDebtRemainingFormProps = {
  debt: DebtListRow;
  form: UseFormReturn<CorrectDebtRemainingFormValues, unknown, CorrectDebtRemainingFormOutput>;
  onSubmit: (values: CorrectDebtRemainingFormOutput) => void;
  isPending: boolean;
};

export function CorrectDebtRemainingForm({ debt, form, onSubmit, isPending }: CorrectDebtRemainingFormProps) {
  const target = Number(useWatch({ control: form.control, name: "targetRemaining" })) || 0;
  const difference = target - debt.remaining;

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormBody
        subtitle={`${debt.contact_name ?? "—"} · sisa tercatat ${formatCurrency(debt.remaining, "IDR")}`}
      >
        <AmountHero
          form={form}
          name="targetRemaining"
          label="Sisa yang seharusnya"
          hint={
            difference === 0
              ? "Tidak berubah"
              : `${difference > 0 ? "Bertambah" : "Berkurang"} ${formatCurrency(Math.abs(difference), "IDR")}`
          }
        />
        <FormFieldText form={form} name="note" label="Catatan" placeholder="Mis. Salah catat nominal awal" />
        <FormFieldDateShortcuts form={form} name="date" />
      </FormBody>
      <FormFooter isPending={isPending} />
    </form>
  );
}

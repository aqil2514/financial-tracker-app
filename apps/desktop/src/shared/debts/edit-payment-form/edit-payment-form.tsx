"use client";

import type { UseFormReturn } from "react-hook-form";

import { FormFieldCurrency, FormFieldText } from "@/components/forms/form-fields";
import { FormFieldDateShortcuts } from "@/components/forms/form-fields/form-field-date-shortcuts";
import { formatDate } from "@/lib/format-date";
import type { DebtPaymentRow } from "@/shared/debts/use-debt-payments";
import { FormBody, FormFooter } from "@/shared/investments/form-parts";
import type { EditPaymentFormOutput, EditPaymentFormValues } from "./schema";

type EditPaymentFormProps = {
  payment: DebtPaymentRow;
  form: UseFormReturn<EditPaymentFormValues, unknown, EditPaymentFormOutput>;
  onSubmit: (values: EditPaymentFormOutput) => void;
  isPending: boolean;
};

export function EditPaymentForm({ payment, form, onSubmit, isPending }: EditPaymentFormProps) {
  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormBody subtitle={`Cicilan ${formatDate(payment.date, "date-only")}`}>
      <FormFieldCurrency form={form} name="amount" label="Nominal" useCalculator />
      <FormFieldText form={form} name="note" label="Catatan" placeholder="Opsional" />
      <FormFieldDateShortcuts form={form} name="date" />
      </FormBody>
      <FormFooter isPending={isPending} />
    </form>
  );
}

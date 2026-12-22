"use client";

import type { UseFormReturn } from "react-hook-form";

import { FormFieldCurrency, FormFieldText } from "@/components/forms/form-fields";
import { FormFieldDateShortcuts } from "@/components/forms/form-fields/form-field-date-shortcuts";
import { FormBody, FormFooter } from "@/shared/investments/form-parts";
import type { ThirdPartyFundRow } from "../use-third-party-funds";
import type { EditThirdPartyFundFormOutput, EditThirdPartyFundFormValues } from "./schema";

type EditThirdPartyFundFormProps = {
  fund: ThirdPartyFundRow;
  form: UseFormReturn<EditThirdPartyFundFormValues, unknown, EditThirdPartyFundFormOutput>;
  onSubmit: (values: EditThirdPartyFundFormOutput) => void;
  isPending: boolean;
};

export function EditThirdPartyFundForm({ fund, form, onSubmit, isPending }: EditThirdPartyFundFormProps) {
  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormBody
        subtitle={`${fund.direction === "in" ? "Titip" : "Ambil"} · ${fund.contact_name} · ${fund.account_name}`}
      >
        <FormFieldCurrency form={form} name="amount" label="Nominal" useCalculator />
        <FormFieldText form={form} name="note" label="Catatan" placeholder="Opsional" />
        <FormFieldDateShortcuts form={form} name="date" />
      </FormBody>
      <FormFooter isPending={isPending} />
    </form>
  );
}

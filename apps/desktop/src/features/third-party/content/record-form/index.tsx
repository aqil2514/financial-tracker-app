"use client";

import { Controller, useWatch, type UseFormReturn } from "react-hook-form";

import { SegmentedControl } from "@/components/segmented-control";
import { FormFieldCombobox, FormFieldText } from "@/components/forms/form-fields";
import { FormFieldDateShortcuts } from "@/components/forms/form-fields/form-field-date-shortcuts";
import { useAccounts } from "@/features/accounts";
import { formatCurrency } from "@/lib/format-currency";
import { ContactField } from "@/shared/contacts/contact-field";
import { AmountHero, FormBody, FormFooter } from "@/shared/investments/form-parts";
import { useThirdPartySummary } from "../balances/use-third-party-summary";
import { remainingFor } from "../summarize-third-party";
import type { ThirdPartyFundFormOutput, ThirdPartyFundFormValues } from "./schemas";

type ThirdPartyFundFormProps = {
  form: UseFormReturn<ThirdPartyFundFormValues, unknown, ThirdPartyFundFormOutput>;
  onSubmit: (values: ThirdPartyFundFormOutput) => void;
  isPending: boolean;
};

const directionOptions: { value: "in" | "out"; label: string }[] = [
  { value: "in", label: "Ada yang nitip" },
  { value: "out", label: "Ada yang ambil" },
];

export function ThirdPartyFundForm({ form, onSubmit, isPending }: ThirdPartyFundFormProps) {
  const { data: accounts } = useAccounts();

  const thirdPartyAccountOptions =
    accounts
      ?.filter((account) => account.account_type === "third_party" && account.is_active)
      .map((account) => ({
        value: String(account.id),
        label: account.group_name ? `${account.name} — ${account.group_name}` : account.name,
      })) ?? [];

  const { data: summary } = useThirdPartySummary();
  const direction = useWatch({ control: form.control, name: "direction" });
  const accountId = useWatch({ control: form.control, name: "account_id" });
  const contactName = useWatch({ control: form.control, name: "contact_name" });
  const amount = Number(useWatch({ control: form.control, name: "amount" })) || 0;

  const isOut = direction === "out";
  const hasPair = Boolean(accountId && contactName);
  const remaining = remainingFor(summary ?? [], accountId, contactName);
  const isOver = isOut && hasPair && summary != null && amount > remaining;
  const hint = !hasPair
    ? undefined
    : isOut
      ? `Sisa titipan ${contactName}: ${formatCurrency(remaining, "IDR")}, setelahnya ${formatCurrency(Math.max(remaining - amount, 0), "IDR")}`
      : `Titipan ${contactName} jadi ${formatCurrency(remaining + amount, "IDR")}`;

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormBody>
        <Controller
          control={form.control}
          name="direction"
          render={({ field }) => (
            <SegmentedControl
              fullWidth
              label="Jenis"
              options={directionOptions}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <AmountHero form={form} name="amount" label="Nominal" hint={hint} />
        <FormFieldCombobox
          form={form}
          name="account_id"
          label="Akun"
          placeholder="Cari akun..."
          options={thirdPartyAccountOptions}
        />
        <ContactField control={form.control} label="Nama kontak (wajib)" />
        {isOver && (
          <p role="alert" className="text-destructive text-[13px] font-bold">
            Melebihi sisa titipan {contactName} di akun ini.
          </p>
        )}
        <FormFieldText form={form} name="note" label="Catatan" placeholder="Mis. Titip tabungan" />
        <FormFieldDateShortcuts form={form} name="date" />
      </FormBody>
      <FormFooter isPending={isPending} disabled={isOver} />
    </form>
  );
}

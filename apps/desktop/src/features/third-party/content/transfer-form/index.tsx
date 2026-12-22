"use client";

import { useEffect } from "react";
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
import type { ThirdPartyTransferFormOutput, ThirdPartyTransferFormValues } from "./schemas";

type ThirdPartyTransferFormProps = {
  form: UseFormReturn<ThirdPartyTransferFormValues, unknown, ThirdPartyTransferFormOutput>;
  onSubmit: (values: ThirdPartyTransferFormOutput) => void;
  isPending: boolean;
};

const kindOptions: { value: ThirdPartyTransferFormValues["kind"]; label: string }[] = [
  { value: "move_location", label: "Pindah tempat" },
  { value: "move_ownership", label: "Pindah pemilik" },
  { value: "both", label: "Keduanya" },
];

const KIND_HINT: Record<ThirdPartyTransferFormValues["kind"], string> = {
  move_location: "Pemiliknya tetap, uangnya pindah akun.",
  move_ownership: "Uangnya tetap di akun yang sama, pemiliknya ganti.",
  both: "Akun dan pemilik sama-sama ganti.",
};

/** Sinkronisasi field yang DISEMBUNYIKAN agar selalu ikut field yang
 * ditampilkan (lihat docs/todos/plan/account-type-third-party.md, "Form
 * transfer `third_party → third_party`" — keputusan: field tersembunyi
 * auto-sync, bukan dibiarkan kosong lalu di-resolve saat submit). Untuk
 * `move_location`, kontak tujuan HARUS = kontak asal (cuma 1 field kontak
 * yang terlihat). Untuk `move_ownership`, akun tujuan HARUS = akun asal
 * (cuma 1 field akun yang terlihat). `both` menampilkan keduanya penuh,
 * tidak perlu sinkronisasi. */
function useFieldSync(form: ThirdPartyTransferFormProps["form"]) {
  const kind = form.watch("kind");
  const sourceAccountId = form.watch("source_account_id");
  const sourceContactName = form.watch("source_contact_name");

  useEffect(() => {
    if (kind === "move_location") {
      form.setValue("destination_contact_name", sourceContactName, { shouldValidate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, sourceContactName]);

  useEffect(() => {
    if (kind === "move_ownership") {
      form.setValue("destination_account_id", sourceAccountId, { shouldValidate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, sourceAccountId]);
}

export function ThirdPartyTransferForm({ form, onSubmit, isPending }: ThirdPartyTransferFormProps) {
  const { data: accounts } = useAccounts();
  useFieldSync(form);

  const kind = form.watch("kind");
  const showDestinationAccount = kind !== "move_ownership";
  const showDestinationContact = kind !== "move_location";

  const thirdPartyAccountOptions =
    accounts
      ?.filter((account) => account.account_type === "third_party" && account.is_active)
      .map((account) => ({
        value: String(account.id),
        label: account.group_name ? `${account.name} — ${account.group_name}` : account.name,
      })) ?? [];

  const { data: summary } = useThirdPartySummary();
  const sourceAccountId = useWatch({ control: form.control, name: "source_account_id" });
  const sourceContactName = useWatch({ control: form.control, name: "source_contact_name" });
  const amount = Number(useWatch({ control: form.control, name: "amount" })) || 0;

  const hasSource = Boolean(sourceAccountId && sourceContactName);
  const remaining = remainingFor(summary ?? [], sourceAccountId, sourceContactName);
  const isOver = hasSource && summary != null && amount > remaining;

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormBody>
        <div className="space-y-1.5">
          <Controller
            control={form.control}
            name="kind"
            render={({ field }) => (
              <SegmentedControl
                fullWidth
                label="Jenis perpindahan"
                options={kindOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <p className="text-muted-foreground text-[13px]">{KIND_HINT[kind]}</p>
        </div>
        <fieldset className="bg-muted/50 space-y-3 rounded-2xl p-4">
          <legend className="sr-only">Dari</legend>
          <p aria-hidden className="text-sm font-extrabold">Dari</p>
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <FormFieldCombobox
              form={form}
              name="source_account_id"
              label="Akun"
              placeholder="Cari akun..."
              options={thirdPartyAccountOptions}
            />
            <ContactField control={form.control} name="source_contact_name" label="Kontak (wajib)" />
          </div>
        </fieldset>
        <fieldset className="bg-accent space-y-3 rounded-2xl p-4">
          <legend className="sr-only">Ke</legend>
          <p aria-hidden className="text-sm font-extrabold">Ke</p>
          {showDestinationAccount && (
            <FormFieldCombobox
              form={form}
              name="destination_account_id"
              label="Akun tujuan"
              placeholder="Cari akun..."
              options={thirdPartyAccountOptions}
            />
          )}
          {showDestinationContact && (
            <ContactField control={form.control} name="destination_contact_name" label="Kontak tujuan (wajib)" />
          )}
        </fieldset>
        <AmountHero
          form={form}
          name="amount"
          label="Nominal"
          hint={hasSource ? `Sisa titipan ${sourceContactName} di akun asal: ${formatCurrency(remaining, "IDR")}` : undefined}
        />
        {isOver && (
          <p role="alert" className="text-destructive text-center text-[13px] font-bold">
            Melebihi sisa titipan {sourceContactName} di akun asal.
          </p>
        )}
        <FormFieldText form={form} name="note" label="Catatan" placeholder="Mis. Pindah dari bank ke tunai" />
        <FormFieldDateShortcuts form={form} name="date" />
      </FormBody>
      <FormFooter isPending={isPending} disabled={isOver} />
    </form>
  );
}

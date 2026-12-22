"use client";

import type { FieldPath, FieldValues, UseFormReturn } from "react-hook-form";

import { FormFieldCombobox } from "@/components/forms/form-fields";
import { useAccounts } from "@/features/accounts";

/** Pilihan akun kas aktif untuk beli dan jual valas. */
export function CashAccountField<TFieldValues extends FieldValues>({
  form,
  name,
  label,
}: {
  form: UseFormReturn<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
}) {
  const { data: accounts } = useAccounts();

  const options = (accounts ?? [])
    .filter((account) => account.account_type === "cash" && account.is_active)
    .map((account) => ({
      value: String(account.id),
      label: account.group_name ? `${account.name} — ${account.group_name}` : account.name,
    }));

  return <FormFieldCombobox form={form} name={name} label={label} placeholder="Cari akun kas..." options={options} />;
}

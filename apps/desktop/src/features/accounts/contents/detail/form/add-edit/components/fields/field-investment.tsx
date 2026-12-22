import { useFormContext, useWatch } from "react-hook-form";

import { FormFieldText, FormFieldCurrency } from "@/components/forms/form-fields";
import { LabelField } from "@/shared/labels/label-field";
import type { AccountFormOutput, AccountFormValues } from "../../schema";
import { FieldGroup } from "./field-group";

export function FieldInvestment() {
  const form = useFormContext<AccountFormValues, unknown, AccountFormOutput>();
  const accountType = useWatch({ control: form.control, name: "account_type" });

  if (accountType !== "investment") return null;

  return (
    <>
      <LabelField control={form.control} scope="account" label="Jenis Instrumen" />
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <FormFieldText
          form={form}
          name="unit_label"
          label="Satuan Unit"
          placeholder="Mis. unit, lembar, gram"
        />
        <FieldGroup />
      </div>
      <div className="bg-muted/60 space-y-3 rounded-2xl p-3.5">
        <p className="text-sm font-extrabold">Sudah punya sebelum dicatat di sini?</p>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <FormFieldCurrency form={form} name="initial_balance" label="Saldo awal (modal)" />
          <FormFieldCurrency form={form} name="current_market_value" label="Nilai pasar terkini" />
        </div>
        <p className="text-muted-foreground text-[13px]">
          Kosongkan jika mulai dari nol. Pembelian berikutnya dicatat lewat Catat pembelian di halaman akun.
        </p>
      </div>
    </>
  );
}

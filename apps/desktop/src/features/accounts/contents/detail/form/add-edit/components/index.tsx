"use client";

import { useWatch, type DefaultValues } from "react-hook-form";

import { BaseForm } from "@/components/forms/base-form";
import {
  accountSchema,
  type AccountFormOutput,
  type AccountFormValues,
} from "../schema";
import { FieldIdentity } from "./fields/field-identity";
import { FieldColor } from "./fields/field-color";
import { FieldInitialBalance } from "./fields/field-initial-balance";
import { FieldGroup } from "./fields/field-group";
import { FieldAccountType } from "./fields/field-account-type";
import { FieldInvestment } from "./fields/field-investment";
import { FieldDebt } from "./fields/field-debt";
import { FieldForex } from "./fields/field-forex";
import { FieldDescription } from "./fields/field-description";
import { FieldIsActive } from "./fields/field-is-active";

type AccountFormProps = {
  defaultValues: DefaultValues<AccountFormValues>;
  onSubmit: (values: AccountFormOutput) => void;
  isPending: boolean;
  submitLabel?: string;
  /** true kalau akun ini sudah punya transaksi/piutang-utang terkait —
   * field "Tipe Akun" dikunci read-only, lihat README.md. */
  accountTypeLocked?: boolean;
  /** true kalau tipe akun sudah ditentukan pemanggil (mis. halaman
   * Investasi) — pilihan tipe tidak ditampilkan. */
  hideAccountType?: boolean;
};

/** Grup akun akun investasi sudah ditampilkan di FieldInvestment. */
function FieldGroupUnlessInvestment() {
  const accountType = useWatch({ name: "account_type" });
  return accountType === "investment" ? null : <FieldGroup />;
}

export function AccountForm({
  defaultValues,
  onSubmit,
  isPending,
  submitLabel,
  accountTypeLocked = false,
  hideAccountType = false,
}: AccountFormProps) {
  return (
    <BaseForm<AccountFormValues, AccountFormOutput>
      schema={accountSchema}
      defaultValues={defaultValues}
      onSubmit={onSubmit}
      isPending={isPending}
      submitLabel={submitLabel}
      cancelable
    >
      {() => (
        // Hanya isian yang digulir, supaya tombol Simpan selalu terlihat.
        <div className="max-h-[65vh] space-y-4 overflow-y-auto p-1">
          {!hideAccountType && <FieldAccountType locked={accountTypeLocked} />}
          <FieldIdentity />
          <FieldColor />
          <FieldInitialBalance />
          <FieldInvestment />
          <FieldDebt />
          <FieldForex />
          <FieldGroupUnlessInvestment />
          <div className="flex flex-wrap items-start justify-between gap-3">
            <FieldDescription />
            <FieldIsActive />
          </div>
        </div>
      )}
    </BaseForm>
  );
}

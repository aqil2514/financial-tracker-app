"use client";

import type { UseFormReturn } from "react-hook-form";

import { FormFieldCombobox, FormFieldText } from "@/components/forms/form-fields";
import { FormFieldDateShortcuts } from "@/components/forms/form-fields/form-field-date-shortcuts";
import { useAccounts } from "@/features/accounts";
import { AmountHero, FormBody, FormFooter, StatusToggle, useAccountName } from "@/shared/investments/form-parts";
import { PricePerUnitField } from "@/shared/investments/price-per-unit-field";
import { UnitAmountField } from "@/shared/investments/unit-amount-field";
import { useInvestmentAccount } from "@/shared/investments/use-investment-account";
import type { NewInvestmentPurchaseFormOutput, NewInvestmentPurchaseFormValues } from "./schema";

type NewInvestmentPurchaseFormProps = {
  form: UseFormReturn<NewInvestmentPurchaseFormValues, unknown, NewInvestmentPurchaseFormOutput>;
  onSubmit: (values: NewInvestmentPurchaseFormOutput) => void;
  isPending: boolean;
  /** true kalau akun investasi tujuan sudah terkunci dari konteks
   * pemanggil (lihat useCreateInvestmentPurchase) — combobox "Akun
   * Investasi" disembunyikan, user cuma perlu isi sisanya. */
  investmentAccountLocked?: boolean;
};

export function NewInvestmentPurchaseForm({
  form,
  onSubmit,
  isPending,
  investmentAccountLocked = false,
}: NewInvestmentPurchaseFormProps) {
  const { data: accounts } = useAccounts();
  const status = form.watch("status");
  const isSettled = status === "settled";
  const investmentAccountId = String(form.watch("investment_account_id") ?? "") || undefined;
  const accountName = useAccountName(investmentAccountId);
  const { data: investmentAccount } = useInvestmentAccount(investmentAccountId);
  const unitName = investmentAccount?.unit_label ?? "unit";

  const cashAccountOptions =
    accounts
      ?.filter((account) => account.account_type === "cash" && account.is_active)
      .map((account) => ({
        value: String(account.id),
        label: account.group_name ? `${account.name} — ${account.group_name}` : account.name,
      })) ?? [];

  const investmentAccountOptions =
    accounts
      ?.filter((account) => account.account_type === "investment" && account.is_active)
      .map((account) => ({
        value: String(account.id),
        label: account.group_name ? `${account.name} — ${account.group_name}` : account.name,
      })) ?? [];

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormBody subtitle={investmentAccountLocked ? accountName : undefined}>
        <AmountHero form={form} name="amount" label="Nominal" hint="Uang yang keluar dari akun kas saat ini." />
        <FormFieldCombobox
          form={form}
          name="cash_account_id"
          label="Akun Kas"
          placeholder="Cari akun kas..."
          options={cashAccountOptions}
        />
        {!investmentAccountLocked && (
          <FormFieldCombobox
            form={form}
            name="investment_account_id"
            label="Akun Investasi"
            placeholder="Cari akun investasi..."
            options={investmentAccountOptions}
          />
        )}
        <StatusToggle
          form={form}
          name="status"
          hint={
            isSettled
              ? `Nilainya sudah pasti: jumlah ${unitName} dan harga wajib diisi.`
              : `Order masih diproses. Jumlah ${unitName} dan harga boleh diisi belakangan dari riwayat pembelian.`
          }
        />
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <UnitAmountField form={form} name="unit" label={`Jumlah ${unitName}`} optional={!isSettled} />
          <PricePerUnitField
            form={form}
            name="price_per_unit"
            unitFieldName="unit"
            label={`Harga per ${unitName}`}
            optional={!isSettled}
          />
        </div>
        <FormFieldText form={form} name="note" label="Catatan" placeholder="Mis. Beli rutin" />
        <FormFieldDateShortcuts form={form} name="date" />
      </FormBody>
      <FormFooter isPending={isPending} />
    </form>
  );
}

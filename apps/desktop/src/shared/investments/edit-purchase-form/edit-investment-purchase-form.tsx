"use client";

import type { UseFormReturn } from "react-hook-form";

import { formatDate } from "@/lib/format-date";
import { FormBody, FormFooter, StatusToggle, useAccountName } from "../form-parts";
import { PricePerUnitField } from "../price-per-unit-field";
import { UnitAmountField } from "../unit-amount-field";
import { useInvestmentAccount } from "../use-investment-account";
import type { InvestmentPurchaseRow } from "../use-investment-purchases";
import type { EditInvestmentPurchaseFormOutput, EditInvestmentPurchaseFormValues } from "./schema";

type EditInvestmentPurchaseFormProps = {
  purchase: InvestmentPurchaseRow;
  form: UseFormReturn<EditInvestmentPurchaseFormValues, unknown, EditInvestmentPurchaseFormOutput>;
  onSubmit: (values: EditInvestmentPurchaseFormOutput) => void;
  isPending: boolean;
};

/** Isi/koreksi unit & harga per unit satu baris `investment_purchases`
 * begitu settlement dikonfirmasi, lalu tandai `settled` -- lihat
 * use-update-investment-purchase.ts. */
export function EditInvestmentPurchaseForm({
  purchase,
  form,
  onSubmit,
  isPending,
}: EditInvestmentPurchaseFormProps) {
  const accountName = useAccountName(purchase.account_id);
  const { data: investmentAccount } = useInvestmentAccount(purchase.account_id);
  const unitName = investmentAccount?.unit_label ?? "unit";

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormBody subtitle={`${accountName ?? ""} · ${formatDate(purchase.date, "date-time")}`}>
        <StatusToggle form={form} name="status" />
        <UnitAmountField form={form} name="unit" label={`Jumlah ${unitName}`} />
        <PricePerUnitField form={form} name="price_per_unit" unitFieldName="unit" label={`Harga per ${unitName}`} />
        <p className="text-muted-foreground text-[13px]">
          Nominal, tanggal, dan akun kas diubah lewat halaman Transaksi.
        </p>
      </FormBody>
      <FormFooter isPending={isPending} />
    </form>
  );
}

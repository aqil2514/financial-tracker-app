"use client";

import type { UseFormReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FormFieldCombobox, FormFieldText } from "@/components/forms/form-fields";
import { FormFieldDateShortcuts } from "@/components/forms/form-fields/form-field-date-shortcuts";
import { useAccounts } from "@/features/accounts";
import { formatCurrency } from "@/lib/format-currency";
import { Figures, FormBody, FormFooter, useAccountName } from "@/shared/investments/form-parts";
import { UnitAmountField } from "@/shared/investments/unit-amount-field";
import { useInvestmentAccount } from "@/shared/investments/use-investment-account";
import { useInvestmentHoldingSummary } from "@/shared/investments/use-investment-holding-summary";
import type { WriteOffInvestmentFormOutput, WriteOffInvestmentFormValues } from "./schema";

type WriteOffInvestmentFormProps = {
  form: UseFormReturn<WriteOffInvestmentFormValues, unknown, WriteOffInvestmentFormOutput>;
  onSubmit: (values: WriteOffInvestmentFormOutput) => void;
  isPending: boolean;
  /** true kalau akun investasi sumber sudah terkunci dari konteks
   * pemanggil — pola PERSIS sell-investment-form.tsx. */
  investmentAccountLocked?: boolean;
};

export function WriteOffInvestmentForm({
  form,
  onSubmit,
  isPending,
  investmentAccountLocked = false,
}: WriteOffInvestmentFormProps) {
  const { data: accounts } = useAccounts();
  const investmentAccountId = form.watch("investment_account_id");
  const unit = form.watch("unit");
  const accountId = investmentAccountId ? String(investmentAccountId) : undefined;
  const accountName = useAccountName(accountId);
  const { data: investmentAccount } = useInvestmentAccount(accountId);
  const unitName = investmentAccount?.unit_label ?? "unit";

  const { data: holding } = useInvestmentHoldingSummary(
    investmentAccountId ? String(investmentAccountId) : undefined
  );

  // "Write-off Semua Unit" -- pola PERSIS "Jual Semua Unit" di
  // sell-investment-form.tsx: derived dari field unit itu sendiri (BUKAN
  // state terpisah yang bisa desync), dicek SAMA PERSIS (===) karena
  // holding.remainingUnit di-setValue LANGSUNG sebagai number JS presisi
  // penuh (bukan lewat CurrencyInput yang decimalsLimit={4}).
  const isWritingOffAll =
    holding != null && holding.remainingUnit > 0 && Number(unit) === holding.remainingUnit;

  const investmentAccountOptions =
    accounts
      ?.filter((account) => account.account_type === "investment" && account.is_active)
      .map((account) => ({
        value: String(account.id),
        label: account.group_name ? `${account.name} — ${account.group_name}` : account.name,
      })) ?? [];

  // Nominal yang mengurangi balance akun investment = averageCost × unit
  // -- dihitung di sini MURNI untuk preview, sumber kebenaran sebenarnya
  // tetap getAverageCostPerUnit yang dipanggil ULANG saat submit (lihat
  // apply-write-off-investment-transaction.ts), bukan nilai yang di-lock
  // dari preview ini (bisa basi kalau holding berubah antara render dan
  // submit).
  const previewAmount = holding && unit ? holding.averageCostPerUnit * Number(unit) : 0;

  const remaining = holding?.remainingUnit ?? 0;

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormBody subtitle={investmentAccountLocked ? accountName : undefined}>
        <p className="bg-destructive/10 text-destructive rounded-2xl px-4 py-3 text-[13px]">
          Untuk {unitName} yang hilang atau dilepas tanpa ada uang masuk: dihibahkan, delisting, atau biaya
          admin yang dipotong dalam {unitName}. Kalau dijual, pakai tombol Jual.
        </p>
        {!investmentAccountLocked && (
          <FormFieldCombobox
            form={form}
            name="investment_account_id"
            label="Akun Investasi"
            placeholder="Cari akun investasi..."
            options={investmentAccountOptions}
          />
        )}
        {holding && (
          <div className="bg-muted flex flex-wrap gap-x-7 gap-y-1 rounded-2xl px-4 py-3 text-sm">
            <span>
              Sisa <b>{holding.remainingUnit.toLocaleString("id-ID", { maximumFractionDigits: 4 })} {unitName}</b>
            </span>
            <span>
              Rata-rata beli <b>{formatCurrency(holding.averageCostPerUnit, "IDR")}</b> / {unitName}
            </span>
          </div>
        )}
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <UnitAmountField
              form={form}
              name="unit"
              optional={false}
              label={`Jumlah ${unitName} yang hilang/dilepas`}
              disabled={isWritingOffAll}
            />
          </div>
          {remaining > 0 && (
            // Pakai angka asli dari query (bukan diketik ulang lewat input
            // berbatas 4 desimal) supaya sisa presisi tinggi tidak terpotong
            // lalu ditolak validasi oversell. Klik lagi untuk mengosongkan.
            <Button
              type="button"
              variant={isWritingOffAll ? "default" : "outline"}
              aria-pressed={isWritingOffAll}
              onClick={() =>
                form.setValue("unit", (isWritingOffAll ? null : remaining) as never, {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }
            >
              Semua
            </Button>
          )}
        </div>
        <Figures
          items={[
            { label: "Modal berkurang", value: formatCurrency(previewAmount, "IDR"), className: "text-expense" },
            {
              label: "Sisa setelahnya",
              value: `${Math.max(remaining - (Number(unit) || 0), 0).toLocaleString("id-ID", { maximumFractionDigits: 4 })} ${unitName}`,
            },
          ]}
        />
        <FormFieldText form={form} name="note" label="Catatan" placeholder="Mis. Dihibahkan ke teman" />
        <FormFieldDateShortcuts form={form} name="date" />
      </FormBody>
      <FormFooter isPending={isPending} submitLabel="Write-off" destructive />
    </form>
  );
}

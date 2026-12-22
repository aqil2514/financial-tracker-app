"use client";

import type { UseFormReturn } from "react-hook-form";

import { FormFieldCombobox } from "@/components/forms/form-fields";
import { useAccounts } from "@/features/accounts";
import { formatCurrency } from "@/lib/format-currency";
import { Figures, FormBody, FormFooter, profitFigure, useAccountName } from "@/shared/investments/form-parts";
import { useInvestmentAccount } from "@/shared/investments/use-investment-account";
import { useInvestmentHoldingSummary } from "@/shared/investments/use-investment-holding-summary";
import { formatDate } from "@/lib/format-date";
import type { InvestmentSaleRow } from "@/shared/investments/use-investment-sales";
import type { SettleSaleFormOutput, SettleSaleFormValues } from "./schema";

type SettleSaleFormProps = {
  sale: InvestmentSaleRow;
  form: UseFormReturn<SettleSaleFormValues, unknown, SettleSaleFormOutput>;
  onSubmit: (values: SettleSaleFormOutput) => void;
  isPending: boolean;
};

/** Pilih akun kas tujuan untuk men-settle satu baris penjualan pending —
 * unit & harga jual ditampilkan read-only (sudah terkunci sejak create,
 * TIDAK bisa diubah di sini), average cost & Realized P/L BARU dihitung
 * setelah submit (lihat use-settle-investment-sale.ts). */
export function SettleSaleForm({ sale, form, onSubmit, isPending }: SettleSaleFormProps) {
  const { data: accounts } = useAccounts();

  const cashAccountOptions =
    accounts
      ?.filter((account) => account.account_type === "cash" && account.is_active)
      .map((account) => ({
        value: String(account.id),
        label: account.group_name ? `${account.name} — ${account.group_name}` : account.name,
      })) ?? [];

  const accountName = useAccountName(sale.account_id);
  const { data: investmentAccount } = useInvestmentAccount(sale.account_id);
  const { data: holding } = useInvestmentHoldingSummary(sale.account_id);
  const unitName = investmentAccount?.unit_label ?? "unit";
  const amount = sale.unit * sale.price_per_unit;

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormBody subtitle={`${accountName ?? ""} · ${formatDate(sale.date, "date-time")}`}>
        <Figures
          items={[
            { label: `Jumlah ${unitName} dijual`, value: sale.unit.toLocaleString("id-ID", { maximumFractionDigits: 4 }) },
            { label: `Harga jual per ${unitName}`, value: formatCurrency(sale.price_per_unit, "IDR") },
          ]}
        />
        <FormFieldCombobox
          form={form}
          name="cash_account_id"
          label="Akun Kas Tujuan"
          placeholder="Cari akun kas..."
          options={cashAccountOptions}
        />
        <Figures
          items={[
            { label: "Masuk ke akun kas", value: formatCurrency(amount, "IDR") },
            profitFigure(
              "Perkiraan untung/rugi",
              holding ? amount - holding.averageCostPerUnit * sale.unit : null
            ),
          ]}
        />
        <p className="text-muted-foreground text-[13px]">
          Untung/rugi final dihitung saat Settle ditekan, lalu disimpan permanen.
        </p>
      </FormBody>
      <FormFooter isPending={isPending} submitLabel="Settle" />
    </form>
  );
}

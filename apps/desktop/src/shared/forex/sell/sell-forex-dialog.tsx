"use client";

import { Controller, useWatch, type UseFormReturn } from "react-hook-form";

import { EntityFormDialog } from "@/components/forms/entity-form-dialog";
import { FormFieldText } from "@/components/forms/form-fields";
import { FormFieldDateShortcuts } from "@/components/forms/form-fields/form-field-date-shortcuts";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format-currency";
import { Figures, FormBody, FormFooter, profitFigure, useAccountName } from "@/shared/investments/form-parts";
import { BigAmountInput } from "../big-amount-input";
import { CashAccountField } from "../cash-account-field";
import { formatForexUnit, formatRate } from "../forex-format";
import { RateField } from "../rate-field";
import { useForexAccount } from "../use-forex-account";
import { useForexHoldingSummary } from "../use-forex-queries";
import { useSellForex } from "./use-sell-forex";
import type { SellForexFormOutput, SellForexFormValues } from "./schema";

const PORTIONS = [
  { label: "25%", portion: 0.25 },
  { label: "50%", portion: 0.5 },
  { label: "75%", portion: 0.75 },
  { label: "Semua", portion: 1 },
];

type Props = { forexAccountId: string; currency: string };

export function SellForexDialog({ forexAccountId, currency }: Props) {
  const { open, setOpen, form, onSubmit, isPending } = useSellForex(forexAccountId);

  return (
    <EntityFormDialog
      trigger={<Button variant="outline">Jual {currency}</Button>}
      title={`Jual ${currency}`}
      open={open}
      onOpenChange={setOpen}
      contentClassName="sm:!max-w-lg"
    >
      <SellForexForm
        form={form}
        onSubmit={onSubmit}
        isPending={isPending}
        forexAccountId={forexAccountId}
        currency={currency}
      />
    </EntityFormDialog>
  );
}

type FormProps = {
  form: UseFormReturn<SellForexFormValues, unknown, SellForexFormOutput>;
  onSubmit: (values: SellForexFormOutput) => void;
  isPending: boolean;
  forexAccountId: string;
  currency: string;
};

function SellForexForm({ form, onSubmit, isPending, forexAccountId, currency }: FormProps) {
  const accountName = useAccountName(forexAccountId);
  const { data: holding } = useForexHoldingSummary(forexAccountId);
  const { data: forexAccount } = useForexAccount(forexAccountId);

  const unit = Number(useWatch({ control: form.control, name: "unit" })) || 0;
  const rate = Number(useWatch({ control: form.control, name: "rate" })) || 0;
  const remainingUnit = holding?.remainingUnit ?? 0;
  const averageCost = holding?.averageCostPerUnit ?? 0;
  const overSell = unit > remainingUnit;
  const filled = unit > 0 && rate > 0 && !overSell;

  function sellPortion(portion: number) {
    // "Semua" memakai sisa persis; porsi lain dibulatkan ke bawah supaya tidak melewati sisa.
    const next = portion === 1 ? remainingUnit : Math.floor(remainingUnit * portion * 10_000) / 10_000;
    form.setValue("unit", next as never, { shouldValidate: true, shouldDirty: true });
  }

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormBody subtitle={accountName}>
        <Figures
          items={[
            { label: "Sisa", value: formatForexUnit(remainingUnit, currency) },
            { label: `Rata-rata beli/${currency}`, value: averageCost > 0 ? formatRate(averageCost) : "—" },
          ]}
        />
        <Controller
          control={form.control}
          name="unit"
          render={({ field, fieldState }) => (
            <BigAmountInput
              id="unit"
              label="Jumlah dijual"
              suffix={currency}
              decimalsLimit={4}
              value={Number(field.value) || null}
              onChange={field.onChange}
              onBlur={field.onBlur}
              hint={
                unit > 0 && !overSell
                  ? `Sisa setelahnya ${formatForexUnit(remainingUnit - unit, currency)}`
                  : undefined
              }
              error={fieldState.error?.message}
            />
          )}
        />
        <div className="grid grid-cols-4 gap-2">
          {PORTIONS.map((item) => (
            <Button
              key={item.label}
              type="button"
              variant="outline"
              disabled={remainingUnit <= 0}
              onClick={() => sellPortion(item.portion)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        {overSell && (
          <p role="alert" className="bg-destructive/10 text-destructive rounded-2xl px-4 py-3 text-sm font-bold">
            Jumlah melebihi sisa yang dimiliki.
          </p>
        )}
        <RateField
          form={form}
          name="rate"
          label={`Kurs jual (Rp per 1 ${currency})`}
          description={
            forexAccount && forexAccount.current_rate > 0
              ? `Kurs terkini tersimpan: ${formatRate(forexAccount.current_rate)}`
              : undefined
          }
        />
        <CashAccountField form={form} name="cash_account_id" label="Masuk ke akun kas" />
        <Figures
          items={[
            { label: "Rupiah diterima", value: filled ? formatCurrency(unit * rate, "IDR") : "—" },
            profitFigure("Untung/rugi kurs", filled ? (rate - averageCost) * unit : null),
          ]}
        />
        <FormFieldText form={form} name="note" label="Catatan" placeholder="Mis. Tukar USD ke rupiah" />
        <FormFieldDateShortcuts form={form} name="date" />
      </FormBody>
      <FormFooter isPending={isPending} disabled={overSell} />
    </form>
  );
}

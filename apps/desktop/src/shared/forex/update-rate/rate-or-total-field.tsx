"use client";

import { useState } from "react";
import { Controller, useWatch, type FieldPath, type FieldValues, type UseFormReturn } from "react-hook-form";

import { SegmentedControl } from "@/components/segmented-control";
import { formatCurrency } from "@/lib/format-currency";
import { Figures, profitFigure } from "@/shared/investments/form-parts";
import { BigAmountInput } from "../big-amount-input";
import { totalFromRate, rateFromTotal } from "../forex-rate-math";
import { formatForexUnit, formatRate } from "../forex-format";

type Props<TFieldValues extends FieldValues> = {
  form: UseFormReturn<TFieldValues>;
  // Field yang DISIMPAN: selalu kurs per unit, apa pun mode inputnya.
  name: FieldPath<TFieldValues>;
  remainingUnit: number;
  currency: string;
  /** Modal akun, untuk perkiraan untung/rugi. */
  modal: number | undefined;
};

// Toggle Kurs / Nilai total. Mode total: user menyalin "Nilai IDR" dari aplikasi bank, yang disimpan
// tetap kurs = nilai ÷ jumlah dipegang. Mode hanya state UI, tidak disimpan ke database.
export function RateOrTotalField<TFieldValues extends FieldValues>({
  form,
  name,
  remainingUnit,
  currency,
  modal,
}: Props<TFieldValues>) {
  const canUseTotal = remainingUnit > 0;
  const [chosenMode, setChosenMode] = useState<"rate" | "total">("total");
  const mode = canUseTotal ? chosenMode : "rate";
  const rate = Number(useWatch({ control: form.control, name })) || 0;

  return (
    <div className="space-y-4">
      {canUseTotal && (
        <SegmentedControl
          fullWidth
          label="Isi berdasarkan"
          options={[
            { value: "total", label: "Nilai total" },
            { value: "rate", label: "Kurs" },
          ]}
          value={mode}
          onChange={setChosenMode}
        />
      )}
      <Controller
        control={form.control}
        name={name}
        render={({ field, fieldState }) =>
          mode === "total" ? (
            <BigAmountInput
              key="total"
              id={`${name}-total`}
              label="Nilai terkini versi bank"
              prefix="Rp "
              value={rate > 0 ? totalFromRate(rate, remainingUnit) : null}
              onChange={(total) => field.onChange(total != null ? rateFromTotal(total, remainingUnit) : null)}
              onBlur={field.onBlur}
              hint={`Salin "Nilai IDR" dari aplikasi bank untuk ${formatForexUnit(remainingUnit, currency)}.`}
              error={fieldState.error?.message}
            />
          ) : (
            <BigAmountInput
              key="rate"
              id={name}
              label={`Kurs terkini per 1 ${currency}`}
              prefix="Rp "
              value={rate || null}
              onChange={field.onChange}
              onBlur={field.onBlur}
              hint={
                canUseTotal
                  ? "Isi dengan kurs beli bank, yaitu kurs saat menukar kembali ke rupiah."
                  : "Belum ada unit dipegang, jadi nilai total belum bisa dipakai. Isi kurs langsung."
              }
              error={fieldState.error?.message}
            />
          )
        }
      />
      <Figures
        items={[
          mode === "total"
            ? { label: "Setara kurs", value: rate > 0 ? formatRate(rate) : "—" }
            : {
                label: `Nilai ${formatForexUnit(remainingUnit, currency)}`,
                value: rate > 0 ? formatCurrency(rate * remainingUnit, "IDR") : "—",
              },
          profitFigure(
            "Untung/rugi jadinya",
            rate > 0 && modal != null ? rate * remainingUnit - modal : null
          ),
        ]}
      />
    </div>
  );
}

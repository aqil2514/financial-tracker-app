"use client";

import { useState, type ReactNode } from "react";
import CurrencyInput from "react-currency-input-field";
import { Controller, type FieldPath, type FieldValues, type UseFormReturn } from "react-hook-form";
import { CalculatorIcon } from "lucide-react";

import { NumpadCalculator } from "@/components/forms/form-fields/numpad-calculator";
import { SegmentedControl } from "@/components/segmented-control";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAccounts } from "@/features/accounts";
import { formatCurrency } from "@/lib/format-currency";
import { cn } from "@/lib/utils";
import { PURCHASE_STATUS_LABEL } from "./purchase-status-labels";

/* Bagian tampilan yang dipakai bersama semua dialog investasi. */

export function useAccountName(accountId: string | undefined) {
  const { data: accounts } = useAccounts();
  return accounts?.find((account) => account.id === accountId)?.name;
}

/** Isi form yang digulir, supaya tombol di footer selalu terlihat. */
export function FormBody({ subtitle, children }: { subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="max-h-[65vh] space-y-4 overflow-y-auto p-1">
      {subtitle && <p className="text-muted-foreground -mt-2 text-sm">{subtitle}</p>}
      {children}
    </div>
  );
}

export function FormFooter({
  isPending,
  submitLabel = "Simpan",
  destructive = false,
  disabled = false,
}: {
  isPending: boolean;
  disabled?: boolean;
  submitLabel?: string;
  destructive?: boolean;
}) {
  return (
    <DialogFooter>
      <DialogClose render={<Button type="button" variant="ghost" />}>Batal</DialogClose>
      <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={isPending || disabled}>
        {isPending ? "Menyimpan..." : submitLabel}
      </Button>
    </DialogFooter>
  );
}

export function Figures({
  items,
}: {
  items: { label: string; value: string; hint?: string; className?: string }[];
}) {
  return (
    <div className="flex flex-wrap gap-4 rounded-2xl border p-3.5">
      {items.map((item) => (
        <div key={item.label} className="flex-[1_1_150px]">
          <p className="text-muted-foreground text-[13px]">{item.label}</p>
          <p className={cn("text-xl font-extrabold", item.className)}>{item.value}</p>
          {item.hint && <p className="text-muted-foreground text-xs">{item.hint}</p>}
        </div>
      ))}
    </div>
  );
}

/** Teks untung/rugi bertanda, mis. "+ Rp 14.000". */
export function profitFigure(label: string, profit: number | null) {
  if (profit == null) return { label, value: "—" };
  return {
    label,
    value: `${profit >= 0 ? "+" : "-"} ${formatCurrency(Math.abs(profit), "IDR")}`,
    className: profit >= 0 ? "text-income" : "text-expense",
  };
}

export function StatusToggle<TFieldValues extends FieldValues>({
  form,
  name,
  hint,
}: {
  form: UseFormReturn<TFieldValues>;
  name: FieldPath<TFieldValues>;
  hint?: string;
}) {
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => (
        <div className="space-y-1.5">
          <SegmentedControl
            fullWidth
            label="Status"
            options={Object.entries(PURCHASE_STATUS_LABEL).map(([value, label]) => ({ value, label }))}
            value={String(field.value)}
            onChange={field.onChange}
          />
          {hint && <p className="text-muted-foreground text-[13px]">{hint}</p>}
        </div>
      )}
    />
  );
}

/** Nominal besar di tengah, dengan tombol kalkulator. */
export function AmountHero<TFieldValues extends FieldValues>({
  form,
  name,
  label,
  hint,
}: {
  form: UseFormReturn<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  hint?: string;
}) {
  const [calculatorOpen, setCalculatorOpen] = useState(false);

  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field, fieldState }) => {
        const value = Number(field.value) || 0;

        return (
          <div className="bg-accent flex flex-col items-center gap-1 rounded-3xl p-4">
            <label htmlFor={name} className="text-muted-foreground text-sm font-bold">
              {label}
            </label>
            <div className="flex w-full items-center gap-2">
              <span className="hidden size-8 shrink-0 sm:block" />
              <CurrencyInput
                id={name}
                name={field.name}
                // Tanpa ini lebar bawaan input (20 huruf besar) mendorong dialog melebar.
                size={1}
                value={value || ""}
                onValueChange={(next) => field.onChange(next ? parseFloat(next) : 0)}
                onBlur={field.onBlur}
                placeholder="Rp 0"
                prefix="Rp "
                decimalsLimit={0}
                groupSeparator="."
                decimalSeparator=","
                aria-invalid={fieldState.invalid}
                className="text-navy dark:text-foreground focus-visible:ring-ring/50 min-w-0 flex-1 rounded-xl bg-transparent text-center text-3xl font-extrabold sm:text-4xl tracking-tight tabular-nums outline-none focus-visible:ring-3"
              />
              <Popover open={calculatorOpen} onOpenChange={setCalculatorOpen}>
                <PopoverTrigger
                  render={
                    <Button type="button" variant="ghost" size="icon" aria-label="Kalkulator">
                      <CalculatorIcon className="size-4" />
                    </Button>
                  }
                />
                <PopoverContent align="end" className="w-64">
                  <NumpadCalculator
                    initialValue={value}
                    onSubmit={(result) => {
                      field.onChange(result);
                      setCalculatorOpen(false);
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>
            {hint && <p className="text-muted-foreground text-center text-[13px]">{hint}</p>}
            {fieldState.error && <p className="text-destructive text-sm">{fieldState.error.message}</p>}
          </div>
        );
      }}
    />
  );
}

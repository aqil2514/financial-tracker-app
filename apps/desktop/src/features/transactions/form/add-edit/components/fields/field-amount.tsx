import { useState } from "react";
import { Controller } from "react-hook-form";
import CurrencyInput from "react-currency-input-field";
import { CalculatorIcon } from "lucide-react";

import { NumpadCalculator } from "@/components/forms/form-fields/numpad-calculator";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useTransactionFormFields } from "../../context/transaction-form-fields-context";

const tone = {
  expense: { box: "bg-expense/10", text: "text-expense" },
  income: { box: "bg-income/10", text: "text-income" },
  transfer: { box: "bg-accent", text: "text-primary" },
};

/** Nominal dibuat besar di tengah, warnanya mengikuti tipe transaksi. */
export function FieldAmount() {
  const { form, type, debtFieldsLocked, needsInvestmentSellFields, needsInvestmentWriteOffFields, forexKind } =
    useTransactionFormFields();
  const amountIsAutoComputed = needsInvestmentSellFields || needsInvestmentWriteOffFields || forexKind != null;
  const disabled = debtFieldsLocked || amountIsAutoComputed;
  const [calculatorOpen, setCalculatorOpen] = useState(false);

  return (
    <Controller
      control={form.control}
      name="amount"
      render={({ field, fieldState }) => {
        const value = Number(field.value) || 0;

        return (
          <div className={cn("flex flex-col items-center gap-1 rounded-3xl p-4", tone[type].box)}>
            <Label htmlFor="amount" className="text-muted-foreground">
              {forexKind
                ? "Nominal (otomatis dari unit × kurs)"
                : amountIsAutoComputed
                  ? "Nominal (otomatis dari unit × average cost)"
                  : "Nominal"}
            </Label>
            <div className="flex w-full items-center gap-2">
              <span className="size-8 shrink-0" />
              <CurrencyInput
                id="amount"
                name={field.name}
                value={value || ""}
                onValueChange={(next: string | undefined) => field.onChange(next ? parseFloat(next) : 0)}
                onBlur={field.onBlur}
                placeholder="Rp 0"
                prefix="Rp "
                decimalsLimit={0}
                groupSeparator="."
                decimalSeparator=","
                disabled={disabled}
                aria-invalid={fieldState.invalid}
                className={cn(
                  "focus-visible:ring-ring/50 min-w-0 flex-1 rounded-xl bg-transparent text-center text-4xl font-extrabold tracking-tight tabular-nums outline-none focus-visible:ring-3 disabled:opacity-60",
                  tone[type].text
                )}
              />
              <Popover open={calculatorOpen} onOpenChange={setCalculatorOpen}>
                <PopoverTrigger
                  render={
                    <Button type="button" variant="ghost" size="icon" disabled={disabled} aria-label="Kalkulator">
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
            {fieldState.error && <p className="text-destructive text-sm">{fieldState.error.message}</p>}
          </div>
        );
      }}
    />
  );
}

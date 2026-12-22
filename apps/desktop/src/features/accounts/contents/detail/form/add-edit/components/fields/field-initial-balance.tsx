import CurrencyInput from "react-currency-input-field";
import { Controller, useFormContext, useWatch } from "react-hook-form";

import type { AccountFormOutput, AccountFormValues } from "../../schema";

// Tipe yang saldonya tidak diisi manual, beserta alasannya.
const NO_BALANCE_NOTES: Partial<Record<string, string>> = {
  third_party: "Akun titipan tidak punya saldo awal. Saldonya mengikuti riwayat titip dan ambil.",
  forex: "Akun valas tidak punya saldo awal. Catat lewat pembelian, supaya kurs rata-ratanya benar.",
};

export function FieldInitialBalance() {
  const form = useFormContext<AccountFormValues, unknown, AccountFormOutput>();
  const accountType = useWatch({ control: form.control, name: "account_type" });
  const note = NO_BALANCE_NOTES[accountType];

  // Akun investasi menaruh saldo awal di samping nilai pasar (FieldInvestment).
  if (accountType === "investment") return null;

  if (note) {
    return <p className="rounded-2xl bg-amber-500/10 px-4 py-3 text-sm">{note}</p>;
  }

  return (
    <Controller
      control={form.control}
      name="initial_balance"
      render={({ field, fieldState }) => (
        <div className="bg-accent flex flex-col items-center gap-1 rounded-3xl p-3">
          <label htmlFor="initial_balance" className="text-muted-foreground text-sm font-bold">
            Saldo Awal
          </label>
          <CurrencyInput
            id="initial_balance"
            name={field.name}
            value={Number(field.value) || ""}
            onValueChange={(value) => field.onChange(value ? parseFloat(value) : 0)}
            onBlur={field.onBlur}
            placeholder="Rp 0"
            prefix="Rp "
            decimalsLimit={0}
            groupSeparator="."
            decimalSeparator=","
            aria-invalid={fieldState.invalid}
            className="text-navy dark:text-foreground focus-visible:ring-ring/50 w-full rounded-xl bg-transparent text-center text-4xl font-extrabold tracking-tight tabular-nums outline-none focus-visible:ring-3"
          />
          {fieldState.error && <p className="text-destructive text-sm">{fieldState.error.message}</p>}
        </div>
      )}
    />
  );
}

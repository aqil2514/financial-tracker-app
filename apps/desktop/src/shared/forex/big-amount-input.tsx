"use client";

import { useState } from "react";
import CurrencyInput from "react-currency-input-field";

/** Angka besar di tengah, boleh berdesimal. Teks yang sedang diketik disimpan
 * terpisah dari nilai number supaya koma tidak hilang. */
export function BigAmountInput({
  id,
  label,
  hint,
  error,
  value,
  onChange,
  onBlur,
  prefix,
  suffix,
  decimalsLimit = 2,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  value: number | null;
  onChange: (value: number | null) => void;
  onBlur?: () => void;
  prefix?: string;
  suffix?: string;
  decimalsLimit?: number;
}) {
  const [display, setDisplay] = useState<string | undefined>(undefined);

  return (
    <div className="bg-accent flex flex-col items-center gap-1 rounded-3xl p-4">
      <label htmlFor={id} className="text-muted-foreground text-sm font-bold">
        {label}
      </label>
      <div className="flex w-full items-center justify-center gap-2">
        <CurrencyInput
          id={id}
          // Tanpa ini lebar bawaan input (20 huruf besar) mendorong dialog melebar.
          size={1}
          value={display !== undefined ? display : value || ""}
          onValueChange={(raw, _name, values) => {
            setDisplay(raw);
            onChange(values?.float ?? null);
          }}
          onBlur={() => {
            setDisplay(undefined);
            onBlur?.();
          }}
          placeholder={`${prefix ?? ""}0`}
          prefix={prefix}
          decimalsLimit={decimalsLimit}
          groupSeparator="."
          decimalSeparator=","
          aria-invalid={error != null}
          className="text-navy dark:text-foreground focus-visible:ring-ring/50 min-w-0 flex-1 rounded-xl bg-transparent text-center text-3xl font-extrabold tracking-tight tabular-nums outline-none focus-visible:ring-3 sm:text-4xl"
        />
        {suffix && <span className="text-muted-foreground shrink-0 text-lg font-extrabold">{suffix}</span>}
      </div>
      {hint && <p className="text-muted-foreground text-center text-[13px]">{hint}</p>}
      {error && <p className="text-destructive text-sm">{error}</p>}
    </div>
  );
}

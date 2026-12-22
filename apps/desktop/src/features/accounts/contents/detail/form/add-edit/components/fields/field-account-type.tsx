import { useEffect } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";

import { Label } from "@/components/ui/label";
import { ACCOUNT_TYPE_OPTIONS, type AccountType } from "@/lib/account-types";
import { cn } from "@/lib/utils";
import type { AccountFormOutput, AccountFormValues } from "../../schema";

const TYPE_DOTS: Record<AccountType, string> = {
  cash: "bg-mint",
  debt: "bg-coral",
  investment: "bg-sky",
  third_party: "bg-amber-400",
  forex: "bg-teal-600",
};

export function FieldAccountType({ locked }: { locked: boolean }) {
  const form = useFormContext<AccountFormValues, unknown, AccountFormOutput>();
  const accountType = useWatch({ control: form.control, name: "account_type" });
  const selected = ACCOUNT_TYPE_OPTIONS.find((option) => option.value === accountType);

  useEffect(() => {
    if (accountType === "third_party") {
      form.setValue("initial_balance", 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountType]);

  return (
    <Controller
      control={form.control}
      name="account_type"
      render={({ field }) => (
        <div className="space-y-2">
          <Label id="account-type-label">Tipe Akun</Label>
          <div role="radiogroup" aria-labelledby="account-type-label" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {ACCOUNT_TYPE_OPTIONS.map((option) => {
              const checked = field.value === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  disabled={locked}
                  onClick={() => field.onChange(option.value)}
                  className={cn(
                    "focus-visible:ring-ring/50 flex min-h-17 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-1 py-2 text-center text-xs leading-tight font-bold outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50",
                    checked ? "border-navy bg-accent dark:border-grape" : "border-border"
                  )}
                >
                  <span className={cn("size-3.5 rounded", TYPE_DOTS[option.value])} />
                  {option.label}
                </button>
              );
            })}
          </div>
          <p className="text-muted-foreground text-sm">
            {selected?.description}
            {locked && " Tipe terkunci karena akun ini sudah punya transaksi/piutang-utang terkait."}
          </p>
        </div>
      )}
    />
  );
}

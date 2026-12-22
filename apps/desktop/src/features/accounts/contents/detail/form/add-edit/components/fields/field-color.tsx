import { Controller, useFormContext } from "react-hook-form";

import { Label } from "@/components/ui/label";
import { ACCOUNT_COLOR_NAMES, ACCOUNT_COLORS, DEFAULT_ACCOUNT_COLOR } from "@/lib/account-colors";
import { cn } from "@/lib/utils";
import type { AccountFormOutput, AccountFormValues } from "../../schema";

export function FieldColor() {
  const form = useFormContext<AccountFormValues, unknown, AccountFormOutput>();

  return (
    <Controller
      control={form.control}
      name="color"
      render={({ field }) => (
        <div role="radiogroup" aria-label="Warna" className="flex flex-wrap items-center gap-1">
          <Label className="mr-2">Warna</Label>
          {ACCOUNT_COLOR_NAMES.map((name) => {
            const checked = (field.value ?? DEFAULT_ACCOUNT_COLOR) === name;
            return (
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={ACCOUNT_COLORS[name].label}
                title={ACCOUNT_COLORS[name].label}
                onClick={() => field.onChange(name)}
                className="focus-visible:ring-ring/50 flex size-9 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-3"
              >
                <span
                  className={cn(
                    "size-6 rounded-full",
                    ACCOUNT_COLORS[name].bg,
                    checked && "ring-navy ring-offset-popover dark:ring-foreground ring-2 ring-offset-2"
                  )}
                />
              </button>
            );
          })}
        </div>
      )}
    />
  );
}

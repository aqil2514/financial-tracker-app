import { useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ACCOUNT_COLORS, DEFAULT_ACCOUNT_COLOR } from "@/lib/account-colors";
import { ACCOUNT_ICON_NAMES, resolveAccountIcon } from "@/lib/account-icons";
import { cn } from "@/lib/utils";
import type { AccountFormOutput, AccountFormValues } from "../../schema";

/** Ikon (berwarna sesuai warna akun) dan nama akun dalam satu baris. */
export function FieldIdentity() {
  const form = useFormContext<AccountFormValues, unknown, AccountFormOutput>();
  const color = useWatch({ control: form.control, name: "color" });
  const [iconOpen, setIconOpen] = useState(false);
  const background = (ACCOUNT_COLORS[color ?? DEFAULT_ACCOUNT_COLOR] ?? ACCOUNT_COLORS[DEFAULT_ACCOUNT_COLOR]).bg;

  return (
    <div className="flex items-start gap-3">
      <Controller
        control={form.control}
        name="icon"
        render={({ field }) => {
          const SelectedIcon = resolveAccountIcon(field.value ?? null);
          return (
            <Popover open={iconOpen} onOpenChange={setIconOpen}>
              <PopoverTrigger
                render={
                  <button
                    type="button"
                    aria-label="Pilih ikon"
                    className={cn(
                      "focus-visible:ring-ring/50 flex size-14 shrink-0 cursor-pointer items-center justify-center rounded-2xl text-white outline-none focus-visible:ring-3",
                      background
                    )}
                  >
                    <SelectedIcon className="size-6" />
                  </button>
                }
              />
              <PopoverContent className="w-64">
                <div className="grid grid-cols-6 gap-1">
                  {ACCOUNT_ICON_NAMES.map((iconName) => {
                    const OptionIcon = resolveAccountIcon(iconName);
                    return (
                      <Button
                        key={iconName}
                        type="button"
                        variant={field.value === iconName ? "default" : "ghost"}
                        size="icon-sm"
                        title={iconName}
                        onClick={() => {
                          field.onChange(iconName);
                          setIconOpen(false);
                        }}
                      >
                        <OptionIcon className="size-4" />
                      </Button>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>
          );
        }}
      />
      <Controller
        control={form.control}
        name="name"
        render={({ field, fieldState }) => (
          <div className="min-w-0 flex-1 space-y-1">
            <Label htmlFor="name">Nama Akun</Label>
            <Input
              {...field}
              id="name"
              placeholder="Contoh: Dompet harian"
              aria-invalid={fieldState.invalid}
              className="h-8.5"
            />
            {fieldState.error && <p className="text-destructive text-sm">{fieldState.error.message}</p>}
          </div>
        )}
      />
    </div>
  );
}

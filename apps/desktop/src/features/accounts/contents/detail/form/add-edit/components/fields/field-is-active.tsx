import { Controller, useFormContext } from "react-hook-form";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { AccountFormOutput, AccountFormValues } from "../../schema";

export function FieldIsActive() {
  const form = useFormContext<AccountFormValues, unknown, AccountFormOutput>();

  return (
    <Controller
      control={form.control}
      name="is_active"
      render={({ field }) => (
        <Label className="ml-auto flex min-h-9 items-center gap-2 text-sm font-semibold">
          <Switch checked={field.value === "1"} onCheckedChange={(checked) => field.onChange(checked ? "1" : "0")} />
          Akun aktif
        </Label>
      )}
    />
  );
}

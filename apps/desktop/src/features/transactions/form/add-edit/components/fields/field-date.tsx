import { useFormContext, useWatch } from "react-hook-form";

import { FormFieldDate } from "@/components/forms/form-fields";
import { Button } from "@/components/ui/button";
import { toLocalDateTimeInput } from "../../schema/values";
import type { TransactionFormOutput, TransactionFormValues } from "../../schema";

const shortcuts = [
  { label: "Hari ini", daysAgo: 0 },
  { label: "Kemarin", daysAgo: 1 },
];

function dayString(daysAgo: number) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return toLocalDateTimeInput(date).slice(0, 10);
}

export function FieldDate() {
  const form = useFormContext<TransactionFormValues, unknown, TransactionFormOutput>();
  const value = useWatch({ control: form.control, name: "date" }) ?? "";

  // Jam yang sudah diisi dipertahankan, cuma tanggalnya yang diganti.
  function pickDay(daysAgo: number) {
    const time = value.slice(11) || toLocalDateTimeInput(new Date()).slice(11);
    form.setValue("date", `${dayString(daysAgo)}T${time}`, { shouldDirty: true, shouldValidate: true });
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      {shortcuts.map((shortcut) => (
        <Button
          key={shortcut.label}
          type="button"
          variant={value.startsWith(dayString(shortcut.daysAgo)) ? "default" : "outline"}
          onClick={() => pickDay(shortcut.daysAgo)}
        >
          {shortcut.label}
        </Button>
      ))}
      <div className="min-w-52 flex-1">
        <FormFieldDate form={form} name="date" label="Tanggal" />
      </div>
    </div>
  );
}

import { useWatch, type FieldPath, type FieldValues, type UseFormReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FormFieldDate } from "./form-field-date";

const shortcuts = [
  { label: "Hari ini", daysAgo: 0 },
  { label: "Kemarin", daysAgo: 1 },
];

/** `yyyy-MM-ddTHH:mm` waktu lokal, format input datetime-local. */
function localDateTime(daysAgo: number) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

/** Input tanggal+jam dengan tombol cepat "Hari ini" dan "Kemarin". */
export function FormFieldDateShortcuts<TFieldValues extends FieldValues>({
  form,
  name,
  label = "Tanggal",
}: {
  form: UseFormReturn<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label?: string;
}) {
  const value = String(useWatch({ control: form.control, name }) ?? "");

  // Jam yang sudah diisi dipertahankan, cuma tanggalnya yang diganti.
  function pickDay(daysAgo: number) {
    const time = value.slice(11) || localDateTime(0).slice(11);
    form.setValue(name, `${localDateTime(daysAgo).slice(0, 10)}T${time}` as never, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      {shortcuts.map((shortcut) => (
        <Button
          key={shortcut.label}
          type="button"
          variant={value.startsWith(localDateTime(shortcut.daysAgo).slice(0, 10)) ? "default" : "outline"}
          onClick={() => pickDay(shortcut.daysAgo)}
        >
          {shortcut.label}
        </Button>
      ))}
      <div className="min-w-52 flex-1">
        <FormFieldDate form={form} name={name} label={label} />
      </div>
    </div>
  );
}

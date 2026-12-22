"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  useComboboxAnchor,
} from "@/components/ui/combobox";

export type PeriodOption = { value: string; label: string };

type CategoryPeriodPickerProps = {
  options: PeriodOption[];
  value: PeriodOption | null;
  onChange: (value: PeriodOption | null) => void;
};

export function CategoryPeriodPicker({ options, value, onChange }: CategoryPeriodPickerProps) {
  const anchor = useComboboxAnchor();

  return (
    <div className="w-52">
      <div ref={anchor}>
        <Combobox items={options} value={value} onValueChange={onChange}>
          <ComboboxInput aria-label="Periode lain" placeholder="Periode lain..." />
          <ComboboxContent anchor={anchor}>
            <ComboboxEmpty>Tidak ditemukan</ComboboxEmpty>
            <ComboboxList>
              {(item: PeriodOption) => (
                <ComboboxItem key={item.value} value={item}>
                  {item.label}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>
    </div>
  );
}

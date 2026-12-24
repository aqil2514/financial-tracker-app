import { Controller } from "react-hook-form";

import { cn } from "@/lib/utils";
import { useTransactionFormFields } from "../../context/transaction-form-fields-context";

const typeOptions = [
  { value: "expense", label: "Pengeluaran", activeClass: "bg-expense text-white" },
  { value: "income", label: "Pemasukan", activeClass: "bg-income text-white" },
  { value: "transfer", label: "Transfer", activeClass: "bg-primary text-primary-foreground" },
] as const;

export function FieldTransactionType() {
  const { form, debtFieldsLocked } = useTransactionFormFields();

  return (
    <Controller
      control={form.control}
      name="type"
      render={({ field }) => (
        <div role="group" aria-label="Tipe transaksi" className="bg-muted flex gap-1 rounded-2xl p-1">
          {typeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={field.value === option.value}
              disabled={debtFieldsLocked}
              onClick={() => {
                // Kategori milik tipe lama tidak boleh ikut tersimpan.
                if (field.value !== option.value) form.setValue("category_id", null);
                field.onChange(option.value);
              }}
              className={cn(
                "h-10 flex-1 rounded-xl text-sm font-bold transition-colors disabled:opacity-50",
                field.value === option.value ? option.activeClass : "text-muted-foreground hover:bg-card"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    />
  );
}

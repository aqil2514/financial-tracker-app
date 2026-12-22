"use client";

import type { UseFormReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import {
  FormFieldText,
  FormFieldSelect,
  FormFieldToggleGroup,
} from "@/components/forms/form-fields";
import { useCategories } from "@/hooks/resources/use-categories";
import { LabelField } from "@/shared/labels/label-field";
import type { CategoryFormOutput, CategoryFormValues } from "./category.schema";

type CategoryFormProps = {
  form: UseFormReturn<CategoryFormValues, unknown, CategoryFormOutput>;
  onSubmit: (values: CategoryFormOutput) => void;
  isPending: boolean;
  submitLabel?: string;
  /** Kategori yang sedang diedit — dikecualikan dari opsi parent supaya tidak self-parent. */
  excludeId?: string;
};

export function CategoryForm({
  form,
  onSubmit,
  isPending,
  submitLabel = "Simpan",
  excludeId,
}: CategoryFormProps) {
  const { data: categories } = useCategories();
  const type = form.watch("type");

  const parentOptions = (categories ?? [])
    .filter((category) => category.type === type)
    .filter((category) => category.id !== excludeId)
    .map((category) => ({ value: String(category.id), label: category.name }));

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormFieldToggleGroup
        form={form}
        name="type"
        label="Tipe"
        options={[
          { value: "income", label: "Pemasukan" },
          { value: "expense", label: "Pengeluaran" },
        ]}
      />
      <FormFieldText
        form={form}
        name="name"
        label="Nama kategori"
        placeholder="Contoh: Makanan"
      />
      <FormFieldSelect
        form={form}
        name="parent_id"
        label="Kategori induk (opsional)"
        placeholder="Pilih kategori induk..."
        allowClear
        clearLabel="Tanpa kategori induk"
        options={parentOptions}
      />
      <FormFieldToggleGroup
        form={form}
        name="is_active"
        label="Status"
        options={[
          { value: "1", label: "Aktif" },
          { value: "0", label: "Nonaktif" },
        ]}
      />
      <LabelField
        control={form.control}
        scope="transaction_category"
        label="Label (opsional)"
      />
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="ghost" />}>Batal</DialogClose>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Menyimpan..." : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

"use client";

import { Plus } from "lucide-react";

import type { Category } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { EntityFormDialog } from "@/components/forms/entity-form-dialog";
import { CategoryForm } from "./category-form";
import { useCreateCategory } from "./use-create-category";

/** Dengan `parent`, jadi tombol "Sub" yang langsung mengisi induknya. */
export function CategoryFormDialog({ parent }: { parent?: Category }) {
  const { open, setOpen, form, onSubmit, isPending } = useCreateCategory(
    parent ? { initialValues: { type: parent.type, parentId: parent.id } } : {}
  );

  return (
    <EntityFormDialog
      trigger={
        parent ? (
          <Button variant="outline" size="sm" aria-label={`Tambah sub-kategori ${parent.name}`}>
            <Plus className="size-4" />
            Sub
          </Button>
        ) : (
          <Button>
            <Plus className="size-4" />
            Tambah kategori
          </Button>
        )
      }
      title={parent ? "Tambah sub-kategori" : "Tambah kategori"}
      open={open}
      onOpenChange={setOpen}
    >
      <CategoryForm form={form} onSubmit={onSubmit} isPending={isPending} />
    </EntityFormDialog>
  );
}

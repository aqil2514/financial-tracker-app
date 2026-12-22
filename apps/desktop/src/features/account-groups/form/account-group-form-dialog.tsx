"use client";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EntityFormDialog } from "@/components/forms/entity-form-dialog";
import { AccountGroupForm } from "./account-group-form";
import { useCreateAccountGroup } from "./use-create-account-group";

export function AccountGroupFormDialog() {
  const { open, setOpen, form, onSubmit, isPending } =
    useCreateAccountGroup();

  return (
    <EntityFormDialog
      trigger={
        <Button>
          <Plus className="size-4" />
          Tambah grup
        </Button>
      }
      title="Tambah grup akun"
      open={open}
      onOpenChange={setOpen}
    >
      <AccountGroupForm form={form} onSubmit={onSubmit} isPending={isPending} />
    </EntityFormDialog>
  );
}

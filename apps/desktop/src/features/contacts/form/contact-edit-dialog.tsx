"use client";

import { Pencil } from "lucide-react";

import type { Contact } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { EntityFormDialog } from "@/components/forms/entity-form-dialog";
import { ContactForm } from "./contact-form";
import { useUpdateContact } from "./use-update-contact";

export function ContactEditDialog({ contact }: { contact: Contact }) {
  const { open, setOpen, form, onSubmit, isPending } = useUpdateContact(contact);

  return (
    <EntityFormDialog
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label="Ubah nama">
          <Pencil className="size-4" />
        </Button>
      }
      title="Ubah nama pihak"
      open={open}
      onOpenChange={setOpen}
    >
      <ContactForm
        form={form}
        onSubmit={onSubmit}
        isPending={isPending}
        submitLabel="Simpan perubahan"
      />
    </EntityFormDialog>
  );
}

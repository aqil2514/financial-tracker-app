"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import type { Contact } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import { formatCurrency } from "@/lib/format-currency";
import { useDeleteContact } from "./use-delete-contact";

export function DeleteContactDialog({
  contact,
  receivable = 0,
  payable = 0,
}: {
  contact: Contact;
  receivable?: number;
  payable?: number;
}) {
  const [open, setOpen] = useState(false);
  const deleteContact = useDeleteContact();
  const owed = [
    receivable > 0 && `piutang ${formatCurrency(receivable, "IDR")}`,
    payable > 0 && `utang ${formatCurrency(payable, "IDR")}`,
  ]
    .filter(Boolean)
    .join(" dan ");

  return (
    <>
      <Button variant="ghost" size="icon-sm" aria-label="Hapus nama" onClick={() => setOpen(true)}>
        <Trash2 className="text-destructive size-4" />
      </Button>
      <ConfirmDeleteDialog
        open={open}
        onOpenChange={setOpen}
        onConfirm={() => deleteContact.mutate(contact.id, { onSuccess: () => setOpen(false) })}
        isPending={deleteContact.isPending}
        title={`Hapus nama "${contact.name}"?`}
        description={`${owed ? `${contact.name} masih punya ${owed}. ` : ""}Riwayat utang piutang tidak ikut terhapus, hanya kehilangan tautan ke nama ini.`}
      />
    </>
  );
}

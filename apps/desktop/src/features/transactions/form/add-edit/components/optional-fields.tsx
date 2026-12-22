import { useState } from "react";
import { useFormState, useWatch } from "react-hook-form";
import { Check, Plus } from "lucide-react";

import { isEmptyDoc } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { useTransactionAttachments } from "@/shared/attachments/use-transaction-attachments";
import { useTransactionFormFields } from "../context/transaction-form-fields-context";
import { FieldAttachments } from "./fields/field-attachments";
import { FieldContactName } from "./fields/field-contact-name";
import { FieldDescription } from "./fields/field-description";
import { FieldLabel } from "./fields/field-label";

type Section = "contact" | "label" | "attachments" | "description";

/**
 * Isian opsional disembunyikan di balik chip. Bagian yang SUDAH terisi
 * (atau sedang error) selalu terbuka dan chip-nya tidak bisa ditutup,
 * supaya tidak ada nilai tersembunyi yang ikut tersimpan.
 */
export function OptionalFields() {
  const { form, involvesDebtAccount, transactionId, pendingAttachments } = useTransactionFormFields();
  const [opened, setOpened] = useState<Partial<Record<Section, boolean>>>({});

  const contactName = useWatch({ control: form.control, name: "contact_name" });
  const labelNames = useWatch({ control: form.control, name: "label_names" });
  const description = useWatch({ control: form.control, name: "description" });
  const { errors } = useFormState({ control: form.control, name: "contact_name" });
  const { data: savedAttachments } = useTransactionAttachments(transactionId ?? null);

  const locked: Record<Section, boolean> = {
    contact: Boolean(contactName) || Boolean(errors.contact_name),
    label: (labelNames?.length ?? 0) > 0,
    attachments: (pendingAttachments?.length ?? 0) > 0 || (savedAttachments?.length ?? 0) > 0,
    description: !isEmptyDoc(description),
  };

  const sections: { key: Section; title: string; field: React.ReactNode }[] = [
    // Kontak wajib sudah dirender di bagian utama form.
    ...(involvesDebtAccount
      ? []
      : [{ key: "contact" as const, title: "Kontak", field: <FieldContactName /> }]),
    { key: "label", title: "Label", field: <FieldLabel /> },
    { key: "attachments", title: "Lampiran", field: <FieldAttachments /> },
    { key: "description", title: "Deskripsi", field: <FieldDescription /> },
  ];

  const isOpen = (key: Section) => locked[key] || Boolean(opened[key]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {sections.map(({ key, title }) => (
          <Button
            key={key}
            type="button"
            variant={isOpen(key) ? "secondary" : "outline"}
            size="sm"
            className="rounded-full"
            aria-expanded={isOpen(key)}
            disabled={locked[key]}
            onClick={() => setOpened((current) => ({ ...current, [key]: !current[key] }))}
          >
            {isOpen(key) ? <Check /> : <Plus />}
            {title}
          </Button>
        ))}
      </div>
      {sections.map(({ key, field }) => (isOpen(key) ? <div key={key}>{field}</div> : null))}
    </div>
  );
}

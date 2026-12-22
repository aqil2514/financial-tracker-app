import { useState } from "react";
import { Plus } from "lucide-react";
import { useFormContext, useWatch } from "react-hook-form";

import { FormFieldTextarea } from "@/components/forms/form-fields";
import type { AccountFormOutput, AccountFormValues } from "../../schema";

/** Disembunyikan di balik tombol sampai diminta; akun yang sudah punya
 * deskripsi langsung terbuka. */
export function FieldDescription() {
  const form = useFormContext<AccountFormValues, unknown, AccountFormOutput>();
  const description = useWatch({ control: form.control, name: "description" });
  const [opened, setOpened] = useState(false);

  if (!opened && !description) {
    return (
      <button
        type="button"
        onClick={() => setOpened(true)}
        className="border-input focus-visible:ring-ring/50 flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-dashed px-4 text-sm font-semibold outline-none focus-visible:ring-3"
      >
        <Plus className="size-3.5" />
        Deskripsi
      </button>
    );
  }

  return (
    <div className="w-full">
      <FormFieldTextarea
        form={form}
        name="description"
        label="Deskripsi"
        placeholder="Catatan tambahan tentang akun ini (opsional)"
      />
    </div>
  );
}

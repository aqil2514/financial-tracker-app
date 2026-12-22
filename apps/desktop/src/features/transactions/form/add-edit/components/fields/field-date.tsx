import { useFormContext } from "react-hook-form";

import { FormFieldDateShortcuts } from "@/components/forms/form-fields/form-field-date-shortcuts";
import type { TransactionFormOutput, TransactionFormValues } from "../../schema";

export function FieldDate() {
  const form = useFormContext<TransactionFormValues, unknown, TransactionFormOutput>();

  return <FormFieldDateShortcuts form={form} name="date" />;
}

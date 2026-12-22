import { PageHeader } from "@/components/page-header";
import { NewDebtDialog } from "@/shared/debts/new-debt-form/new-debt-dialog";

export function DebtsSummaryHeader() {
  return (
    <PageHeader
      title="Utang piutang"
      description="Siapa berutang ke Anda, dan Anda berutang ke siapa"
      actions={<NewDebtDialog />}
    />
  );
}

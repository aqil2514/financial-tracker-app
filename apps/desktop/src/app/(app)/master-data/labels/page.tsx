import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { LabelList, LabelFormDialog } from "@/features/labels";

export default function LabelsPage() {
  return (
    <PageContainer maxWidth="6xl">
      <PageHeader title="Label" description="Penanda tambahan untuk transaksi, kategori, dan akun" actions={<LabelFormDialog />} />
      <LabelList />
    </PageContainer>
  );
}

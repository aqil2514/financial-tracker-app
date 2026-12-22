import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { ContactList, ContactFormDialog } from "@/features/contacts";

export default function ContactsPage() {
  return (
    <PageContainer maxWidth="6xl">
      <PageHeader title="Nama pihak" description="Orang atau lembaga untuk catatan utang piutang dan titipan" actions={<ContactFormDialog />} />
      <ContactList />
    </PageContainer>
  );
}

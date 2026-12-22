import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { AccountGroupList, AccountGroupFormDialog } from "@/features/account-groups";

export default function AccountGroupsPage() {
  return (
    <PageContainer maxWidth="6xl">
      <PageHeader title="Grup akun" description="Kelompokkan akun supaya halaman Akun lebih rapi" actions={<AccountGroupFormDialog />} />
      <AccountGroupList />
    </PageContainer>
  );
}

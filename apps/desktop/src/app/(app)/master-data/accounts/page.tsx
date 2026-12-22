"use client";

import { Suspense } from "react";

import { PageContainer } from "@/components/page-container";
import {
  AccountsContent,
  AccountsDialogProvider,
  AccountsDialogs,
  AccountsHeader,
} from "@/features/accounts";

export default function AccountsPage() {
  return (
    <Suspense fallback={null}>
      <AccountsDialogProvider>
        <PageContainer maxWidth="6xl">
          <AccountsHeader />
          <AccountsContent />
        </PageContainer>

        <AccountsDialogs />
      </AccountsDialogProvider>
    </Suspense>
  );
}

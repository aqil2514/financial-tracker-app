"use client";

import { PageContainer } from "@/components/page-container";
import { DashboardContent, DashboardHeader } from "@/features/dashboard";
import { TransactionsDialogProvider, TransactionsDialogs } from "@/features/transactions";

export default function DashboardPage() {
  return (
    <TransactionsDialogProvider>
      <PageContainer maxWidth="6xl">
        <DashboardHeader />
        <DashboardContent />
      </PageContainer>

      <TransactionsDialogs />
    </TransactionsDialogProvider>
  );
}

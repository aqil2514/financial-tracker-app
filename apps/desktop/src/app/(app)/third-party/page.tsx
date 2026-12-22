"use client";

import { Suspense } from "react";

import { PageContainer } from "@/components/page-container";
import {
  ThirdPartyContent,
  ThirdPartyDialogProvider,
  ThirdPartyDialogs,
  ThirdPartyHeader,
} from "@/features/third-party";

export default function ThirdPartyPage() {
  return (
    <Suspense fallback={null}>
      <ThirdPartyDialogProvider>
        <PageContainer maxWidth="6xl">
          <ThirdPartyHeader />
          <ThirdPartyContent />
        </PageContainer>
        <ThirdPartyDialogs />
      </ThirdPartyDialogProvider>
    </Suspense>
  );
}

import { Suspense } from "react";

import { PageContainer } from "@/components/page-container";
import { SettingsContent, SettingsHeader } from "@/features/settings";

export default function SettingsPage() {
  return (
    <PageContainer maxWidth="6xl">
      <SettingsHeader />
      {/* nuqs membaca search params, wajib di dalam Suspense untuk static export. */}
      <Suspense fallback={null}>
        <SettingsContent />
      </Suspense>
    </PageContainer>
  );
}

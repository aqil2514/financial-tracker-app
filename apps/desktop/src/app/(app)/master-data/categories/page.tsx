"use client";

import { Suspense } from "react";

import { PageContainer } from "@/components/page-container";
import { CategoryContent, CategoryHeader, CategoryPeriodDialogProvider } from "@/features/categories";

export default function CategoriesPage() {
  return (
    // nuqs membaca search params, wajib di dalam Suspense untuk static export.
    <Suspense fallback={null}>
      <CategoryPeriodDialogProvider>
        <PageContainer maxWidth="6xl">
          <CategoryHeader />
          <CategoryContent />
        </PageContainer>
      </CategoryPeriodDialogProvider>
    </Suspense>
  );
}

"use client";

import { PageHeader } from "@/components/page-header";
import { CategoryFormDialog } from "../content/list/form/category-form-dialog";
import { CreateCategoryPeriodDialog } from "../content/period/dialogs/create";
import { useCategoryTab } from "../use-category-tab";

export function CategoryHeader() {
  const [tab] = useCategoryTab();

  return (
    <PageHeader
      title="Kategori"
      description="Untuk mengelompokkan pemasukan dan pengeluaran"
      actions={tab === "period" ? <CreateCategoryPeriodDialog /> : <CategoryFormDialog />}
    />
  );
}

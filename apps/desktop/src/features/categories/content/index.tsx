"use client";

import { SegmentedControl } from "@/components/segmented-control";
import { CATEGORY_TABS, useCategoryTab } from "../use-category-tab";
import { CategoryList } from "./list/list";
import { CategoryPeriodSection } from "./period";

export function CategoryContent() {
  const [tab, setTab] = useCategoryTab();

  return (
    <div className="space-y-4">
      <SegmentedControl label="Tampilan" options={[...CATEGORY_TABS]} value={tab} onChange={setTab} />
      {tab === "list" ? <CategoryList /> : <CategoryPeriodSection />}
    </div>
  );
}

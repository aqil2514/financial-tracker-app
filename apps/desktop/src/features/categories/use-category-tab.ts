"use client";

import { parseAsStringEnum, useQueryState } from "nuqs";

export const CATEGORY_TABS = [
  { value: "list", label: "Daftar kategori" },
  { value: "period", label: "Periode" },
] as const;

type CategoryTab = (typeof CATEGORY_TABS)[number]["value"];

/** Tab aktif disimpan di URL supaya header dan isi membaca sumber yang sama. */
export function useCategoryTab() {
  return useQueryState(
    "tab",
    parseAsStringEnum<CategoryTab>(CATEGORY_TABS.map((tab) => tab.value)).withDefault("list")
  );
}

"use client";

import { parseAsString, parseAsStringEnum, useQueryState } from "nuqs";

import { ListCard, ListRow, SearchInput } from "@/components/master-list";
import { QueryState } from "@/components/query-state";
import { SegmentedControl } from "@/components/segmented-control";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useCategories } from "@/hooks/resources/use-categories";
import { cn } from "@/lib/utils";
import { CategoryEditDialog } from "../form/category-edit-dialog";
import { CategoryFormDialog } from "../form/category-form-dialog";
import { buildCategoryRows, type CategoryRow } from "./build-category-rows";
import { DeleteCategoryDialog } from "./delete-category-dialog";
import { useCategoryUsage, type CategoryUsage } from "./use-category-usage";
import { useToggleCategoryActive } from "./use-toggle-category-active";

const TYPE_FILTERS = [
  { value: "all", label: "Semua" },
  { value: "income", label: "Pemasukan" },
  { value: "expense", label: "Pengeluaran" },
] as const;

const STATUS_FILTERS = [
  { value: "all", label: "Semua status" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
] as const;

type TypeFilter = (typeof TYPE_FILTERS)[number]["value"];
type StatusFilter = (typeof STATUS_FILTERS)[number]["value"];

export function CategoryList() {
  const { data: categories, isLoading, error } = useCategories();
  const { data: usage } = useCategoryUsage();
  const [search, setSearch] = useQueryState("search", parseAsString.withDefault(""));
  const [typeFilter, setTypeFilter] = useQueryState(
    "type",
    parseAsStringEnum<TypeFilter>(TYPE_FILTERS.map((f) => f.value)).withDefault("all")
  );
  const [statusFilter, setStatusFilter] = useQueryState(
    "status",
    parseAsStringEnum<StatusFilter>(STATUS_FILTERS.map((f) => f.value)).withDefault("all")
  );

  if (isLoading || error || !categories) {
    return <QueryState isLoading={isLoading} error={error} />;
  }

  const query = search.trim().toLowerCase();
  const rows = buildCategoryRows(
    categories,
    (category) =>
      (typeFilter === "all" || category.type === typeFilter) &&
      (statusFilter === "all" || Boolean(category.is_active) === (statusFilter === "active")) &&
      category.name.toLowerCase().includes(query)
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Cari kategori..." value={search} onChange={setSearch} />
        <SegmentedControl label="Tipe" options={[...TYPE_FILTERS]} value={typeFilter} onChange={setTypeFilter} />
        <SegmentedControl label="Status" options={[...STATUS_FILTERS]} value={statusFilter} onChange={setStatusFilter} />
      </div>
      <ListCard
        empty={
          rows.length === 0 &&
          (categories.length === 0
            ? "Belum ada kategori. Tambahkan lewat tombol di atas."
            : "Tidak ada kategori yang cocok dengan filter.")
        }
      >
        {rows.map((row) => (
          <Row key={row.category.id} row={row} usage={usage?.get(row.category.id)} showType={typeFilter === "all"} />
        ))}
      </ListCard>
    </div>
  );
}

function Row({ row, usage, showType }: { row: CategoryRow; usage: CategoryUsage | undefined; showType: boolean }) {
  const { category, depth, childCount } = row;
  const toggleActive = useToggleCategoryActive();
  const isActive = Boolean(category.is_active);
  const subtitle = [
    childCount > 0 && `${childCount} sub-kategori`,
    `${usage?.transactionCount ?? 0} transaksi`,
    ...(usage?.labels ?? []),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <ListRow
      leading={
        <span
          aria-hidden
          style={{ marginLeft: Math.min(depth, 3) * 32 }}
          className={cn("size-3 shrink-0 rounded-full", depth === 0 ? "bg-primary" : "bg-muted-foreground/40")}
        />
      }
      title={category.name}
      subtitle={subtitle}
    >
      {showType && depth === 0 && (
        <Badge variant="secondary">{category.type === "income" ? "Pemasukan" : "Pengeluaran"}</Badge>
      )}
      {depth === 0 && <CategoryFormDialog parent={category} />}
      <label className="text-muted-foreground flex items-center gap-2 text-xs font-bold">
        <Switch
          checked={isActive}
          disabled={toggleActive.isPending}
          onCheckedChange={() => toggleActive.mutate(category)}
          aria-label={`Aktif: ${category.name}`}
        />
        <span className="w-14">{isActive ? "Aktif" : "Nonaktif"}</span>
      </label>
      <div className="flex gap-1">
        <CategoryEditDialog category={category} />
        <DeleteCategoryDialog category={category} />
      </div>
    </ListRow>
  );
}

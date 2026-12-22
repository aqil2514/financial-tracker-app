import type { Category } from "@/lib/db";

export type CategoryRow = {
  category: Category;
  depth: number;
  childCount: number;
};

/** Daftar rata berurut induk lalu anaknya, pada kedalaman berapa pun. Induk
 * dari kategori yang cocok tetap ditampilkan walau tidak lolos saringan. */
export function buildCategoryRows(categories: Category[], matches: (category: Category) => boolean): CategoryRow[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const visible = new Set<string>();

  for (const category of categories) {
    if (!matches(category)) continue;
    let current: Category | undefined = category;
    while (current && !visible.has(current.id)) {
      visible.add(current.id);
      current = current.parent_id ? byId.get(current.parent_id) : undefined;
    }
  }

  const childrenOf = new Map<string | null, Category[]>();
  for (const category of categories) {
    if (!visible.has(category.id)) continue;
    const parentId = category.parent_id && byId.has(category.parent_id) ? category.parent_id : null;
    childrenOf.set(parentId, [...(childrenOf.get(parentId) ?? []), category]);
  }

  const rows: CategoryRow[] = [];
  const walk = (parentId: string | null, depth: number) => {
    for (const category of childrenOf.get(parentId) ?? []) {
      rows.push({ category, depth, childCount: childrenOf.get(category.id)?.length ?? 0 });
      walk(category.id, depth + 1);
    }
  };
  walk(null, 0);
  return rows;
}

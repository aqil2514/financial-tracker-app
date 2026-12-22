import { describe, expect, it } from "vitest";
import type { Category } from "@/lib/db";
import { buildCategoryRows } from "./build-category-rows";

const cat = (id: string, parent_id: string | null = null) => ({ id, parent_id, name: id }) as Category;
const categories = [cat("listrik", "tagihan"), cat("makan"), cat("tagihan"), cat("token", "listrik")];
const view = (rows: ReturnType<typeof buildCategoryRows>) => rows.map((r) => [r.category.id, r.depth, r.childCount]);

describe("buildCategoryRows", () => {
  it("mengurutkan induk lalu anak di kedalaman berapa pun", () => {
    expect(view(buildCategoryRows(categories, () => true))).toEqual([
      ["makan", 0, 0],
      ["tagihan", 0, 1],
      ["listrik", 1, 1],
      ["token", 2, 0],
    ]);
  });

  it("tetap menampilkan induk dari kategori yang cocok", () => {
    expect(view(buildCategoryRows(categories, (c) => c.id === "token"))).toEqual([
      ["tagihan", 0, 1],
      ["listrik", 1, 1],
      ["token", 2, 0],
    ]);
  });

  it("menganggap anak dari induk yang hilang sebagai akar", () => {
    expect(view(buildCategoryRows([cat("yatim", "hilang")], () => true))).toEqual([["yatim", 0, 0]]);
  });
});

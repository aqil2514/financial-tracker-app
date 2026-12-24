import { describe, expect, it } from "vitest";
import { dateField } from "./date-field";

describe("dateField", () => {
  it.each(["2026-10-05", "2026-10-05T14:30"])("menerima %s", (value) => {
    expect(dateField.safeParse(value).success).toBe(true);
  });

  it.each(["2026/10/05", "5 Oktober 2026", "2026-10-05 14:30", "2026-10-05T14:30:00Z"])("menolak %s", (value) => {
    expect(dateField.safeParse(value).success).toBe(false);
  });
});

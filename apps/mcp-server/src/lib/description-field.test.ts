import { describe, expect, it } from "vitest";
import { descriptionField } from "./description-field";

describe("descriptionField", () => {
  it("menerima kosong atau dokumen TipTap dalam bentuk string", () => {
    expect(descriptionField.safeParse(undefined).success).toBe(true);
    expect(descriptionField.safeParse(JSON.stringify({ type: "doc", content: [] })).success).toBe(true);
  });

  it("menolak teks biasa dan JSON yang bukan dokumen", () => {
    expect(descriptionField.safeParse("Ketoprak").success).toBe(false);
    expect(descriptionField.safeParse('{"type":"paragraph"}').success).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { isValidTiptapDocString } from "./tiptap-doc";

describe("isValidTiptapDocString", () => {
  it("menerima dokumen TipTap dalam bentuk string", () => {
    expect(isValidTiptapDocString(JSON.stringify({ type: "doc", content: [] }))).toBe(true);
  });

  it("menolak teks biasa, JSON lain, dan objek yang belum di-stringify", () => {
    expect(isValidTiptapDocString("Ketoprak")).toBe(false);
    expect(isValidTiptapDocString("null")).toBe(false);
    expect(isValidTiptapDocString(JSON.stringify({ type: "paragraph", content: [] }))).toBe(false);
    expect(isValidTiptapDocString(JSON.stringify({ type: "doc" }))).toBe(false);
    expect(isValidTiptapDocString({ type: "doc", content: [] })).toBe(false);
  });
});

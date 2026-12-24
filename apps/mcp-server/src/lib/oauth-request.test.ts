import { describe, expect, it } from "vitest";
import { escapeHtml, isAllowedRedirectUri } from "./oauth-request";

describe("isAllowedRedirectUri", () => {
  it.each([
    "https://claude.ai/api/mcp/auth_callback",
    "https://claude.com/api/mcp/auth_callback",
    "http://localhost:51234/callback",
    "http://127.0.0.1:8080/cb",
    "http://[::1]:8080/cb",
  ])("mengizinkan %s", (uri) => {
    expect(isAllowedRedirectUri(uri)).toBe(true);
  });

  it.each([
    "https://jahat.example/api/mcp/auth_callback",
    "https://claude.ai/api/mcp/auth_callback?next=x",
    "http://localhost.jahat.example/cb",
    "http://user:pass@localhost/cb",
    "https://localhost/cb",
    "bukan-url",
  ])("menolak %s", (uri) => {
    expect(isAllowedRedirectUri(uri)).toBe(false);
  });
});

describe("escapeHtml", () => {
  it("mengubah karakter yang bisa keluar dari atribut atau tag", () => {
    expect(escapeHtml(`"><script>&'`)).toBe("&#34;&#62;&#60;script&#62;&#38;&#39;");
  });
});

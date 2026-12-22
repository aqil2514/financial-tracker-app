import { describe, expect, it } from "vitest";
import {
  compareVersions,
  isNewerVersion,
  parseManifest,
  plainNotes,
  versionCodeFor,
} from "./version";

const validManifest = {
  version: "0.1.10",
  url: "https://github.com/aqil2514/kantong-warna/releases/download/v0.1.10/Kantong.Warna_android.apk",
  sha256: "A".repeat(64),
  notes: "  Perbaikan kecil  ",
  pub_date: "2026-12-22T00:00:00Z",
};

describe("compareVersions", () => {
  it("compares numerically, not as text", () => {
    expect(isNewerVersion("0.1.10", "0.1.9")).toBe(true);
    expect(isNewerVersion("0.1.9", "0.1.10")).toBe(false);
    expect(isNewerVersion("1.0.0", "0.9.99")).toBe(true);
  });

  it("accepts a leading v and treats equal versions as not newer", () => {
    expect(compareVersions("v0.2.0", "0.2.0")).toBe(0);
    expect(isNewerVersion("0.2.0", "0.2.0")).toBe(false);
  });

  it("never reports an update for unparseable versions", () => {
    expect(isNewerVersion("abc", "0.1.0")).toBe(false);
    expect(isNewerVersion("0.2.0", "")).toBe(false);
  });
});

describe("versionCodeFor", () => {
  it("grows with every release", () => {
    expect(versionCodeFor("0.1.9")).toBe(1009);
    expect(versionCodeFor("v0.1.10")).toBe(1010);
    expect(versionCodeFor("0.2.0")).toBeGreaterThan(versionCodeFor("0.1.999"));
    expect(versionCodeFor("1.0.0")).toBe(1_000_000);
  });

  it("rejects parts that would collide", () => {
    expect(() => versionCodeFor("0.1000.0")).toThrow();
    expect(() => versionCodeFor("nope")).toThrow();
  });
});

describe("parseManifest", () => {
  it("normalizes a valid manifest", () => {
    expect(parseManifest(validManifest)).toEqual({
      version: "0.1.10",
      url: validManifest.url,
      sha256: "a".repeat(64),
      notes: "Perbaikan kecil",
      pubDate: "2026-12-22T00:00:00Z",
    });
  });

  it("rejects APKs hosted anywhere other than this repo's releases", () => {
    expect(() =>
      parseManifest({ ...validManifest, url: "https://evil.example/app.apk" }),
    ).toThrow();
    expect(() =>
      parseManifest({
        ...validManifest,
        url: "https://github.com/someone/else/releases/download/v1/app.apk",
      }),
    ).toThrow();
    expect(() =>
      parseManifest({
        ...validManifest,
        url: "https://github.com/aqil2514/kantong-warna/releases/download/../../x/app.apk",
      }),
    ).toThrow();
  });

  it("rejects a missing checksum or version", () => {
    expect(() => parseManifest({ ...validManifest, sha256: "123" })).toThrow();
    expect(() =>
      parseManifest({ ...validManifest, version: "latest" }),
    ).toThrow();
    expect(() => parseManifest(null)).toThrow();
  });
});

describe("plainNotes", () => {
  it("strips headings, bold markers and list dashes", () => {
    expect(
      plainNotes("## v0.1.10\n\n### Baru\n\n- **Tetap** aman\n- lain"),
    ).toBe("v0.1.10\n\nBaru\n\n• Tetap aman\n• lain");
  });
});

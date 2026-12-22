// Pure helpers for the Android self-update flow (no native imports, so vitest can run them).

/** Every APK update must come from this repo's GitHub Releases. */
export const RELEASES_BASE_URL =
  "https://github.com/aqil2514/kantong-warna/releases";

/** Small JSON asset attached to every release by `.github/workflows/release-desktop.yml`.
 * `releases/latest` skips drafts, so a release is only offered once it is published. */
export const MANIFEST_URL = `${RELEASES_BASE_URL}/latest/download/latest-android.json`;

const APK_URL_PREFIX = `${RELEASES_BASE_URL}/download/`;

export type AndroidUpdateManifest = {
  version: string;
  url: string;
  sha256: string;
  notes: string | null;
  pubDate: string | null;
};

function parseVersion(version: string): number[] | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version.trim());
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Returns >0 when `a` is newer than `b`, <0 when older, 0 when equal or unparseable. */
export function compareVersions(a: string, b: string): number {
  const left = parseVersion(a);
  const right = parseVersion(b);
  if (!left || !right) return 0;
  for (let i = 0; i < 3; i++) {
    if (left[i] !== right[i]) return left[i] - right[i];
  }
  return 0;
}

export function isNewerVersion(candidate: string, installed: string): boolean {
  return compareVersions(candidate, installed) > 0;
}

/** Android versionCode derived from the semver tag (must only ever grow). */
export function versionCodeFor(version: string): number {
  const parts = parseVersion(version);
  if (!parts) throw new Error(`Versi tidak valid: ${version}`);
  const [major, minor, patch] = parts;
  if (minor > 999 || patch > 999)
    throw new Error(`Versi terlalu besar untuk versionCode: ${version}`);
  return major * 1_000_000 + minor * 1_000 + patch;
}

/** Validates the downloaded manifest. Anything unexpected is rejected rather than installed. */
export function parseManifest(raw: unknown): AndroidUpdateManifest {
  if (!raw || typeof raw !== "object")
    throw new Error("Data pembaruan tidak valid.");
  const data = raw as Record<string, unknown>;

  const version = typeof data.version === "string" ? data.version.trim() : "";
  if (!parseVersion(version))
    throw new Error("Versi pada data pembaruan tidak valid.");

  const url = typeof data.url === "string" ? data.url : "";
  if (
    !url.startsWith(APK_URL_PREFIX) ||
    !url.endsWith(".apk") ||
    url.includes("..")
  ) {
    throw new Error("Alamat unduhan pembaruan tidak dikenal.");
  }

  const sha256 =
    typeof data.sha256 === "string" ? data.sha256.trim().toLowerCase() : "";
  if (!/^[0-9a-f]{64}$/.test(sha256))
    throw new Error("Checksum pembaruan tidak valid.");

  return {
    version,
    url,
    sha256,
    notes:
      typeof data.notes === "string" && data.notes.trim()
        ? data.notes.trim()
        : null,
    pubDate: typeof data.pub_date === "string" ? data.pub_date : null,
  };
}

/** Release notes are Markdown (shared with desktop); show them as plain text. */
export function plainNotes(markdown: string): string {
  return markdown
    .split("\n")
    .map((line) =>
      line
        .replace(/^#+\s*/, "")
        .replace(/\*\*(.+?)\*\*/g, "$1")
        .replace(/^\s*[-*]\s+/, "• "),
    )
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

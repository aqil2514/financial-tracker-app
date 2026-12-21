// Usage: node apps/mobile/scripts/make-update-manifest.mjs <version> <apk-path> <apk-url> <out-json> [notes-file]
// Builds latest-android.json, the file installed apps read to learn about a new version.
// The app only accepts an APK URL under this repo's GitHub Releases and checks the SHA-256.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const [version, apkPath, url, outPath, notesPath] = process.argv.slice(2);
if (!version || !apkPath || !url || !outPath) {
  console.error("Usage: make-update-manifest.mjs <version> <apk-path> <apk-url> <out-json> [notes-file]");
  process.exit(1);
}

const sha256 = createHash("sha256").update(readFileSync(apkPath)).digest("hex");
const notes = notesPath && existsSync(notesPath) ? readFileSync(notesPath, "utf8").trim() : null;

const manifest = {
  version: version.replace(/^v/, ""),
  url,
  sha256,
  notes,
  pub_date: new Date().toISOString(),
};
writeFileSync(outPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(`${outPath}: ${manifest.version} sha256=${sha256}`);

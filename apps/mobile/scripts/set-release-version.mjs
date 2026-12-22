// Usage: node apps/mobile/scripts/set-release-version.mjs 0.1.10
// Writes the release version into app.json (expo.version + android.versionCode) for a CI build.
// versionCode must keep growing or Android refuses to install the update over the old app.
// Keep the formula in sync with versionCodeFor() in src/shared/app-update/version.ts (tested there).
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const version = (process.argv[2] ?? "").replace(/^v/, "");
const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
if (!match) {
  console.error(`Versi tidak valid: "${process.argv[2] ?? ""}" (contoh: 0.1.10)`);
  process.exit(1);
}
const [major, minor, patch] = match.slice(1).map(Number);
if (minor > 999 || patch > 999) {
  console.error(`Versi terlalu besar untuk versionCode: ${version}`);
  process.exit(1);
}
const versionCode = major * 1_000_000 + minor * 1_000 + patch;

const appJsonPath = fileURLToPath(new URL("../app.json", import.meta.url));
const appJson = JSON.parse(readFileSync(appJsonPath, "utf8"));
appJson.expo.version = version;
appJson.expo.android = { ...appJson.expo.android, versionCode };
writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2) + "\n");
console.log(`app.json: version ${version}, android.versionCode ${versionCode}`);

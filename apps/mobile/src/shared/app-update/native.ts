import Constants from "expo-constants";
import { Directory, File, Paths } from "expo-file-system";
import { startActivityAsync } from "expo-intent-launcher";
import { Linking, Platform } from "react-native";
import {
  isNewerVersion,
  MANIFEST_URL,
  parseManifest,
  type AndroidUpdateManifest,
} from "./version";

const APK_MIME_TYPE = "application/vnd.android.package-archive";
const ACTION_VIEW = "android.intent.action.VIEW";
const FLAG_GRANT_READ_URI_PERMISSION = 1;
const UPDATE_DIR = "app-update";
const APK_FILE_NAME = "kantong-warna-update.apk";

/** Version baked into this build (set from the release tag by the release workflow). */
export function getInstalledVersion(): string | null {
  return Constants.expoConfig?.version ?? null;
}

/** Self-update only makes sense for a sideloaded release build on Android. */
export function isSelfUpdateSupported(): boolean {
  return Platform.OS === "android" && !__DEV__;
}

/** Fetches the latest published release info. Returns null when this build is already current. */
export async function fetchAvailableUpdate(): Promise<AndroidUpdateManifest | null> {
  const installed = getInstalledVersion();
  if (!installed) throw new Error("Versi aplikasi terpasang tidak diketahui.");

  const response = await fetch(MANIFEST_URL, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  // 404 = the latest published release has no Android build yet.
  if (response.status === 404) return null;
  if (!response.ok)
    throw new Error(`Gagal memeriksa pembaruan (HTTP ${response.status}).`);

  const manifest = parseManifest(await response.json());
  return isNewerVersion(manifest.version, installed) ? manifest : null;
}

/** Removes an APK left over from an earlier update (it is only needed until it is installed). */
export function cleanUpDownloadedUpdate() {
  try {
    const dir = new Directory(Paths.cache, UPDATE_DIR);
    if (dir.exists) dir.delete();
  } catch (error) {
    console.warn("[app-update] gagal membersihkan unduhan lama:", error);
  }
}

export type DownloadProgress = { downloaded: number; total: number | null };

/** Downloads the APK, verifies its SHA-256 against the manifest, then hands it to Android's
 * package installer. Android itself asks for confirmation and refuses an APK signed with a
 * different key than the installed app, so nothing is installed silently. */
export async function downloadAndInstallUpdate(
  manifest: AndroidUpdateManifest,
  onProgress: (progress: DownloadProgress) => void,
): Promise<void> {
  const dir = new Directory(Paths.cache, UPDATE_DIR);
  dir.create({ idempotent: true, intermediates: true });
  const target = new File(dir, APK_FILE_NAME);

  const apk = await File.downloadFileAsync(manifest.url, target, {
    idempotent: true,
    onProgress: ({ bytesWritten, totalBytes }) =>
      onProgress({
        downloaded: bytesWritten,
        total: totalBytes > 0 ? totalBytes : null,
      }),
  });

  const digest = (await apk.digest("SHA-256")).toLowerCase();
  if (digest !== manifest.sha256) {
    apk.delete();
    throw new Error(
      "Berkas pembaruan rusak atau tidak cocok (checksum berbeda). Coba lagi nanti.",
    );
  }

  await startActivityAsync(ACTION_VIEW, {
    data: apk.contentUri,
    type: APK_MIME_TYPE,
    flags: FLAG_GRANT_READ_URI_PERMISSION,
  });
}

/** Fallback when the in-app installer can't be opened: download through the browser instead. */
export async function openUpdateInBrowser(manifest: AndroidUpdateManifest) {
  await Linking.openURL(manifest.url);
}

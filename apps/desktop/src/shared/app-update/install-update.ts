import { relaunch } from "@tauri-apps/plugin-process";
import type { Update } from "@tauri-apps/plugin-updater";

export type UpdateProgress = { downloaded: number; total: number | null };

/** Unduh + pasang update, lalu buka ulang aplikasi. Di Windows installer
 * (mode `passive`) menutup aplikasi sendiri; `relaunch` untuk platform lain. */
export async function installUpdate(
  update: Update,
  onProgress?: (progress: UpdateProgress) => void
): Promise<void> {
  let downloaded = 0;
  let total: number | null = null;

  await update.downloadAndInstall((event) => {
    if (event.event === "Started") {
      total = event.data.contentLength ?? null;
      onProgress?.({ downloaded, total });
    } else if (event.event === "Progress") {
      downloaded += event.data.chunkLength;
      onProgress?.({ downloaded, total });
    }
  });

  await relaunch();
}

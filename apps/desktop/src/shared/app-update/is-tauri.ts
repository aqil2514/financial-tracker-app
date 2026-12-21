/** True hanya saat berjalan di dalam jendela Tauri (bukan `next dev` di browser). */
export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

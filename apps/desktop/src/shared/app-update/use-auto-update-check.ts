"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { check } from "@tauri-apps/plugin-updater";

import { installUpdate } from "./install-update";
import { isTauri } from "./is-tauri";

/** Cek update sekali saat aplikasi dibuka (hanya build produksi di dalam
 * Tauri). Best-effort: gagal koneksi dsb. diabaikan diam-diam. Kalau ada
 * versi baru, tampilkan toast dengan tombol "Perbarui" — tidak pernah
 * memasang tanpa persetujuan user. */
export function useAutoUpdateCheck() {
  const hasCheckedRef = useRef(false);

  useEffect(() => {
    if (hasCheckedRef.current || process.env.NODE_ENV !== "production" || !isTauri()) return;
    hasCheckedRef.current = true;

    (async () => {
      try {
        const update = await check();
        if (!update) return;

        toast(`Versi ${update.version} tersedia`, {
          description: "Pasang pembaruan sekarang? Aplikasi akan dibuka ulang.",
          duration: Infinity,
          action: {
            label: "Perbarui",
            onClick: () => {
              const id = toast.loading("Mengunduh pembaruan...");
              installUpdate(update).catch((error) => {
                toast.error("Gagal memasang pembaruan", {
                  id,
                  description: error instanceof Error ? error.message : String(error),
                });
              });
            },
          },
        });
      } catch (error) {
        console.error("[useAutoUpdateCheck] gagal cek pembaruan:", error);
      }
    })();
  }, []);
}

"use client";

import { useCallback, useState } from "react";
import { check, type Update } from "@tauri-apps/plugin-updater";

import { installUpdate, type UpdateProgress } from "./install-update";
import { isTauri } from "./is-tauri";

export type AppUpdateState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "up-to-date" }
  | { status: "available"; update: Update }
  | { status: "downloading"; progress: UpdateProgress }
  | { status: "error"; message: string };

/** Cek + pasang update aplikasi (dipakai tombol di Pengaturan). */
export function useAppUpdate() {
  const [state, setState] = useState<AppUpdateState>({ status: "idle" });

  const checkNow = useCallback(async () => {
    if (!isTauri()) {
      setState({ status: "error", message: "Pembaruan hanya tersedia di aplikasi desktop." });
      return;
    }
    setState({ status: "checking" });
    try {
      const update = await check();
      setState(update ? { status: "available", update } : { status: "up-to-date" });
    } catch (error) {
      setState({ status: "error", message: error instanceof Error ? error.message : String(error) });
    }
  }, []);

  const install = useCallback(async () => {
    if (state.status !== "available") return;
    const { update } = state;
    setState({ status: "downloading", progress: { downloaded: 0, total: null } });
    try {
      await installUpdate(update, (progress) => setState({ status: "downloading", progress }));
    } catch (error) {
      setState({ status: "error", message: error instanceof Error ? error.message : String(error) });
    }
  }, [state]);

  return { state, checkNow, install };
}

"use client";

import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";

import { Button } from "@/components/ui/button";
import { isTauri } from "@/shared/app-update/is-tauri";
import { useAppUpdate } from "@/shared/app-update/use-app-update";
import { SectionCard } from "../section-card";

function formatMegabytes(bytes: number) {
  return (bytes / (1024 * 1024)).toFixed(1);
}

/** Versi aplikasi + tombol cek/pasang pembaruan. Logic di `useAppUpdate`. */
export function AppUpdateSection() {
  const { state, checkNow, install } = useAppUpdate();
  const [version, setVersion] = useState<string | null>(null);

  useEffect(() => {
    if (!isTauri()) return;
    getVersion().then(setVersion).catch(() => setVersion(null));
  }, []);

  const busy = state.status === "checking" || state.status === "downloading";

  return (
    <SectionCard title="Pembaruan aplikasi">
      <div className="bg-accent flex flex-wrap items-center gap-3 rounded-2xl p-4">
        <div className="min-w-40 flex-1">
          <p className="text-xl font-bold">Versi {version ?? "-"}</p>
          <p role="status" className={state.status === "error" ? "text-destructive text-[13px]" : "text-muted-foreground text-[13px]"}>
            {state.status === "checking" && "Memeriksa..."}
            {state.status === "up-to-date" && "Sudah versi terbaru."}
            {state.status === "available" && `Versi ${state.update.version} tersedia.`}
            {state.status === "downloading" &&
              `Mengunduh... ${formatMegabytes(state.progress.downloaded)}${
                state.progress.total ? ` / ${formatMegabytes(state.progress.total)}` : ""
              } MB`}
            {state.status === "error" && state.message}
          </p>
        </div>
        <Button type="button" variant="outline" onClick={checkNow} disabled={busy}>
          Periksa pembaruan
        </Button>
        {state.status === "available" && (
          <Button type="button" onClick={install}>
            Pasang dan buka ulang
          </Button>
        )}
      </div>
      <p className="text-muted-foreground text-sm">
        Aplikasi mengecek pembaruan otomatis saat dibuka dan bertanya dulu sebelum memasangnya.
      </p>
    </SectionCard>
  );
}

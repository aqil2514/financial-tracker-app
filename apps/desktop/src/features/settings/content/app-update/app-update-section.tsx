"use client";

import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isTauri } from "@/shared/app-update/is-tauri";
import { useAppUpdate } from "@/shared/app-update/use-app-update";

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
    <Card>
      <CardHeader>
        <CardTitle>Pembaruan Aplikasi</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-muted-foreground text-sm">
          Versi terpasang: {version ?? "-"}. Aplikasi mengecek pembaruan otomatis saat dibuka dan
          menanyakan dulu sebelum memasangnya.
        </p>

        {state.status === "up-to-date" && <p className="text-sm">Sudah versi terbaru.</p>}
        {state.status === "available" && (
          <p className="text-sm">Versi {state.update.version} tersedia.</p>
        )}
        {state.status === "downloading" && (
          <p className="text-sm">
            Mengunduh... {formatMegabytes(state.progress.downloaded)}
            {state.progress.total ? ` / ${formatMegabytes(state.progress.total)}` : ""} MB
          </p>
        )}
        {state.status === "error" && <p className="text-destructive text-sm">{state.message}</p>}

        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={checkNow} disabled={busy}>
            {state.status === "checking" ? "Memeriksa..." : "Periksa Pembaruan"}
          </Button>
          {state.status === "available" && (
            <Button type="button" size="sm" onClick={install}>
              Pasang dan Buka Ulang
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

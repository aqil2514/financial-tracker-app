"use client";

import type { ReactNode } from "react";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { SecretField } from "../secret-field";
import { SectionCard } from "../section-card";
import { RejectedList } from "./rejected-list";
import { useCloudSyncForm } from "./use-cloud-sync-form";

/**
 * Kredensial + toggle untuk cloud sync (lihat
 * apps/desktop/docs/todos/plan/mcp-server-cloud-mirror.md) — URL Worker
 * dan token ditempel manual dari hasil setup `wrangler` sendiri. Toggle
 * EKSPLISIT (bukan implisit dari kelengkapan field) karena begitu
 * tersimpan ON, push on-write langsung mulai mengirim data ke internet.
 * Logic ada di `useCloudSyncForm` — komponen ini murni render.
 */
export function CloudSyncSection() {
  const {
    enabled,
    setEnabled,
    isDirty,
    isConfigured,
    workerUrl,
    setWorkerUrl,
    token,
    setToken,
    isLoading,
    canTest,
    canEnable,
    canBackfill,
    isSaving,
    testState,
    backfillState,
    handleSave,
    handleTestConnection,
    handleBackfill,
  } = useCloudSyncForm();

  return (
    <>
      <SectionCard
        title="Cloud sync"
        action={
          <label className={cn("flex items-center gap-2 text-sm font-bold", enabled ? "text-income" : "text-muted-foreground")}>
            <Switch
              aria-label="Aktifkan cloud sync"
              checked={enabled}
              onCheckedChange={setEnabled}
              disabled={isLoading || (!canEnable && !enabled)}
            />
            {enabled ? "Aktif" : "Nonaktif"}
          </label>
        }
      >
        <p className="text-muted-foreground text-sm">
          Kirim data ke Worker Cloudflare pribadi supaya bisa dikelola dari HP lewat asisten AI. Worker dari{" "}
          <code>apps/worker</code> harus sudah Anda deploy sendiri.
        </p>

        <Step number={1} title="Hubungkan ke Worker" done={isConfigured}>
          <SecretField
            label="URL Worker"
            placeholder="https://financial-app-worker.example.workers.dev"
            value={workerUrl}
            onChange={setWorkerUrl}
            disabled={isLoading}
            hint={<>Muncul di output <code>wrangler deploy</code>, atau di dashboard Cloudflare.</>}
          />
          <SecretField
            label="Token"
            secret
            value={token}
            onChange={setToken}
            disabled={isLoading}
            hint={<>Sama persis dengan secret <code>PC_SYNC_TOKEN</code> di Worker.</>}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleSave} disabled={isLoading || isSaving}>
              {isSaving ? "Menyimpan..." : "Simpan"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleTestConnection}
              disabled={!canTest || testState.status === "testing"}
            >
              {testState.status === "testing" ? "Menguji..." : "Tes koneksi"}
            </Button>
          </div>
          {isDirty && <p className="text-muted-foreground text-[13px]">Ada perubahan yang belum disimpan.</p>}
          {testState.status === "success" && (
            <p role="status" className="text-income text-sm font-bold">Berhasil terhubung ke Worker.</p>
          )}
          {testState.status === "error" && (
            <p role="status" className="text-destructive text-sm">Gagal terhubung. Periksa URL dan token.</p>
          )}
        </Step>

        <Step number={2} title="Kirim data yang sudah ada">
          <p className="text-muted-foreground text-sm">
            Perlu dijalankan minimal sekali, supaya transaksi baru yang memakai akun atau kategori lama tidak ditolak.
            Lampiran foto diunggah ulang setiap kali tombol ditekan.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" onClick={handleBackfill} disabled={!canBackfill}>
              {backfillState.status === "running" ? "Mengirim..." : "Sync semua data sekarang"}
            </Button>
            <p role="status" className="text-muted-foreground text-[13px]">
              {backfillState.status === "running" &&
                backfillState.progress &&
                `${backfillState.progress.table}: ${backfillState.progress.done}/${backfillState.progress.total}`}
              {backfillState.status === "done" &&
                `Selesai: ${backfillState.summary.pushed} terkirim, ${backfillState.summary.rejected} ditolak, ${backfillState.summary.failed} gagal`}
            </p>
          </div>
          {backfillState.status === "error" && (
            <p className="text-destructive text-sm">Gagal menjalankan sync. Periksa URL dan token.</p>
          )}
        </Step>
      </SectionCard>
      <RejectedList />
    </>
  );
}

function Step({ number, title, done, children }: { number: number; title: string; done?: boolean; children: ReactNode }) {
  return (
    <div className="flex gap-3 border-t pt-4">
      <span
        aria-hidden
        className={cn(
          "text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-full font-extrabold",
          done ? "bg-income" : "bg-primary"
        )}
      >
        {done ? <Check className="size-4" /> : number}
      </span>
      <div className="min-w-0 flex-1 space-y-3">
        <h3 className="leading-8 font-bold">{title}</h3>
        {children}
      </div>
    </div>
  );
}

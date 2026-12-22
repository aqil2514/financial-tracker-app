"use client";

import { FolderOpen, RotateCcw } from "lucide-react";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SectionCard } from "../section-card";
import { useAttachmentFolderSetting } from "./use-attachment-folder-setting";

/**
 * Pengaturan folder tempat file lampiran foto transaksi disimpan.
 * Kosong (null di database) berarti pakai folder default di app data dir.
 * Logic ada di `useAttachmentFolderSetting` — komponen ini murni render.
 */
export function AttachmentFolderSection() {
  const { folder, activeFolder, isSaving, handlePickFolder, handleReset } = useAttachmentFolderSetting();

  async function handleReveal() {
    if (!activeFolder) return;
    try {
      await revealItemInDir(activeFolder);
    } catch {
      // Folder default baru ada setelah lampiran pertama disimpan.
      toast.error("Folder belum bisa dibuka. Folder dibuat saat lampiran pertama disimpan.");
    }
  }

  return (
    <SectionCard title="Folder lampiran foto">
      <p className="text-muted-foreground text-sm">Tempat menyimpan foto yang dilampirkan ke transaksi.</p>
      <div className="bg-muted flex items-center gap-2 rounded-xl px-4 py-3">
        <p className="min-w-0 flex-1 text-sm break-all">{activeFolder ?? "Memuat..."}</p>
        {!folder && <Badge variant="secondary">Default</Badge>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={handlePickFolder} disabled={isSaving}>
          Pilih folder lain
        </Button>
        <Button type="button" variant="outline" onClick={handleReveal} disabled={!activeFolder}>
          <FolderOpen />
          Buka folder
        </Button>
        {folder && (
          <Button type="button" variant="ghost" onClick={handleReset} disabled={isSaving}>
            <RotateCcw />
            Pakai default
          </Button>
        )}
      </div>
      <p className="text-muted-foreground text-[13px]">
        Mengubah folder tidak memindahkan lampiran yang sudah ada, hanya berlaku untuk lampiran baru.
      </p>
    </SectionCard>
  );
}

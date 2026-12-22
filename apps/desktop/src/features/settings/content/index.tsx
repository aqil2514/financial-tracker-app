"use client";

import { useSyncExternalStore } from "react";
import { parseAsStringEnum, useQueryState } from "nuqs";

import { cn } from "@/lib/utils";
import { AiAssistantSection } from "./ai-assistant/ai-assistant-section";
import { AppUpdateSection } from "./app-update/app-update-section";
import { AttachmentFolderSection } from "./attachment-folder/attachment-folder-section";
import { CloudSyncSection } from "./cloud-sync/cloud-sync-section";
import { ImportDataSection } from "./import-data/import-data-section";

const TABS = [
  { value: "app", label: "Aplikasi" },
  { value: "sync", label: "Cloud sync" },
  { value: "ai", label: "Asisten AI" },
  { value: "data", label: "Data" },
] as const;

type Tab = (typeof TABS)[number]["value"];

const subscribeNever = () => () => {};

export function SettingsContent() {
  // Hanya dirender di klien. Kalau ikut HTML dari server, bagian ini baru
  // dihidrasi setelah cache query terisi (cloud sync sudah dibaca di layout),
  // lalu atribut seperti `disabled` dari server tertinggal dan isian terkunci.
  const isClient = useSyncExternalStore(subscribeNever, () => true, () => false);
  return isClient ? <SettingsTabs /> : null;
}

function SettingsTabs() {
  const [tab, setTab] = useQueryState("tab", parseAsStringEnum<Tab>(TABS.map((t) => t.value)).withDefault("app"));

  // Semua bagian tetap terpasang dan hanya disembunyikan, supaya isian yang
  // belum disimpan dan proses sync yang sedang jalan tidak hilang saat pindah.
  const panel = (value: Tab) => ({ className: "space-y-3.5", hidden: tab !== value });

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6">
      <nav aria-label="Bagian pengaturan" className="flex flex-wrap gap-1 md:w-52 md:shrink-0 md:flex-col">
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-current={tab === item.value ? "page" : undefined}
            onClick={() => setTab(item.value)}
            className={cn(
              "focus-visible:ring-ring/50 min-h-11 rounded-xl px-4 text-left text-sm font-bold outline-none focus-visible:ring-3",
              tab === item.value ? "bg-card" : "text-muted-foreground hover:bg-card/60"
            )}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <div className="min-w-0 flex-1">
        <div {...panel("app")}>
          <AppUpdateSection />
          <AttachmentFolderSection />
        </div>
        <div {...panel("sync")}>
          <CloudSyncSection />
        </div>
        <div {...panel("ai")}>
          <AiAssistantSection />
        </div>
        <div {...panel("data")}>
          <ImportDataSection />
        </div>
      </div>
    </div>
  );
}

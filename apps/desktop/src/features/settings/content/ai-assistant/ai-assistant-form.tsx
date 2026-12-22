"use client";

import { Button } from "@/components/ui/button";
import { SecretField } from "../secret-field";
import { useAiAssistantForm } from "./use-ai-assistant-form";

/**
 * URL + token apps/mcp-server utk ditempel ke client MCP (Claude
 * Desktop/Web, dll) saat setup koneksi. PC TIDAK PERNAH memanggil
 * mcp-server (beda dari CloudSyncSection yg PC panggil Worker langsung)
 * — form ini murni simpan+tampilkan, makanya tidak ada toggle/tes
 * koneksi. Logic ada di `useAiAssistantForm`, komponen ini murni
 * render.
 */
export function AiAssistantForm() {
  const { serverUrl, setServerUrl, token, setToken, isLoading, isSaving, handleSave } = useAiAssistantForm();

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">
        Kelola data keuangan dari HP lewat asisten AI yang mendukung MCP. Simpan dua nilai ini di sini, lalu tempel ke
        aplikasi asisten saat menghubungkannya.
      </p>
      <SecretField
        label="URL server MCP"
        placeholder="https://financial-app-mcp.example.vercel.app"
        value={serverUrl}
        onChange={setServerUrl}
        disabled={isLoading}
        hint={<>Alamat hasil deploy <code>apps/mcp-server</code> di Vercel.</>}
      />
      <SecretField
        label="Token"
        secret
        value={token}
        onChange={setToken}
        disabled={isLoading}
        hint={<>Sama persis dengan secret <code>MCP_SYNC_TOKEN</code> di Worker.</>}
      />
      <Button onClick={handleSave} disabled={isLoading || isSaving}>
        {isSaving ? "Menyimpan..." : "Simpan"}
      </Button>
    </div>
  );
}

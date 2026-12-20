"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { PLATFORMS, type Platform } from "@/lib/links";

function detect(): Platform["id"] | null {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return "android";
  if (/Windows/i.test(ua)) return "windows";
  if (/Mac OS X|Macintosh/i.test(ua)) return "macos";
  if (/Linux/i.test(ua)) return "linux";
  return null;
}

/**
 * Tombol unduh utama di hero. Saat build (HTML statis) labelnya "Unduh gratis"
 * dan menuju bagian #unduh; setelah halaman terbuka, label menyesuaikan sistem
 * operasi pengunjung. Platform yang belum ada di Releases (Android) tetap ke #unduh.
 */
export function HeroDownloadButton() {
  const [platform, setPlatform] = useState<Platform | null>(null);

  useEffect(() => {
    const id = detect();
    setPlatform(PLATFORMS.find((p) => p.id === id) ?? null);
  }, []);

  const ready = platform?.href;
  return (
    <a
      href={ready ? platform.href! : "#unduh"}
      {...(ready ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="inline-flex items-center justify-center gap-2 rounded-full bg-coral px-6 py-3.5 font-bold text-white transition hover:brightness-105"
    >
      <Download className="size-[18px]" />
      {ready ? `Unduh untuk ${platform.name}` : "Unduh gratis"}
    </a>
  );
}

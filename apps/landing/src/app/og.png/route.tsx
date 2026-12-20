import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

// Gambar pratinjau tautan (WhatsApp, LinkedIn, dll.). Dibuat sebagai route
// berakhiran .png supaya hasil static export punya ekstensi dan tipe yang benar.
export const dynamic = "force-static";

export function GET() {
  const icon = readFileSync(join(process.cwd(), "src/app/icon.png"), "base64");
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#2e2b5f",
          color: "#fff",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 108,
              height: 108,
              borderRadius: 34,
              background: "#fff",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`data:image/png;base64,${icon}`} width={84} height={84} alt="" />
          </div>
          <div style={{ fontSize: 52 }}>{SITE_NAME}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 68, lineHeight: 1.15 }}>Aplikasi pencatat keuangan pribadi</div>
          <div style={{ fontSize: 34, opacity: 0.8 }}>Gratis, open source, data di perangkatmu sendiri</div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          {["#3fa9f5", "#7c5cff", "#ff7a59", "#22b88f", "#ffbe2e"].map((color) => (
            <div key={color} style={{ width: 190, height: 36, borderRadius: 18, background: color }} />
          ))}
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}

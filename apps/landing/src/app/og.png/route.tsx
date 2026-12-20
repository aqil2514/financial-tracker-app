import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

// Gambar pratinjau tautan (WhatsApp, LinkedIn, dll.). Dibuat sebagai route
// berakhiran .png supaya hasil static export punya ekstensi dan tipe yang benar.
export const dynamic = "force-static";

export function GET() {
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
              background: "linear-gradient(135deg, #ff7a59, #7c5cff)",
            }}
          >
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 17h3v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a3.16 3.16 0 0 0 2-2h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-1a5 5 0 0 0-2-4V3a4 4 0 0 0-3.2 1.6l-.3.4H11a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1z" />
              <path d="M16 10h.01" />
              <path d="M2 8v1a2 2 0 0 0 2 2h1" />
            </svg>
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

import type { NextConfig } from "next";

// Landing page statis: `next build` menghasilkan folder `out/` (HTML/CSS/JS
// biasa) yang bisa di-host di mana saja (Vercel, Cloudflare Pages, GitHub Pages).
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;

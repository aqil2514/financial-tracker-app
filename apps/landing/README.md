# Financial App — Landing page

Halaman perkenalan Financial App untuk umum: fitur, cara sinkron, asisten AI lewat MCP, dan tautan unduh. Tampilannya mengikuti tema "Kantong Warna" yang sama dengan `apps/desktop` dan `apps/mobile` (arah desain "Kantong Ceria", mockup di `/mnt/project-files/financial-app/landing/A-kantong-ceria-*.png`).

Dibangun dengan Next.js (App Router) + Tailwind CSS v4 sebagai **situs statis** (`output: "export"`): tidak ada server, tidak ada API, tidak ada data pengguna. Semua angka di pratinjau aplikasi adalah data karangan.

## Menjalankan

Dari root monorepo:

```bash
npm install
npm run dev:landing      # http://localhost:3000
npm run build:landing    # hasil statis di apps/landing/out/
```

## Struktur

- `src/app/page.tsx` — seluruh bagian halaman (nav, hero, fitur, utang-piutang, sinkron, asisten AI, Retailku, unduh, footer).
- `src/components/app-preview.tsx` — pratinjau layar Beranda versi desktop dan HP, digambar ulang dengan HTML (bukan screenshot).
- `src/components/download-button.tsx` — tombol unduh di hero yang menyesuaikan sistem operasi pengunjung setelah halaman terbuka.
- `src/lib/links.ts` — alamat repo, GitHub Releases, dan daftar platform unduhan.

## Tautan unduh

Tombol unduh desktop (Windows, macOS, Linux) menuju halaman rilis terbaru di GitHub Releases, bukan ke nama berkas langsung, karena nama berkas ikut berubah tiap versi.

Android ditandai **Segera** karena APK saat ini hanya dibangun sebagai artifact GitHub Actions dan belum dilampirkan ke GitHub Releases. Setelah APK ikut dirilis, ubah `href` Android di `src/lib/links.ts` menjadi `RELEASES_URL`.

## Deploy (belum disiapkan)

Belum ada proyek hosting untuk landing ini. Untuk Vercel, buat proyek baru dari repo ini dengan pengaturan:

- Root Directory: `apps/landing`
- Framework Preset: Next.js (build `npm run build`, output `out` dikenali otomatis untuk static export)
- Tidak butuh environment variable.

Karena hasilnya HTML statis biasa, folder `out/` juga bisa di-host di Cloudflare Pages atau GitHub Pages.

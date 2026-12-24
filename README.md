# Kantong Warna

Aplikasi pencatat keuangan pribadi gratis dan open source untuk Windows, macOS, Linux, dan Android. Data tersimpan di perangkatmu sendiri.

[Situs](https://kantong-warna.vercel.app) · [Unduh rilis terbaru](https://github.com/aqil2514/kantong-warna/releases/latest)

## Fitur

- Catat pemasukan, pengeluaran, dan transfer antar akun, lengkap dengan kategori, label, dan foto struk.
- Utang-piutang per orang, investasi, valas, dan dana titipan.
- Laporan arus kas dan pengeluaran per kategori.
- Sinkronisasi antar perangkat lewat server milikmu sendiri (opsional).
- Tanya atau catat transaksi lewat asisten AI (opsional, lewat MCP).

Ketersediaan fitur di desktop dan Android belum sepenuhnya sama.

## Isi repo

Repo ini monorepo dengan npm workspaces.

| Folder | Isi | Teknologi |
| --- | --- | --- |
| [`apps/desktop`](apps/desktop) | Aplikasi desktop | Tauri, Next.js, SQLite |
| [`apps/mobile`](apps/mobile) | Aplikasi Android | Expo, React Native, SQLite |
| [`apps/worker`](apps/worker) | Server sinkronisasi | Cloudflare Workers, Hono, D1, R2 |
| [`apps/mcp-server`](apps/mcp-server) | Server MCP untuk asisten AI | Next.js |
| [`apps/landing`](apps/landing) | Situs perkenalan | Next.js (statis) |

## Menjalankan dari kode

Yang dibutuhkan: Node.js 22 atau lebih baru. Aplikasi desktop juga butuh Rust dan [prasyarat Tauri](https://tauri.app/start/prerequisites/). Aplikasi Android butuh JDK 17 dan Android SDK.

```bash
npm install
npm run dev:desktop     # aplikasi desktop
npm run dev:landing     # situs, di http://localhost:3000
```

Aplikasi Android memakai modul native sehingga tidak bisa dijalankan di Expo Go. Lihat [README mobile](apps/mobile/README.md).

Test: `npm run test:desktop`, `npm run test:mobile`, `npm run test:worker` (butuh Node 22.13 ke atas), dan `npm run test:mcp`.

## Sinkronisasi dan asisten AI (opsional)

Aplikasi bisa dipakai penuh tanpa bagian ini.

### Server sinkronisasi (Cloudflare)

1. Buat database D1 dan bucket R2 di akun Cloudflare-mu, lalu ganti `database_id` (dan nama, bila berbeda) di [`apps/worker/wrangler.toml`](apps/worker/wrangler.toml).
2. Jalankan berkas SQL di [`apps/worker/schema`](apps/worker/schema) ke database itu secara berurutan dengan `wrangler d1 execute <nama-database> --remote --file=<berkas>`.
3. Buat dua token acak, lalu simpan sebagai secret dengan `wrangler secret put PC_SYNC_TOKEN` (untuk aplikasi) dan `wrangler secret put MCP_SYNC_TOKEN` (untuk server MCP).
4. Deploy dengan `npm run deploy:worker`.
5. Isi alamat Worker dan token di Pengaturan aplikasi.

### Server MCP

Deploy `apps/mcp-server` (misalnya ke Vercel) dengan environment variable `WORKER_URL` (alamat Worker) dan `APP_URL` (alamat server MCP itu sendiri). Endpoint MCP ada di `/api/mcp`.

## Rilis

- Desktop: push tag `v*`. GitHub Actions membangun installer dan membuat rilis berstatus draft. Catatan rilis diambil dari `apps/desktop/docs/release/<tag>.md`.
- Android: jalankan workflow "Build Mobile APK (Release)", lalu lampirkan APK-nya ke draft rilis sebelum dipublikasikan.

## Lisensi

[MIT](LICENSE) © Muhamad Aqil Maulana

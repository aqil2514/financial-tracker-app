# Rilis desktop dan auto update

Rilis desktop dibangun oleh workflow `.github/workflows/release-desktop.yml` setiap ada tag `v*`. Aplikasi memakai auto update bawaan Tauri (`tauri-plugin-updater`) yang membaca `latest.json` dari GitHub Releases, jadi tanpa server dan tanpa biaya.

## Cara kerja

- Saat dibuka (build produksi saja), aplikasi mengecek `https://github.com/aqil2514/kantong-warna/releases/latest/download/latest.json`. Kalau ada versi lebih baru, muncul toast dengan tombol "Perbarui". Aplikasi tidak pernah memasang tanpa persetujuan user. Pengecekan manual ada di Pengaturan → Pembaruan Aplikasi.
- `releases/latest` mengabaikan rilis draft, jadi update baru terlihat user setelah rilis di GitHub DIPUBLIKASIKAN (bukan draft).
- Setiap paket update ditandatangani. Kunci publik ada di `src-tauri/tauri.conf.json` (`plugins.updater.pubkey`); kunci privat dipakai workflow lewat secret.
- Versi aplikasi diambil dari tag: langkah "Set app version from tag" di workflow menimpa `version` di `tauri.conf.json` saat build. Nilai di repo tidak perlu dinaikkan manual.

## Kunci penanda tangan

- Kunci privat ada di `internal/kantong-warna.key` (folder `internal` diabaikan git) dan disalin ke secret GitHub `TAURI_SIGNING_PRIVATE_KEY`. Kunci ini dibuat tanpa password, jadi `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` tidak diisi.
- **Jangan hilangkan dan jangan ganti kunci ini.** Kalau kunci privat hilang atau diganti, aplikasi yang sudah terpasang menolak semua update berikutnya dan user harus memasang ulang secara manual.
- Simpan cadangan `internal/kantong-warna.key` di tempat aman. Jangan pernah di-commit atau dibagikan.

## Langkah rilis

1. Tulis catatan rilis di `docs/release/vX.Y.Z.md`.
2. Push tag `vX.Y.Z`. Workflow membuat rilis draft berisi installer, berkas `.sig`, dan `latest.json`, ditambah APK Android dan `latest-android.json` (lihat `apps/mobile/docs/rules/release-android.md`).
3. Cek draft, lalu publikasikan. Setelah itu aplikasi desktop dan Android yang terpasang mendeteksi versi baru.

Job macOS kadang tidak mendapat runner GitHub dan dibatalkan setelah 15 menit. Workflow `.github/workflows/release-retry.yml` menjalankan ulang job seperti itu, paling banyak sampai percobaan ketiga. Sebelum publikasi, pastikan `latest.json` di draft sudah memuat entri `darwin`; tanpa itu pengguna macOS tidak mendapat update. Kalau belum, jalankan `gh run rerun <run-id> --failed`.

## Batasan

- Hanya versi yang sudah membawa plugin updater (mulai v0.1.9) yang bisa update otomatis. Versi sebelumnya harus dipasang manual satu kali.
- Rilis pertama yang membawa updater (v0.1.9) belum bisa menguji alur update sungguhan; uji alur ini saat merilis versi berikutnya.

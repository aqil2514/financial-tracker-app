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
2. Jalankan workflow "Build Mobile APK (Release)" lalu lampirkan `Kantong.Warna_android.apk` ke rilis (APK tidak ikut auto update).
3. Push tag `vX.Y.Z`. Workflow membuat rilis draft berisi installer, berkas `.sig`, dan `latest.json`.
4. Cek draft, lalu publikasikan. Setelah itu aplikasi yang terpasang mendeteksi versi baru.

## Batasan

- Hanya versi yang sudah membawa plugin updater (mulai v0.1.9) yang bisa update otomatis. Versi sebelumnya harus dipasang manual satu kali.
- Rilis pertama yang membawa updater (v0.1.9) belum bisa menguji alur update sungguhan; uji alur ini saat merilis versi berikutnya.

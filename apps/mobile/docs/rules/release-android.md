# Rilis Android dan auto update

APK Android dibangun oleh workflow `.github/workflows/release-desktop.yml` (job `android`) setiap ada tag `v*`, bersamaan dengan rilis desktop. APK dan `latest-android.json` dilampirkan otomatis ke rilis draft yang sama. Tanpa server dan tanpa biaya.

## Cara kerja di HP

- Saat dibuka (APK rilis saja, bukan Expo Go atau dev build), aplikasi membaca `https://github.com/aqil2514/kantong-warna/releases/latest/download/latest-android.json`. Kalau versinya lebih baru dari versi terpasang, muncul dialog "Versi X tersedia" dengan pilihan Nanti / Perbarui.
- Perbarui membuka Settings, mengunduh APK dengan progres, mencocokkan SHA-256 dengan `latest-android.json`, lalu membuka layar pemasangan Android. Pengguna tetap menekan "Pasang" sendiri; Android tidak mengizinkan aplikasi memasang diri tanpa konfirmasi.
- Pertama kali, Android meminta izin "Instal aplikasi tidak dikenal" untuk Kantong Warna. Setelah diizinkan sekali, update berikutnya langsung ke layar Pasang.
- Pengecekan manual dan status unduhan ada di Settings → Pembaruan aplikasi. Menu Lainnya menandai Settings dengan "Versi X tersedia".
- Kalau unduhan atau installer gagal, ada pilihan "Unduh lewat browser" sebagai cadangan.
- `releases/latest` mengabaikan rilis draft, jadi HP baru melihat versi baru setelah rilis di GitHub DIPUBLIKASIKAN.
- Aplikasi hanya menerima APK dari `https://github.com/aqil2514/kantong-warna/releases/download/...` (dicek di `src/shared/app-update/version.ts`).

## Versi

- Versi aplikasi diambil dari tag: `scripts/set-release-version.mjs` menimpa `expo.version` dan `android.versionCode` di `app.json` saat build. Nilai di repo tidak perlu dinaikkan manual.
- `versionCode = major × 1.000.000 + minor × 1.000 + patch` (v0.1.10 → 1010). Android menolak memasang APK dengan versionCode lebih kecil dari yang terpasang, jadi rumus ini tidak boleh diubah ke arah yang menghasilkan angka lebih kecil.

## Kunci penanda tangan APK

Android hanya mau memasang update di atas aplikasi lama kalau kedua APK ditandatangani kunci yang sama. Kalau kuncinya beda, pemasangan ditolak dan aplikasi lama harus dicopot dulu (data lokal ikut hilang, kecuali sudah tersinkron ke cloud).

- Tanpa secret, APK ditandatangani kunci debug bawaan template Expo, sama seperti semua APK sebelum fitur ini. Update tetap bisa dipasang di atas APK lama, tapi kunci ini publik: siapa pun bisa membuat APK lain yang dianggap "versi" Kantong Warna.
- Dengan secret, APK ditandatangani kunci milik sendiri (plugin `plugins/with-release-signing.js`, dibaca dari env saat Gradle build, tidak ada rahasia yang ditulis ke proyek).
- **Pindah dari kunci debug ke kunci sendiri butuh copot-pasang ulang satu kali.** Pastikan data sudah tersinkron ke cloud (Settings → Sync sekarang) sebelum mencopot aplikasi lama.
- **Jangan hilangkan dan jangan ganti kunci sendiri setelah dipakai.** Simpan cadangan file `.jks` dan password-nya di tempat aman, jangan pernah di-commit.

Membuat kunci (sekali saja, di komputer sendiri, butuh JDK):

```bash
keytool -genkeypair -v -keystore kantong-warna-release.jks -alias kantong-warna -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 kantong-warna-release.jks > kantong-warna-release.jks.b64   # macOS: base64 -i kantong-warna-release.jks
```

Secret GitHub yang dibaca workflow (Settings → Secrets and variables → Actions):

- `ANDROID_KEYSTORE_BASE64`: isi file `.b64`
- `ANDROID_KEYSTORE_PASSWORD`: password keystore
- `ANDROID_KEY_ALIAS`: `kantong-warna` (atau alias yang dipakai saat membuat)
- `ANDROID_KEY_PASSWORD`: password kunci (biasanya sama dengan password keystore)

Workflow manual "Build Mobile APK (Release)" memakai secret yang sama, jadi APK uji coba juga bisa dipasang di atas versi rilis.

## Langkah rilis

1. Tulis catatan rilis di `apps/desktop/docs/release/vX.Y.Z.md` (dipakai desktop dan Android).
2. Push tag `vX.Y.Z`. Workflow membuat rilis draft berisi installer desktop, APK `Kantong.Warna_android.apk`, dan `latest-android.json`.
3. Cek draft, lalu publikasikan. Setelah itu HP yang memasang APK versi ini atau lebih baru akan ditawari update.

## Batasan

- Hanya APK yang sudah membawa fitur ini yang bisa update sendiri. APK yang terpasang sebelumnya harus dipasang manual satu kali.
- Alur update sungguhan baru bisa diuji di HP mulai rilis kedua yang membawa fitur ini.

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

## Serah terima: membuat dan memasang kunci sendiri (Windows)

Kunci dibuat di komputer sendiri, bukan di CI atau chat, karena file `.jks` dan password-nya tidak boleh lewat tempat lain.

1. Pastikan `keytool` ada. Ia ikut JDK; kalau Android Studio terpasang, ada di `C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe`. Buka PowerShell di folder yang aman (bukan di dalam repo), lalu jalankan:

```powershell
& "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -genkeypair -v -keystore kantong-warna-release.jks -alias kantong-warna -keyalg RSA -keysize 4096 -validity 10000
```

   Isi password (simpan baik-baik) dan data nama sesukanya. Keystore baru berformat PKCS12, jadi password kunci sama dengan password keystore.

2. Ubah file kunci jadi teks base64:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path .\kantong-warna-release.jks))) | Set-Content -NoNewline kantong-warna-release.jks.b64
```

3. Di GitHub, buka repo `aqil2514/kantong-warna` → Settings → Secrets and variables → Actions → New repository secret, lalu buat empat secret ini:

   - `ANDROID_KEYSTORE_BASE64`: seluruh isi `kantong-warna-release.jks.b64`
   - `ANDROID_KEYSTORE_PASSWORD`: password dari langkah 1
   - `ANDROID_KEY_ALIAS`: `kantong-warna`
   - `ANDROID_KEY_PASSWORD`: password yang sama dengan langkah 1

4. Cadangkan `kantong-warna-release.jks` dan password-nya di dua tempat aman (misalnya password manager dan flashdisk). Hapus file `.b64` setelah secret tersimpan. Jangan pernah commit keduanya. Kalau kunci ini hilang, semua HP harus copot-pasang ulang lagi.

5. Pindah ke APK bertanda tangan kunci baru (sekali saja): di HP buka Settings → Sync sekarang dan pastikan tidak ada yang menunggu dikirim, copot Kantong Warna lama, pasang APK rilis pertama yang dibangun dengan kunci baru, isi lagi URL Worker dan token di Settings, lalu Sync sekarang untuk menarik data kembali. Sesudah itu update berikutnya lewat aplikasi.

Kalau secret `ANDROID_KEYSTORE_BASE64` nanti terhapus, workflow diam-diam kembali ke kunci debug (ada peringatan di log Actions) dan APK itu tidak bisa dipasang di atas versi berkunci sendiri. Jaga keempat secret tetap ada.

### Memakai ulang kunci rilis Retailku

Kunci rilis `apps/pos` Retailku (kalau secret-nya di repo multitenant-retail memang `ANDROID_KEY_BASE64`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`; belum dicek dari repo ini) bisa dipakai juga, asalkan file `.jks` aslinya dan password-nya masih ada: GitHub tidak bisa menampilkan isi secret yang sudah disimpan, jadi nilainya harus diambil dari file aslimu. Pemetaannya: `ANDROID_KEY_BASE64` → `ANDROID_KEYSTORE_BASE64`, alias → `ANDROID_KEY_ALIAS`, dan password → `ANDROID_KEYSTORE_PASSWORD` sekaligus `ANDROID_KEY_PASSWORD` (untuk keystore PKCS12 keduanya sama). Kunci terpisah per aplikasi tetap lebih rapi: kalau satu bocor, aplikasi lain tidak ikut terdampak.

Workflow manual "Build Mobile APK (Release)" memakai secret yang sama (kunci yang sama), tetapi tidak mengatur versionCode dari tag sehingga tetap 1. APK uji coba itu tidak bisa dipasang di atas versi rilis (Android menolak versionCode yang lebih kecil); pakai untuk uji di HP yang belum terpasang atau setelah mencopot aplikasi.

## Langkah rilis

1. Tulis catatan rilis di `apps/desktop/docs/release/vX.Y.Z.md` (dipakai desktop dan Android).
2. Push tag `vX.Y.Z`. Workflow membuat rilis draft berisi installer desktop, APK `Kantong.Warna_android.apk`, dan `latest-android.json`.
3. Cek draft, lalu publikasikan. Setelah itu HP yang memasang APK versi ini atau lebih baru akan ditawari update.

## Batasan

- Hanya APK yang sudah membawa fitur ini yang bisa update sendiri. APK yang terpasang sebelumnya harus dipasang manual satu kali.
- Alur update sungguhan baru bisa diuji di HP mulai rilis kedua yang membawa fitur ini.

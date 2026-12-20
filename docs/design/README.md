# Desain final (mockup)

Mockup tampilan yang sudah dipilih dan dipakai sebagai acuan kode. Semua angka, nama akun, dan transaksi di gambar adalah data karangan, bukan data asli.

Gambar ini acuan arah visual, bukan spesifikasi piksel. Kalau ada beda antara mockup dan kode, yang berlaku adalah kode.

## Aplikasi: Kantong Warna

Dipilih 20 Des 2026 dari tiga arah (Hijau Tenang, Gelap Padat, Kantong Warna). Diterapkan di `apps/desktop` dan `apps/mobile` lewat PR #2.

| File | Isi |
| --- | --- |
| [`aplikasi-kantong-warna/1-dashboard.png`](aplikasi-kantong-warna/1-dashboard.png) | Beranda desktop: menu atas tanpa sidebar, uang aman dibelanjakan bulan ini, kekayaan bersih, akun sebagai kantong berwarna, amplop anggaran, transaksi terbaru. |
| [`aplikasi-kantong-warna/2-transaksi.png`](aplikasi-kantong-warna/2-transaksi.png) | Halaman transaksi desktop dengan tampilan kalender. |
| [`aplikasi-kantong-warna/3-laporan.png`](aplikasi-kantong-warna/3-laporan.png) | Halaman laporan desktop: treemap pengeluaran dan ringkasan "cerita bulan ini". |
| [`aplikasi-kantong-warna/4-hp.png`](aplikasi-kantong-warna/4-hp.png) | Tampilan HP (Android), empat layar: Beranda, Transaksi, Catat transaksi, dan Anggaran. |

Catatan penerapan: aplikasi belum punya data anggaran per kategori, jadi "amplop" di kode menampilkan porsi pengeluaran per kategori, bukan sisa anggaran seperti di mockup.

## Landing page: Kantong Ceria

Dipilih 20 Des 2026 dari tiga arah (Kantong Ceria, Navy Malam, Catatan Jujur). Diterapkan di `apps/landing` lewat PR #4. Setelah itu nama publik aplikasi di landing diganti menjadi "Kantong Warna", jadi teks di halaman yang tayang bisa berbeda dari mockup.

| File | Isi |
| --- | --- |
| [`landing-kantong-ceria/desktop.png`](landing-kantong-ceria/desktop.png) | Landing page satu halaman penuh, lebar desktop (1440 px). |
| [`landing-kantong-ceria/hp.png`](landing-kantong-ceria/hp.png) | Landing page satu halaman penuh, lebar HP (390 px). |

## Ikon: Kantong Isi Warna (Navy dan Coral)

Dipilih 20 Des 2026 dari tiga ikon (Celengan Gradien, Kantong Isi Warna, Monogram k), lalu dari tiga varian warna datar (Navy dan Coral, Krem dan Navy, Kantong Jins). Bentuknya saku berisi tiga kartu, warnanya datar tanpa gradien, kilap, atau bayangan. Dipakai untuk ikon desktop (Tauri), ikon Android (termasuk adaptive dan monokrom), favicon landing, dan logo di menu aplikasi desktop.

| File | Isi |
| --- | --- |
| [`ikon-kantong-isi-warna/ikon.svg`](ikon-kantong-isi-warna/ikon.svg) | Sumber ikon (1024 x 1024) dengan jahitan, untuk ukuran 64 px ke atas. |
| [`ikon-kantong-isi-warna/ikon-kecil.svg`](ikon-kantong-isi-warna/ikon-kecil.svg) | Versi tanpa jahitan untuk ukuran 48 px ke bawah (favicon, logo menu). |
| [`ikon-kantong-isi-warna/mockup.png`](ikon-kantong-isi-warna/mockup.png) | Ikon di berbagai ukuran: aplikasi, taskbar, favicon, layar utama Android, dan logo menu. |

Warna: latar navy `#2e2b5f`, kantong coral `#e8775a`, kartu `#4a90c9`, `#f2b84b`, `#3a9e7e`, jahitan `#fbe9df`.

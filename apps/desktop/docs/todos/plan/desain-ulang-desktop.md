# Desain ulang tampilan desktop

## Status & TODO saat ini (ringkas)

Penjelasan tiap temuan ada di bagian "Temuan" di bawah.

- [x] Form transaksi.
- [x] Navbar dan penggabungan halaman utang piutang.
- [x] Daftar dan detail transaksi.
- [x] Beranda.
- [x] Akun dan form akun.
- [x] Laporan.
- [x] Investasi beserta dialognya.
- [x] Valas beserta dialognya.
- [x] Isi halaman Utang piutang beserta dialognya.
- [x] Dana pihak ketiga beserta dialognya.
- [x] Master Data.
- [x] Pengaturan.
- [ ] Kontak bisa dikosongkan di "Tambah utang/piutang".
- [ ] Sisa titipan ikut menghitung baris yang sudah dihapus lewat sinkronisasi.
- [ ] Batas "bulan ini" di Beranda memakai UTC.
- [ ] "Rata-rata beli" berbeda antara detail investasi dan dialog Jual/Write-off.
- [ ] Keputusan isian "unit yang sudah dimiliki" di tambah akun investasi.
- [ ] Keputusan penghapusan mode Manual di dialog Jual investasi.

## Latar belakang

Mockup dibuat lebih dulu untuk semua halaman desktop, lalu diterapkan ke kode satu area per giliran di branch `desain-ulang-desktop`.

## Temuan

### Kontak bisa dikosongkan di "Tambah utang/piutang"

Label isian berbunyi "Nama kontak (wajib)", tapi `contact_name` di `shared/debts/new-debt-form/schema.ts` bertipe `.nullable()` sehingga nilai kosong lolos validasi. Dari pembacaan kode, catatan yang tersimpan tanpa kontak tidak akan muncul di tab Per kontak. Belum diuji. Perilaku ini sudah ada sebelum desain ulang.

### Sisa titipan dan baris terhapus

`getRemainingThirdPartyFund` dan `getRemainingThirdPartyFundExcluding` di `shared/third-party-funds/remaining-third-party-fund-sql.ts` tidak menyaring `deleted_at IS NULL`, sedangkan ringkasan dan riwayat menyaringnya. Baris yang ditandai terhapus oleh sinkronisasi dari perangkat lain akan ikut terhitung saat validasi "ambil" dan "pindahkan". Ditemukan dari pembacaan kode, belum diuji. Perilaku ini sudah ada sebelum desain ulang.

### Batas "bulan ini" di Beranda

Ringkasan bulan berjalan memakai `'now'` SQLite yang berzona UTC, sehingga di jam-jam awal pergantian bulan (WIB) angkanya masih mengikuti bulan sebelumnya.

### "Rata-rata beli" investasi

Nilainya di halaman detail investasi berbeda dari yang tampil di dialog Jual dan Write-off. Perilaku ini sudah ada sebelum desain ulang.

### Isian unit saldo awal

Saldo awal akun investasi tidak tercatat sebagai unit. Mockup mengusulkan isian "unit yang sudah dimiliki", tapi belum diputuskan.

### Mode Manual di Jual investasi

Mockup tidak memuat mode Manual. Perilaku lama dipertahankan sampai diputuskan.

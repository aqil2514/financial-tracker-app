# Aturan transaksi

Aturan ini berlaku sama di desktop, mobile, dan worker (dipakai MCP). Fungsi `checkTransactionRules` disalin di `apps/desktop/src/shared/transactions/`, `apps/mobile/src/shared/transactions/`, dan `apps/worker/src/modules/transactions/`, beserta test-nya. Ubah ketiganya bersamaan.

## Umum

- Saldo akun = saldo awal + pemasukan − pengeluaran − transfer keluar + transfer masuk.
- Akun, tanggal, dan catatan wajib diisi.
- Nominal harus lebih dari 0. Satu-satunya pengecualian: perolehan investasi tanpa kas (hibah) boleh 0.
- Transfer wajib punya akun tujuan yang berbeda dari akun sumber.
- Kategori pemasukan hanya untuk pemasukan, begitu juga pengeluaran. Transfer tidak punya kategori.

## Utang piutang

- Transaksi yang melibatkan akun utang atau piutang wajib punya kontak (kecuali transfer antar akun utang piutang).
- Pelunasan wajib memilih utang/piutang yang dilunasi, nominalnya tidak boleh melebihi sisa, dan yang terlama dibayar dulu.

## Dana titipan dan valas

- Dana titipan selalu punya pemilik. Di desktop dan mobile dicatat dari layar Dana Pihak Ketiga, bukan form transaksi umum. Lewat MCP, transaksi biasa di akun titipan wajib menyertakan kontak, dan transfer yang melibatkan akun titipan ditolak.
- Valas bisa dicatat, diubah, dan dihapus lewat layar Valas maupun form transaksi umum (desktop dan mobile). Di form: beli = transfer Kas → Valas, atau pemasukan ke akun Valas (tanpa kas); jual = transfer Valas → Kas. Jumlah unit dan kurs wajib diisi, nominal = unit × kurs. Kombinasi lain yang menyentuh akun valas ditolak.
- Setelah riwayat valas diubah atau dihapus, semua penjualan akun itu dihitung ulang menurut tanggal (modal rata-rata, selisih kurs, kedua transaksinya), sehingga sisa 0 unit = saldo 0.
- Sisa unit tidak boleh negatif: pembelian yang unitnya sudah terjual tidak bisa dihapus atau dikurangi. Sisa unit dibulatkan 8 desimal.
- Lewat MCP: transaksi biasa tidak bisa membuat atau mengubah valas (tool valas belum ada); menghapus tetap bisa, dan worker yang menghitung ulang.

## Investasi

- Jual wajib jumlah unit dan harga jual, dan tidak boleh melebihi unit yang dimiliki.
- Beli berstatus settled wajib jumlah unit dan harga.
- Pembelian langsung dan write-off: desktop lewat form transaksi, mobile lewat layar Investasi, MCP lewat tool investasinya (bukan `create_transaction`).

## Kiriman dari PC/HP ke worker

Worker hanya memeriksa aturan di atas untuk transaksi yang tidak lewat aplikasi (MCP). Kiriman PC/HP sudah diperiksa di form asalnya; menolaknya lagi membuat baris tersangkut di antrean sync.

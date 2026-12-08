# WARUNG MADURA 24 JAM

## Deploy
1. Buat repository GitHub baru dan unggah seluruh isi folder ini.
2. Di Netlify pilih **Add new site → Import an existing project**, lalu hubungkan repository.
3. Build command: `npm run build`; Publish directory: `public`.
4. Tambahkan environment variable wajib `ADMIN_KEY` dengan nilai rahasia panjang yang hanya diketahui admin.
5. Deploy. Netlify Functions dan Netlify Blobs akan digunakan untuk API dan penyimpanan.

## Catatan operasional penting
- Jangan bagikan `ADMIN_KEY` kepada peserta. Endpoint admin menggunakan header `x-admin-key`.
- Contoh pemanggilan admin: GET `/.netlify/functions/api?action=admin&id=ID_TRANSAKSI` dan POST endpoint yang sama dengan body `{"id":"ID_TRANSAKSI","status":"paid"}` atau `{"id":"ID_TRANSAKSI","status":"rejected"}`.
- Hadiah default pada kode adalah tabel contoh dan HARUS ditinjau serta disesuaikan sebelum dibuka ke publik. Jangan menjanjikan hadiah yang dananya belum tersedia.
- Soal saat ini adalah kumpulan contoh statis yang diacak per tanggal, bukan generator AI; tambahkan bank soal yang lebih besar dan ditinjau sebelum produksi.
- Data rekening adalah data sensitif. Batasi akses admin, aktifkan perlindungan akun Netlify, buat kebijakan privasi, dan uji backup/restore sebelum menerima pengguna.
- Ini adalah paket awal yang dapat di-deploy, bukan jaminan telah memenuhi seluruh kewajiban hukum, keamanan, atau audit produksi. Lakukan pengujian menyeluruh sebelum menerima uang atau data peserta.
- Biaya admin Rp2.000 dibayar TERPISAH oleh peserta melalui QRIS yang ditampilkan pada popup; biaya ini tidak dipotong dari saldo hadiah. Tombol konfirmasi membuka WhatsApp admin, dan peserta wajib melampirkan bukti pembayaran. Admin harus memverifikasi bukti secara manual sebelum membayar hadiah. Tombol konfirmasi tidak membuktikan pembayaran telah berhasil.

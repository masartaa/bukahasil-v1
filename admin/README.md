# Panel operator /admin

Halaman ini mengunggah berkas D.Hasil ke Vercel Blob dan memperbarui `manifest.json`.
Letaknya di `/admin/` dan tidak ditautkan dari halaman publik.

## Variabel lingkungan

Set di Vercel (Project Settings, Environment Variables) dan di `.env.local` untuk `vercel dev`.
Jangan pernah menaruhnya di repositori.

| Nama | Isi |
| --- | --- |
| `BLOB_READ_WRITE_TOKEN` | Token baca-tulis Blob store, dari tab Storage di dasbor Vercel |
| `ADMIN_PASSWORD` | Sandi bersama operator. Ganti berkala. |
| `ADMIN_SESSION_SECRET` | Teks acak panjang untuk menandatangani cookie sesi |

Contoh isi `.env.local`:

```
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_xxx
ADMIN_PASSWORD=sandi-panjang-yang-kuat
ADMIN_SESSION_SECRET=teks-acak-panjang
```

## Menjalankan

```bash
npm install
npx vercel dev      # lalu buka http://localhost:3000/admin/
```

## Alur unggah

1. Masuk dengan `ADMIN_PASSWORD`.
2. Pilih tahun, jenis pemilihan, kecamatan, dan berkas PDF.
3. Halaman memeriksa PDF, batas 25 MB, dan duplikat lewat hash SHA-256, lalu menampilkan nama berkas otomatis.
4. Tekan Unggah berkas. Berkas masuk Blob dengan status **Dalam pemeriksaan**, jadi belum tayang di portal publik.
5. Unduh `manifest.json`, ganti berkas di repositori, lalu commit. Vercel men-deploy ulang dan dokumen muncul setelah status diubah menjadi **Terverifikasi**.

Versi lama tidak tertimpa: nama berkas memuat nomor versi, dan Blob menolak menimpa berkas yang sudah ada.

## Belum ada di halaman ini

- **Kompresi otomatis (A-03).** Batas 25 MB ditegakkan, tetapi berkas tidak diperkecil. Kompres dulu di luar portal sampai target 1-3 MB tercapai.
- **Perubahan status.** Status diubah manual di `manifest.json`; pemeriksa harus berbeda dari pengunggah.
- **Commit otomatis.** Manifest diunduh dan di-commit manual supaya riwayat Git tetap menjadi sumber kebenaran.
- **Unggah massal (A-08) dan laporan terminal (A-09).** Satu berkas per unggahan.

## Uji

```bash
npm test
```

Menguji autentikasi, penolakan saat konfigurasi kosong, dan validasi berkas. Unggahan sungguhan ke Blob butuh token asli, jadi tidak tercakup di sini.

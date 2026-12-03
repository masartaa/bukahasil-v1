# PRD – BukaHasil: Portal D.Hasil Kecamatan KPU Kabupaten Semarang

Versi 0.2 (draf) · 3 Desember 2026 · Penyusun: Arta · Nama portal: *BukaHasil*

## 1. Ringkasan

BukaHasil adalah portal web publik yang sederhana, cepat, dan mudah dipakai untuk menayangkan dokumen **D.Hasil Kecamatan** Pemilu dan Pilkada 2024 di wilayah Kabupaten Semarang. Pengunjung dapat mencari dan mengunduh dokumen berdasarkan jenis pemilihan, kecamatan, dan daerah pemilihan (dapil). Operator KPU Kabupaten Semarang mengelola dokumen melalui panel admin.

Portal ini terinspirasi dari portal KPU Provinsi Jawa Tengah (PEPěLink), tetapi dipersempit ke tingkat kabupaten dengan fokus pada dokumen tingkat kecamatan dan perbaikan atas beberapa kelemahan situs referensi (lihat bagian 2).

## 2. Latar belakang dan temuan dari situs referensi

Situs referensi (kpujateng.pythonanywhere.com) memiliki: beranda dengan kartu statistik (DPT, pengguna hak pilih, tingkat partisipasi, jumlah dokumen D.Hasil), menu Partai Politik, Daerah Pemilihan, Data Hasil, Unduh Dokumen, Calon Terpilih, Infografis kelengkapan dokumen, pencarian, serta login admin/operator. Halaman Unduh Dokumen berisi filter (tahun, jenis pemilihan, dapil, tingkat dokumen, kabupaten/kota penghasil) dan tabel dokumen dengan status Tersedia atau Belum tersedia.

Yang layak ditiru:

- Filter bertingkat yang jelas dan tabel dokumen dengan kolom status.
- Kartu statistik di beranda dan infografis kelengkapan dokumen.
- Catatan bahwa dokumen masih dalam pemeriksaan, supaya publik tidak salah paham.
- Pemisahan peran admin dan operator.

Yang perlu diperbaiki di versi Kabupaten Semarang:

- **Tautan unduhan tersebar** di Google Drive, layanan cloud pihak ketiga, dan folder situs sendiri. Tautan seperti ini mudah mati dan sulit diaudit. Usulan: semua berkas disimpan terpusat dan disajikan dari satu tempat.
- **Satu berkas dipakai untuk banyak baris** (misalnya satu PDF dapil muncul di beberapa entri) membingungkan pengguna. Usulan: relasi dokumen ke wilayah dibuat eksplisit di basis data.
- **Ada entri berstatus tersedia tetapi tautan unduhan kosong** dan ada tautan dengan karakter aneh. Usulan: validasi otomatis saat unggah dan pengecekan tautan berkala.
- Nama berkas tidak seragam. Usulan: penamaan otomatis dari metadata.

## 3. Tujuan dan indikator keberhasilan

| Tujuan | Indikator |
| --- | --- |
| Publik dapat menemukan D.Hasil Kecamatan dalam kurang dari 3 klik | Pengujian dengan 5 pengguna awam, semua berhasil mengunduh dokumen yang diminta |
| Seluruh D.Hasil Kecamatan 2024 tersedia dan terverifikasi | Kelengkapan 100% pada kartu infografis (target awal: minimal 19 kecamatan × 7 jenis pemilihan = 133 dokumen, perlu diverifikasi) |
| Beban kerja operator ringan | Unggah satu dokumen kurang dari 1 menit, tanpa perlu menamai berkas secara manual |
| Portal stabil di jaringan seluler | Halaman utama termuat kurang dari 3 detik pada koneksi 4G |

## 4. Pengguna

- **Publik umum** (warga, mahasiswa, jurnalis): mencari dan mengunduh dokumen, tanpa login.
- **Peserta pemilu dan saksi** (partai, calon, tim pemenangan): memeriksa hasil di kecamatan tertentu.
- **Peneliti dan pegiat pemilu**: membutuhkan dokumen dan ringkasan yang konsisten.
- **Operator KPU Kabupaten Semarang**: mengunggah, memperbarui, dan memverifikasi dokumen.
- **Admin**: mengelola pengguna, master data, dan pengaturan portal.

## 5. Ruang lingkup

**Termasuk (MVP):**

- Dokumen D.Hasil Kecamatan Pemilu 2024: Presiden dan Wakil Presiden, DPD RI, DPR RI, DPRD Provinsi, DPRD Kabupaten.
- Dokumen D.Hasil Kecamatan Pilkada 2024: Gubernur dan Wakil Gubernur, Bupati dan Wakil Bupati.
- Halaman publik statis: beranda, unduh dokumen, daftar kecamatan, daftar dapil, tentang portal, pencarian.
- Skrip unggah untuk operator (tanpa panel admin web).

**Fase berikutnya (belum MVP):**

- Panel admin web (login dan unggah lewat browser) jika operator non-teknis perlu unggah sendiri.
- Dokumen tingkat lain (D.Hasil Kabupaten dan Provinsi) sebagai tautan rujukan.
- Data terstruktur: perolehan suara per partai atau calon per kecamatan dalam bentuk tabel dan grafik, dengan impor dari Excel.
- Halaman Partai Politik dan Calon Terpilih.
- Arsip Pemilu 2019 dan periode lain.

**Di luar lingkup:** perhitungan atau rekapitulasi suara baru, data pribadi pemilih, dan fitur interaktif publik seperti komentar.

## 6. Taksonomi data

- **Tahun**: 2024 (dirancang agar bisa menampung tahun lain).
- **Jenis pemilihan**: Pilpres, DPD RI, DPR RI, DPRD Provinsi, DPRD Kabupaten, Pilgub, Pilbup.
- **Kecamatan**: 19 kecamatan di Kabupaten Semarang (Ambarawa, Banyubiru, Bancak, Bandungan, Bawen, Bergas, Bringin, Getasan, Jambu, Kaliwungu, Pabelan, Pringapus, Sumowono, Suruh, Susukan, Tengaran, Tuntang, Ungaran Barat, Ungaran Timur). Daftar ini perlu dicocokkan dengan data resmi.
- **Dapil**: DPR RI (Dapil Jawa Tengah 1), DPRD Provinsi (Dapil Jawa Tengah 2), DPRD Kabupaten (Semarang 1 sampai 5) berdasarkan pemetaan di situs referensi. Pemetaan kecamatan ke dapil perlu diisi dari keputusan KPU yang berlaku.
- **Status dokumen**: Belum tersedia, Dalam pemeriksaan, Terverifikasi (tersedia), Ditarik atau diganti.

## 7. Kebutuhan fungsional

### 7.1 Portal publik

| Kode | Kebutuhan | Prioritas |
| --- | --- | --- |
| F-01 | Beranda dengan ringkasan: jumlah dokumen, persentase kelengkapan, dokumen terbaru | Wajib |
| F-02 | Halaman Unduh Dokumen dengan filter tahun, jenis pemilihan, kecamatan, dapil, dan status | Wajib |
| F-03 | Tabel hasil dengan kolom: jenis pemilihan, kecamatan, dapil, status, ukuran berkas, tanggal pembaruan, tombol unduh | Wajib |
| F-04 | Pencarian teks bebas (misalnya nama kecamatan) | Wajib |
| F-05 | Pratinjau PDF di halaman (opsional, bisa tautan buka di tab baru) | Sebaiknya |
| F-06 | Halaman per kecamatan: semua dokumen D.Hasil kecamatan tersebut dalam satu tempat | Sebaiknya |
| F-07 | Halaman Daerah Pemilihan: dapil dan kecamatan yang termasuk di dalamnya | Sebaiknya |
| F-08 | Infografis kelengkapan dokumen (matriks kecamatan × jenis pemilihan) | Sebaiknya |
| F-09 | Unduh semua dokumen satu kecamatan sebagai ZIP (dibuat di browser) | Opsional |
| F-10 | Tampilan responsif untuk ponsel | Wajib |
| F-11 | Catatan resmi di tiap halaman bahwa dokumen yang berlaku adalah salinan resmi KPU | Wajib |

### 7.2 Alat operator (skrip unggah)

| Kode | Kebutuhan | Prioritas |
| --- | --- | --- |
| A-01 | Skrip `unggah.py` menerima PDF beserta tahun, jenis pemilihan, dan kecamatan; nama berkas dibuat otomatis | Wajib |
| A-02 | Validasi: hanya PDF, batas ukuran, cek duplikat lewat hash berkas | Wajib |
| A-03 | Kompresi otomatis salinan unduhan (target 1 sampai 3 MB); berkas asli diarsipkan terpisah | Wajib |
| A-04 | Unggah ke Vercel Blob dan perbarui `manifest.json` (status, ukuran, hash, tanggal) | Wajib |
| A-05 | Alur status di manifest: Belum tersedia, Dalam pemeriksaan, Terverifikasi; hanya Terverifikasi yang ditayangkan, selainnya tampil sebagai Belum tersedia | Wajib |
| A-06 | Riwayat perubahan lewat Git (siapa mengubah manifest dan kapan) | Wajib |
| A-07 | Penggantian berkas menyimpan versi lama (ditandai diganti) | Sebaiknya |
| A-08 | Unggah massal satu folder PDF dengan pemetaan nama berkas | Sebaiknya |
| A-09 | Laporan kelengkapan di terminal (matriks kecamatan × jenis pemilihan) | Sebaiknya |
| A-10 | Panel admin web | Fase berikutnya |

## 8. Kebutuhan non-fungsional

- **Keamanan**: situs statis tanpa login publik; token Blob hanya ada di komputer operator dan tidak masuk repositori; repositori Git privat; HTTPS otomatis dari Vercel; akun Vercel dan GitHub memakai verifikasi dua langkah.
- **Kinerja**: halaman statis lewat CDN; `manifest.json` dimuat sekali dan difilter di browser; tabel memakai paginasi.
- **Cadangan**: berkas asli diarsipkan di dua lokasi terpisah; manifest dan kode tersimpan di Git.
- **Kuota**: total PDF yang tayang tetap di bawah 1 GB dan transfer di bawah 10 GB per bulan.
- **Aksesibilitas dan keterbacaan**: kontras warna baik, ukuran huruf cukup, label jelas, bahasa Indonesia sederhana.
- **Privasi**: tidak mengumpulkan data pribadi pengunjung. D.Hasil Kecamatan memuat rekapitulasi suara, bukan data pribadi pemilih.
- **Pemeliharaan**: dokumentasi singkat alur unggah supaya operator lain bisa melanjutkan.

## 9. Usulan teknologi

Vercel bersifat serverless (disk tidak permanen), jadi portal dirancang sebagai situs statis dengan daftar dokumen di satu berkas JSON. Tidak ada basis data dan tidak ada server yang perlu dirawat.

- **Frontend**: HTML, CSS, dan JavaScript ringan tanpa framework berat; filter dan pencarian berjalan di browser dari `manifest.json`.
- **Data**: satu `manifest.json` di repositori Git; setiap perubahan memicu deploy ulang otomatis di Vercel.
- **Berkas PDF**: Vercel Blob (publik); tautan unduhan tercatat di manifest.
- **Skrip operator**: Python (`unggah.py`) yang memvalidasi, mengompres salinan, mengunggah ke Blob, dan memperbarui manifest.
- **Biaya dan kuota** (per 3 Desember 2026): paket Hobby memberi Blob [1 GB penyimpanan dan 10 GB transfer per bulan](https://vercel.com/docs/vercel-blob/usage-and-pricing). Melewati batas tidak ditagih, tetapi Blob tidak bisa diakses sampai 30 hari berlalu. Ketentuan paket Hobby untuk portal lembaga perlu dicek.
- **Perkiraan ukuran**: 133 dokumen × 1 sampai 3 MB sekitar 130 sampai 400 MB. Tanpa kompresi, total bisa melewati 1 GB.

## 10. Struktur data (manifest.json)

| Bagian | Isi |
| --- | --- |
| meta | versi manifest, tanggal pembaruan, catatan resmi |
| jenis\_pemilihan | kode, nama, kategori (pemilu atau pilkada) |
| kecamatan | kode, nama, dapil untuk tiap jenis pemilihan |
| dapil | kode, jenis pemilihan, nama, daftar kecamatan |
| dokumen | id, tahun, jenis, kecamatan, status, url\_blob, ukuran, hash\_sha256, versi, tanggal\_unggah, catatan |

Pola penamaan berkas otomatis, contoh: `2024_DPRD-KAB_Ungaran-Barat_v1.pdf`. Perubahan manifest tercatat di riwayat Git.

## 11. Peta situs

- Beranda
- Unduh Dokumen (filter dan tabel)
- Kecamatan (daftar, lalu halaman per kecamatan)
- Daerah Pemilihan
- Infografis Kelengkapan
- Tentang Portal dan Catatan Penggunaan
- Cari

## 12. Alur kerja operator

1. Operator menaruh PDF di folder kerja, menjalankan `python unggah.py`, lalu memilih tahun, jenis pemilihan, dan kecamatan.
2. Skrip memvalidasi PDF, mengecek duplikat lewat hash, membuat nama berkas, dan membuat salinan terkompres.
3. Berkas diunggah ke Vercel Blob dan tercatat di manifest berstatus Dalam pemeriksaan (belum tayang).
4. Pemeriksa mencocokkan isi dokumen dengan arsip resmi, lalu mengubah status menjadi Terverifikasi di manifest.
5. Manifest di-commit ke Git, Vercel men-deploy ulang otomatis, dokumen tampil di portal, dan kelengkapan diperbarui.

## 13. Risiko dan mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Dokumen salah kecamatan atau salah jenis | Informasi keliru di publik | Status pemeriksaan, pemeriksa terpisah dari pengunggah, riwayat versi |
| Kuota Hobby terlampaui (1 GB atau 10 GB per bulan) | Unduhan terhenti hingga 30 hari | Kompres salinan unduhan, pantau ukuran, siap naik paket atau pindah penyimpanan |
| Ketentuan paket Hobby tidak sesuai untuk lembaga | Akun bisa dibatasi | Cek ketentuan Vercel; siapkan opsi paket berbayar atau hosting lain |
| Berkas hilang | Portal kosong | Arsip asli di dua lokasi, manifest di Git |
| Domain bukan resmi | Kepercayaan publik rendah | Ajukan subdomain resmi dan persetujuan pimpinan sebelum rilis publik |
| Token Blob bocor | Pihak lain bisa mengubah berkas | Token hanya di komputer operator, tidak di repositori, diganti berkala |
| Ketergantungan pada satu orang | Sulit dirawat | Dokumentasi alur unggah dan akses Git dan Vercel untuk satu orang cadangan |
| Data sumber belum lengkap | Kelengkapan tidak 100% | Status Belum tersedia ditampilkan jujur, bukan disembunyikan |

## 14. Rencana rilis (usulan)

| Fase | Isi | Perkiraan |
| --- | --- | --- |
| 0. Persiapan | Inventarisasi dokumen dan total ukuran PDF, daftar kecamatan dan dapil, persetujuan pimpinan atas nama dan alamat portal | 1 minggu |
| 1. MVP internal | Skrip unggah, manifest, halaman Unduh Dokumen, deploy awal di Vercel | 1 sampai 2 minggu |
| 2. Pengisian data | Kompres, unggah, dan verifikasi seluruh dokumen 2024 | 1 sampai 2 minggu (paralel) |
| 3. Rilis publik | Beranda, infografis, pencarian, uji coba pengguna, rilis | 1 minggu |
| 4. Pengembangan lanjutan | Panel admin web, data terstruktur per partai atau calon, arsip tahun lain | Menyusul |

## 15. Pertanyaan terbuka

1. Berapa total ukuran seluruh PDF D.Hasil Kecamatan? (menentukan perlu tidaknya kompresi dan cukup tidaknya kuota 1 GB) 
2. Identitas visual (logo, warna) dan tagline untuk BukaHasil, serta ketersediaan alamatnya (subdomain Vercel atau domain .id).
3. Domain: memakai domain bawaan Vercel dulu, atau mengajukan subdomain resmi?
4. Sumber berkas: sudah berupa PDF per kecamatan, atau masih scan campuran yang perlu dipisah?
5. Apakah Pilkada 2024 hanya Gubernur dan Bupati, atau ada dokumen tambahan (misalnya pemilihan ulang)?
6. Siapa pemeriksa dokumen dan siapa yang berwenang menyetujui rilis publik?
7. Apakah halaman Partai Politik dan Calon Terpilih dibutuhkan sejak awal?
8. Apakah akan ada data terstruktur (angka perolehan suara) di fase awal, atau hanya dokumen PDF?
9. Apakah ketentuan paket Hobby Vercel sesuai untuk portal lembaga, atau perlu paket berbayar?

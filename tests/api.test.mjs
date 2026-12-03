import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { POST as unggah, pesanGalat } from '../api/unggah.js';
import { POST as masuk } from '../api/masuk.js';
import { GET as sesi } from '../api/sesi.js';
import { GET as manifest } from '../api/manifest.js';
import { PATCH as ubahDokumen, DELETE as hapusDokumen } from '../api/dokumen.js';
import { buatCookie, sudahMasuk, sandiCocok } from '../api/_auth.js';
import { kirimResponsVercel } from '../api/_vercel.js';
import { BlobStoreNotFoundError, BlobAccessError, BlobStoreSuspendedError } from '@vercel/blob';

const SANDI = 'sandi-uji-operator';
const KUNCI = 'kunci-uji-sesi';

function permintaanAwal() {
  return new Request('https://bukahasil.test/api/unggah', {
    method: 'POST',
    headers: { 'x-forwarded-proto': 'https' }
  });
}

function formulir({ tahun = '2024', jenis = 'DPRD-KAB', kecamatan = 'BAWEN', versi = '1', isi = '%PDF-1.7 contoh', nama = 'berkas.pdf' } = {}) {
  const form = new FormData();
  form.append('tahun', tahun);
  form.append('jenis', jenis);
  form.append('kecamatan', kecamatan);
  form.append('versi', versi);
  form.append('berkas', new File([isi], nama, { type: 'application/pdf' }));
  return form;
}

function permintaanBerisiKuasa(form) {
  const cookie = buatCookie(permintaanAwal()).split(';')[0];
  return new Request('https://bukahasil.test/api/unggah', {
    method: 'POST',
    headers: { 'x-forwarded-proto': 'https', cookie },
    body: form
  });
}

beforeEach(() => {
  process.env.ADMIN_PASSWORD = SANDI;
  process.env.ADMIN_SESSION_SECRET = KUNCI;
  process.env.BLOB_READ_WRITE_TOKEN = 'vercel_blob_rw_uji';
});

test('tanpa konfigurasi, endpoint menolak dan tidak terbuka', async () => {
  delete process.env.ADMIN_PASSWORD;
  delete process.env.ADMIN_SESSION_SECRET;
  // Tanpa kunci sesi, permintaan tanpa cookie sekalipun harus ditolak lebih dulu.
  const respons = await unggah(permintaanAwal());
  assert.equal(respons.status, 503);
});

test('tanpa token Blob, endpoint menolak', async () => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  const respons = await unggah(permintaanBerisiKuasa(formulir()));
  assert.equal(respons.status, 503);
});

test('tanpa cookie sesi, unggahan ditolak', async () => {
  const respons = await unggah(permintaanAwal());
  assert.equal(respons.status, 401);
});

test('cookie dengan tanda tangan yang diubah ditolak', async () => {
  const asli = buatCookie(permintaanAwal()).split(';')[0];
  const dirusak = new Request('https://bukahasil.test/api/unggah', {
    headers: { cookie: `${asli}palsu` }
  });
  assert.equal(sudahMasuk(dirusak), false);
});

test('cookie yang sah dikenali', () => {
  assert.equal(sudahMasuk(permintaanBerisiKuasa(formulir())), true);
});

test('sandi dibandingkan dengan benar', () => {
  assert.equal(sandiCocok(SANDI), true);
  assert.equal(sandiCocok('sandi-salah'), false);
  assert.equal(sandiCocok(''), false);
});

test('kode berbahaya pada jenis pemilihan ditolak sebelum menyentuh Blob', async () => {
  const respons = await unggah(permintaanBerisiKuasa(formulir({ jenis: '../../rahasia' })));
  assert.equal(respons.status, 400);
  assert.equal((await respons.json()).pesan, 'Jenis pemilihan tidak valid.');
});

test('kode kecamatan berkarakter aneh ditolak', async () => {
  const respons = await unggah(permintaanBerisiKuasa(formulir({ kecamatan: 'BAWEN v2' })));
  assert.equal(respons.status, 400);
});

test('tahun dan versi tidak valid ditolak', async () => {
  assert.equal((await unggah(permintaanBerisiKuasa(formulir({ tahun: '24' })))).status, 400);
  assert.equal((await unggah(permintaanBerisiKuasa(formulir({ versi: '0' })))).status, 400);
  assert.equal((await unggah(permintaanBerisiKuasa(formulir({ versi: '1.5' })))).status, 400);
});

test('berkas bukan PDF ditolak walau bernama .pdf', async () => {
  const respons = await unggah(permintaanBerisiKuasa(formulir({ isi: '<?php echo 1; ?>', nama: 'jahat.pdf' })));
  assert.equal(respons.status, 415);
});

test('berkas melebihi batas ukuran ditolak', async () => {
  const besar = new Uint8Array(26 * 1024 * 1024);
  besar.set(new TextEncoder().encode('%PDF-'));
  const respons = await unggah(permintaanBerisiKuasa(formulir({ isi: besar })));
  assert.equal(respons.status, 413);
});

test('sandi salah tidak menghasilkan cookie', async () => {
  const respons = await masuk(new Request('https://bukahasil.test/api/masuk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sandi: 'sandi-salah' })
  }));
  assert.equal(respons.status, 401);
  assert.equal(respons.headers.get('set-cookie'), null);
});

test('sandi benar menghasilkan cookie HttpOnly', async () => {
  const respons = await masuk(new Request('https://bukahasil.test/api/masuk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-proto': 'https' },
    body: JSON.stringify({ sandi: SANDI })
  }));
  assert.equal(respons.status, 200);
  const cookie = respons.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
  assert.match(cookie, /Secure/);
});

// Regresi: galat "store does not exist" pernah dilaporkan sebagai "berkas sudah ada di Blob"
// karena klasifikasi dilakukan dengan mencocokkan kata "exist" pada teks pesan.
test('galat store tidak ada tidak dilaporkan sebagai berkas duplikat', () => {
  const hasil = pesanGalat(new BlobStoreNotFoundError('Vercel Blob: This store does not exist.'));
  assert.equal(hasil.status, 503);
  assert.doesNotMatch(hasil.pesan, /sudah ada/i);
  assert.match(hasil.pesan, /Blob store tidak ditemukan/);
});

test('galat Blob lain tidak salah dilaporkan sebagai berkas duplikat', () => {
  const hasil = pesanGalat(new BlobAccessError('Vercel Blob: Access denied, please provide a valid token.'));
  assert.equal(hasil.status, 502);
  assert.doesNotMatch(hasil.pesan, /sudah ada/i);
});

test('store ditangguhkan dilaporkan tersendiri', () => {
  const hasil = pesanGalat(new BlobStoreSuspendedError('Vercel Blob: This store has been suspended.'));
  assert.equal(hasil.status, 503);
  assert.match(hasil.pesan, /ditangguhkan/);
});

test('galat tak dikenal tetap memuat pesan aslinya', () => {
  const hasil = pesanGalat(new Error('koneksi terputus'));
  assert.equal(hasil.status, 502);
  assert.match(hasil.pesan, /koneksi terputus/);
  assert.match(hasil.pesan, /Error/);
});

test('sesi tidak crash 500 saat ADMIN_SESSION_SECRET kosong walau ada cookie', async () => {
  const cookie = buatCookie(permintaanAwal()).split(';')[0];
  delete process.env.ADMIN_SESSION_SECRET;
  const respons = await sesi(new Request('https://bukahasil.test/api/sesi', { headers: { cookie } }));
  assert.equal(respons.status, 200);
  assert.deepEqual(await respons.json(), { masuk: false });
});

test('wrapper Vercel membaca req.body JSON yang sudah diparse dan menolak metode salah', async () => {
  const reqJson = {
    method: 'POST',
    url: '/api/masuk',
    headers: { host: 'bukahasil.test', 'x-forwarded-proto': 'https', 'content-type': 'application/json' },
    body: { sandi: SANDI },
    async *[Symbol.asyncIterator]() {}
  };
  const ok = await kirimResponsVercel(masuk, reqJson, 'POST');
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get('set-cookie'), /HttpOnly/);

  const salahMetode = await kirimResponsVercel(masuk, { method: 'GET', url: '/api/masuk', headers: {} }, 'POST');
  assert.equal(salahMetode.status, 405);
  assert.equal(salahMetode.headers.get('allow'), 'POST');
});

test('endpoint /api/manifest fallback ke manifest lokal saat token kosong', async () => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  const respons = await manifest();
  assert.equal(respons.status, 200);
  assert.equal(respons.headers.get('cache-control'), 'no-store');
  const data = await respons.json();
  assert.ok(Array.isArray(data.kecamatan) && data.kecamatan.length === 19);
  assert.ok(Array.isArray(data.dokumen));
});

test('endpoint /api/dokumen menolak tanpa sesi dan memvalidasi payload', async () => {
  const tanpaSesi = await ubahDokumen(new Request('https://bukahasil.test/api/dokumen', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: '2024-PILPRES-BAWEN-v1', status: 'Terverifikasi' })
  }));
  assert.equal(tanpaSesi.status, 401);

  const cookie = buatCookie(permintaanAwal()).split(';')[0];
  const statusSalah = await ubahDokumen(new Request('https://bukahasil.test/api/dokumen', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', cookie },
    body: JSON.stringify({ id: '2024-PILPRES-BAWEN-v1', status: 'Sembarang' })
  }));
  assert.equal(statusSalah.status, 400);

  const tanpaId = await hapusDokumen(new Request('https://bukahasil.test/api/dokumen', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', cookie },
    body: JSON.stringify({})
  }));
  assert.equal(tanpaId.status, 400);
});

import { createHash } from 'node:crypto';
import { put, head, BlobNotFoundError, BlobStoreNotFoundError, BlobStoreSuspendedError, BlobAccessError } from '@vercel/blob';
import { terkonfigurasi, sudahMasuk } from './_auth.js';
import { bacaManifest, simpanManifest } from './_manifest.js';
import { kirimResponsVercel, tulisResponsVercel } from './_vercel.js';

const BATAS_UKURAN = 25 * 1024 * 1024;
const POLA_TAHUN = /^\d{4}$/;

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}
// Hanya huruf besar, angka, dan tanda hubung. Ini yang mencegah karakter aneh dan path traversal
// masuk ke nama berkas, bukan daftar jenis pemilihan yang harus disalin ulang di sini.
const POLA_KODE = /^[A-Z0-9-]{2,30}$/;

// Dipetakan lewat kelas galat SDK, bukan dari pola teks pesan. Mencocokkan kata kunci seperti
// "exist" pernah salah menandai galat "store does not exist" sebagai berkas duplikat.
export function pesanGalat(galat) {
  const asli = galat instanceof Error ? galat.message : String(galat);
  if (galat instanceof BlobStoreNotFoundError) {
    return { status: 503, pesan: `Blob store tidak ditemukan. Periksa BLOB_READ_WRITE_TOKEN. (${asli})` };
  }
  if (galat instanceof BlobStoreSuspendedError) {
    return { status: 503, pesan: `Blob store ditangguhkan sehingga tidak bisa diunggah. (${asli})` };
  }
  if (galat instanceof BlobAccessError) {
    return { status: 502, pesan: `Token Blob ditolak. (${asli})` };
  }
  const nama = galat instanceof Error ? galat.constructor.name : typeof galat;
  return { status: 502, pesan: `Unggah ke Blob gagal [${nama}]: ${asli}` };
}

export async function POST(permintaan) {
  if (!terkonfigurasi()) {
    return Response.json({ pesan: 'Server belum dikonfigurasi.' }, { status: 503 });
  }
  // Token eksplisit selalu menang atas OIDC, jadi kredensial yang dipakai pasti token statis
  // milik operator, bukan token OIDC yang dirotasi otomatis oleh Vercel.
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    return Response.json({ pesan: 'BLOB_READ_WRITE_TOKEN belum diset.' }, { status: 503 });
  }
  if (!sudahMasuk(permintaan)) {
    return Response.json({ pesan: 'Sesi tidak berlaku. Masuk ulang.' }, { status: 401 });
  }

  let berkas;
  let tahun;
  let jenis;
  let kecamatan;
  let versi;
  try {
    const form = await permintaan.formData();
    berkas = form.get('berkas');
    tahun = String(form.get('tahun') || '');
    jenis = String(form.get('jenis') || '');
    kecamatan = String(form.get('kecamatan') || '');
    versi = Number(form.get('versi'));
  } catch {
    return Response.json({ pesan: 'Formulir tidak dapat dibaca.' }, { status: 400 });
  }

  if (!POLA_TAHUN.test(tahun)) return Response.json({ pesan: 'Tahun tidak valid.' }, { status: 400 });
  if (!POLA_KODE.test(jenis)) return Response.json({ pesan: 'Jenis pemilihan tidak valid.' }, { status: 400 });
  if (!POLA_KODE.test(kecamatan)) return Response.json({ pesan: 'Kecamatan tidak valid.' }, { status: 400 });
  if (!Number.isInteger(versi) || versi < 1 || versi > 99) return Response.json({ pesan: 'Versi tidak valid.' }, { status: 400 });

  if (!berkas || typeof berkas.arrayBuffer !== 'function' || berkas.size === 0) {
    return Response.json({ pesan: 'Berkas tidak ditemukan.' }, { status: 400 });
  }
  if (berkas.size > BATAS_UKURAN) {
    return Response.json({ pesan: `Ukuran berkas melebihi batas ${Math.round(BATAS_UKURAN / 1024 / 1024)} MB.` }, { status: 413 });
  }

  const kepala = new Uint8Array(await berkas.slice(0, 5).arrayBuffer());
  if (String.fromCharCode(...kepala) !== '%PDF-') {
    return Response.json({ pesan: 'Berkas bukan PDF.' }, { status: 415 });
  }

  const pathname = `${tahun}_${jenis}_${kecamatan}_v${versi}.pdf`;

  // Versi lama tidak boleh tertimpa, jadi keberadaan berkas diperiksa lebih dulu.
  // Ini juga memberi pesan yang pasti, bukan menebak dari galat unggah.
  try {
    await head(pathname, { token });
    return Response.json({ pesan: `Berkas ${pathname} sudah ada di Blob. Naikkan versi.` }, { status: 409 });
  } catch (galat) {
    if (!(galat instanceof BlobNotFoundError)) {
      const hasil = pesanGalat(galat);
      return Response.json({ pesan: hasil.pesan }, { status: hasil.status });
    }
  }

  try {
    const isi = Buffer.from(await berkas.arrayBuffer());
    const hashSha256 = createHash('sha256').update(isi).digest('hex');
    const blob = await put(pathname, isi, {
      access: 'public',
      contentType: 'application/pdf',
      addRandomSuffix: false,
      allowOverwrite: false,
      token
    });

    const manifest = await bacaManifest(token);
    const kec = manifest.kecamatan.find(item => item.kode === kecamatan);
    const tanggal = new Date().toISOString().slice(0, 10);
    const entri = {
      id: `${tahun}-${jenis}-${kecamatan}-v${versi}`,
      tahun: Number(tahun),
      jenis,
      kecamatan,
      dapil: kec?.dapil?.[jenis] || '',
      status: 'Terverifikasi',
      url_blob: blob.url,
      ukuran: formatBytes(berkas.size),
      hash_sha256: hashSha256,
      versi,
      tanggal_unggah: tanggal,
      catatan: ''
    };
    manifest.dokumen.push(entri);
    manifest.meta.versi = Number(manifest.meta.versi || 0) + 1;
    manifest.meta.tanggal_pembaruan = tanggal;
    await simpanManifest(manifest, token);

    return Response.json({ pathname: blob.pathname, url: blob.url, ukuran: berkas.size, entri, manifest });
  } catch (galat) {
    const hasil = pesanGalat(galat);
    return Response.json({ pesan: hasil.pesan }, { status: hasil.status });
  }
}

export default async function handler(permintaanNode, tanggapanNode) {
  const hasil = await kirimResponsVercel(POST, permintaanNode, 'POST');
  return tulisResponsVercel(hasil, tanggapanNode);
}

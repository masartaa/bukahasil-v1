import { del } from '@vercel/blob';
import { terkonfigurasi, sudahMasuk } from './_auth.js';
import { bacaManifest, simpanManifest } from './_manifest.js';
import { kirimResponsVercel, tulisResponsVercel } from './_vercel.js';
import { pesanGalat } from './unggah.js';

const STATUS_SAH = new Set(['Terverifikasi', 'Dalam pemeriksaan', 'Belum tersedia']);

function cekAkses(permintaan) {
  if (!terkonfigurasi()) {
    return { galat: Response.json({ pesan: 'Server belum dikonfigurasi.' }, { status: 503 }) };
  }
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    return { galat: Response.json({ pesan: 'BLOB_READ_WRITE_TOKEN belum diset.' }, { status: 503 }) };
  }
  if (!sudahMasuk(permintaan)) {
    return { galat: Response.json({ pesan: 'Sesi tidak berlaku. Masuk ulang.' }, { status: 401 }) };
  }
  return { token };
}

export async function PATCH(permintaan) {
  const { token, galat } = cekAkses(permintaan);
  if (galat) return galat;

  const muatan = await permintaan.json().catch(() => ({}));
  const id = String(muatan.id || '').trim();
  const status = String(muatan.status || '').trim();
  if (!id) return Response.json({ pesan: 'ID dokumen wajib diisi.' }, { status: 400 });
  if (!STATUS_SAH.has(status)) return Response.json({ pesan: 'Status tidak valid.' }, { status: 400 });

  try {
    const manifest = await bacaManifest(token);
    const entri = manifest.dokumen.find(dok => dok.id === id);
    if (!entri) return Response.json({ pesan: 'Dokumen tidak ditemukan.' }, { status: 404 });

    entri.status = status;
    manifest.meta.versi = Number(manifest.meta.versi || 0) + 1;
    manifest.meta.tanggal_pembaruan = new Date().toISOString().slice(0, 10);
    await simpanManifest(manifest, token);
    return Response.json({ entri, manifest });
  } catch (err) {
    const hasil = pesanGalat(err);
    return Response.json({ pesan: hasil.pesan }, { status: hasil.status });
  }
}

export async function DELETE(permintaan) {
  const { token, galat } = cekAkses(permintaan);
  if (galat) return galat;

  const muatan = await permintaan.json().catch(() => ({}));
  const id = String(muatan.id || '').trim();
  if (!id) return Response.json({ pesan: 'ID dokumen wajib diisi.' }, { status: 400 });

  try {
    const manifest = await bacaManifest(token);
    const indeks = manifest.dokumen.findIndex(dok => dok.id === id);
    if (indeks === -1) return Response.json({ pesan: 'Dokumen tidak ditemukan.' }, { status: 404 });

    const [dihapus] = manifest.dokumen.splice(indeks, 1);
    if (dihapus.url_blob) {
      await del(dihapus.url_blob, { token }).catch(() => {});
    }
    manifest.meta.versi = Number(manifest.meta.versi || 0) + 1;
    manifest.meta.tanggal_pembaruan = new Date().toISOString().slice(0, 10);
    await simpanManifest(manifest, token);
    return Response.json({ dihapus: id, manifest });
  } catch (err) {
    const hasil = pesanGalat(err);
    return Response.json({ pesan: hasil.pesan }, { status: hasil.status });
  }
}

export default async function handler(permintaanNode, tanggapanNode) {
  const metode = permintaanNode.method || 'GET';
  if (metode === 'PATCH') {
    const hasil = await kirimResponsVercel(PATCH, permintaanNode, 'PATCH');
    return tulisResponsVercel(hasil, tanggapanNode);
  }
  if (metode === 'DELETE') {
    const hasil = await kirimResponsVercel(DELETE, permintaanNode, 'DELETE');
    return tulisResponsVercel(hasil, tanggapanNode);
  }
  const hasil = Response.json(
    { pesan: 'Metode tidak diizinkan.' },
    { status: 405, headers: { Allow: 'PATCH, DELETE' } }
  );
  return tulisResponsVercel(hasil, tanggapanNode);
}

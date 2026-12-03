// Batas ini dan pola nama berkas harus sama dengan api/unggah.js, kalau tidak
// pratinjau di halaman ini akan berbeda dari yang benar-benar diunggah.
const BATAS_UKURAN = 25 * 1024 * 1024;
const POLA_NAMA = (tahun, jenis, kecamatan, versi) => `${tahun}_${jenis}_${kecamatan}_v${versi}.pdf`;
const URL_PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.min.mjs';
const URL_PDFJS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs';
const URL_PDFLIB = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm';

const el = {
  statusHalaman: document.querySelector('#status-halaman'),
  panelMasuk: document.querySelector('#panel-masuk'),
  areaKerja: document.querySelector('#area-kerja'),
  keluar: document.querySelector('#keluar'),
  formMasuk: document.querySelector('#form-masuk'),
  sandi: document.querySelector('#sandi'),
  pesanMasuk: document.querySelector('#pesan-masuk'),
  formUnggah: document.querySelector('#form-unggah'),
  tahun: document.querySelector('#tahun'),
  jenis: document.querySelector('#jenis'),
  kecamatan: document.querySelector('#kecamatan'),
  berkas: document.querySelector('#berkas'),
  kompres: document.querySelector('#kompres'),
  pesanUnggah: document.querySelector('#pesan-unggah'),
  pratinjau: document.querySelector('#pratinjau'),
  panelHasil: document.querySelector('#panel-hasil'),
  tautanPdf: document.querySelector('#tautan-pdf'),
  daftarBaru: document.querySelector('#daftar-baru'),
  ringkasKelengkapan: document.querySelector('#ringkas-kelengkapan')
};

const state = { manifest: null, hash: null, galat: false };

function pesan(node, teks, jenis = '') {
  node.className = `admin-status ${jenis}`;
  node.textContent = teks;
}

function escapeHtml(nilai) {
  return String(nilai).replace(/[&<>'"]/g, karakter => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  })[karakter]);
}

async function bacaRespons(respons) {
  const jenis = respons.headers.get('content-type') || '';
  if (jenis.includes('application/json')) {
    return respons.json().catch(() => ({}));
  }
  const teks = await respons.text().catch(() => '');
  return { pesan: teks || `Server mengembalikan HTTP ${respons.status}` };
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

async function sha256Hex(berkas) {
  const digest = await crypto.subtle.digest('SHA-256', await berkas.arrayBuffer());
  return [...new Uint8Array(digest)].map(bita => bita.toString(16).padStart(2, '0')).join('');
}

// shortcut: kompresi rasterize ke JPEG (skala maks 1650px, kualitas 0.68) cocok untuk PDF scan D.Hasil,
// teks vektor jadi gambar; jika hasil lebih besar dari berkas asli, berkas asli tetap dipakai.
let pustakaPdf = null;
async function kompresPdf(berkas, lapor) {
  if (!pustakaPdf) {
    lapor('Memuat modul kompresi PDF...');
    const [pdfjs, pdflib] = await Promise.all([import(URL_PDFJS), import(URL_PDFLIB)]);
    pdfjs.GlobalWorkerOptions.workerSrc = URL_PDFJS_WORKER;
    pustakaPdf = { pdfjs, PDFDocument: pdflib.PDFDocument };
  }

  const { pdfjs, PDFDocument } = pustakaPdf;
  const sumber = await pdfjs.getDocument({ data: await berkas.arrayBuffer() }).promise;
  const keluaran = await PDFDocument.create();
  const kanvas = document.createElement('canvas');
  const konteks = kanvas.getContext('2d');

  for (let nomor = 1; nomor <= sumber.numPages; nomor += 1) {
    lapor(`Mengompres halaman ${nomor} dari ${sumber.numPages}...`);
    const halaman = await sumber.getPage(nomor);
    const dasar = halaman.getViewport({ scale: 1 });
    const skala = Math.min(1.35, 1650 / Math.max(dasar.width, dasar.height));
    const viewport = halaman.getViewport({ scale: skala });

    kanvas.width = Math.round(viewport.width);
    kanvas.height = Math.round(viewport.height);
    konteks.fillStyle = '#ffffff';
    konteks.fillRect(0, 0, kanvas.width, kanvas.height);
    await halaman.render({ canvasContext: konteks, viewport }).promise;

    const blobJpg = await new Promise(selesai => kanvas.toBlob(selesai, 'image/jpeg', 0.68));
    const gambar = await keluaran.embedJpg(await blobJpg.arrayBuffer());
    const halBaru = keluaran.addPage([dasar.width, dasar.height]);
    halBaru.drawImage(gambar, { x: 0, y: 0, width: dasar.width, height: dasar.height });
  }

  const bytes = await keluaran.save({ useObjectStreams: true });
  if (bytes.byteLength >= berkas.size) {
    return { berkas, dikompres: false };
  }
  return {
    berkas: new File([bytes], berkas.name, { type: 'application/pdf' }),
    dikompres: true
  };
}

function namaJenis(kode) {
  return state.manifest.jenis_pemilihan.find(item => item.kode === kode)?.nama || kode;
}

function versiBerikutnya(tahun, jenis, kecamatan) {
  const cocok = state.manifest.dokumen.filter(dok => dok.tahun === tahun && dok.jenis === jenis && dok.kecamatan === kecamatan);
  return cocok.reduce((tertinggi, dok) => Math.max(tertinggi, Number(dok.versi) || 0), 0) + 1;
}

function renderKelengkapan() {
  const terverifikasi = state.manifest.dokumen.filter(dok => dok.status === 'Terverifikasi').length;
  const target = state.manifest.kecamatan.length * state.manifest.jenis_pemilihan.length;
  el.ringkasKelengkapan.textContent = `${terverifikasi} dari ${target} dokumen (${Math.round((terverifikasi / target) * 100)}%) berstatus Terverifikasi. Status lain tidak tayang di portal publik.`;
}

function isiPilihan() {
  el.jenis.innerHTML = state.manifest.jenis_pemilihan
    .map(item => `<option value="${item.kode}">${item.nama}</option>`).join('');
  el.kecamatan.innerHTML = state.manifest.kecamatan
    .map(item => `<option value="${item.kode}">${item.nama}</option>`).join('');
}

async function periksaSesi() {
  const pengawas = new AbortController();
  const batas = window.setTimeout(() => pengawas.abort(), 8000);

  try {
    const respons = await fetch('/api/sesi', {
      credentials: 'same-origin',
      cache: 'no-store',
      signal: pengawas.signal
    });
    if (!respons.ok) {
      throw new Error(`API sesi mengembalikan HTTP ${respons.status}`);
    }

    const data = await respons.json();
    el.statusHalaman.hidden = true;
    el.panelMasuk.hidden = data.masuk;
    el.areaKerja.hidden = !data.masuk;
    el.keluar.hidden = !data.masuk;
  } catch (galat) {
    const timeout = galat instanceof DOMException && galat.name === 'AbortError';
    const detail = timeout
      ? 'Pemeriksaan sesi waktu habis setelah 8 detik.'
      : 'API sesi tidak dapat dijangkau atau deploy Vercel belum memuat route /api/sesi.';
    pesan(el.statusHalaman, detail, 'galat');
  } finally {
    window.clearTimeout(batas);
  }
}

function bersihkanPratinjau() {
  state.hash = null;
  state.galat = false;
  el.pratinjau.hidden = true;
  el.pratinjau.innerHTML = '';
}

async function pratinjau(berkas) {
  bersihkanPratinjau();
  if (!berkas) return;
  if (!state.manifest) {
    state.galat = true;
    pesan(el.pesanUnggah, 'manifest.json belum selesai dimuat. Muat ulang halaman jika terus terjadi.', 'galat');
    return;
  }

  if (berkas.size > BATAS_UKURAN) {
    state.galat = true;
    pesan(el.pesanUnggah, `Ukuran ${formatBytes(berkas.size)} melebihi batas ${formatBytes(BATAS_UKURAN)}.`, 'galat');
    return;
  }
  if ((await berkas.slice(0, 5).text()) !== '%PDF-') {
    state.galat = true;
    pesan(el.pesanUnggah, 'Berkas ini bukan PDF.', 'galat');
    return;
  }

  pesan(el.pesanUnggah, 'Menghitung hash berkas...', 'proses');
  state.hash = await sha256Hex(berkas);
  if (state.galat) return;

  const duplikat = state.manifest.dokumen.find(dok => dok.hash_sha256 === state.hash);
  if (duplikat) {
    state.galat = true;
    pesan(el.pesanUnggah, `Berkas ini sudah terunggah sebagai ${duplikat.id} (${duplikat.status}).`, 'galat');
    return;
  }

  const tahun = Number(el.tahun.value);
  const jenis = el.jenis.value;
  const kecamatan = el.kecamatan.value;
  const versi = versiBerikutnya(tahun, jenis, kecamatan);

  el.pratinjau.hidden = false;
  el.pratinjau.innerHTML = `
    <dt>Nama berkas</dt><dd>${escapeHtml(POLA_NAMA(tahun, jenis, kecamatan, versi))}</dd>
    <dt>Jenis</dt><dd>${escapeHtml(namaJenis(jenis))}</dd>
    <dt>Ukuran</dt><dd>${escapeHtml(formatBytes(berkas.size))}</dd>
    <dt>Hash SHA-256</dt><dd>${escapeHtml(state.hash)}</dd>
    <dt>Status</dt><dd>Terverifikasi (langsung tayang)</dd>`;
  pesan(el.pesanUnggah, 'Berkas siap diunggah.', 'berhasil');
}

el.formMasuk.addEventListener('submit', async peristiwa => {
  peristiwa.preventDefault();
  const tombol = el.formMasuk.querySelector('button[type="submit"]');
  tombol.disabled = true;
  pesan(el.pesanMasuk, 'Memeriksa sandi...', 'proses');
  try {
    const respons = await fetch('/api/masuk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ sandi: el.sandi.value })
    });

    const data = await bacaRespons(respons);
    if (!respons.ok) {
      pesan(el.pesanMasuk, data.pesan || `Tidak dapat masuk (HTTP ${respons.status}).`, 'galat');
      return;
    }
    el.sandi.value = '';
    pesan(el.pesanMasuk, '');
    await periksaSesi();
    el.berkas.focus();
  } catch {
    pesan(el.pesanMasuk, 'Tidak dapat menghubungi server.', 'galat');
  } finally {
    tombol.disabled = false;
  }
});

el.keluar.addEventListener('click', async () => {
  await fetch('/api/keluar', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
  await periksaSesi();
});

el.berkas.addEventListener('change', () => pratinjau(el.berkas.files[0]));
[el.tahun, el.jenis, el.kecamatan].forEach(select => select.addEventListener('change', () => pratinjau(el.berkas.files[0])));

el.formUnggah.addEventListener('submit', async peristiwa => {
  peristiwa.preventDefault();
  if (!state.manifest) {
    pesan(el.pesanUnggah, 'manifest.json belum dimuat.', 'galat');
    return;
  }
  const berkas = el.berkas.files[0];
  if (!berkas) {
    state.galat = true;
    pesan(el.pesanUnggah, 'Pilih berkas PDF dulu.', 'galat');
    return;
  }
  if (state.galat || !state.hash) {
    pesan(el.pesanUnggah, 'Berkas belum lolos pemeriksaan.', 'galat');
    return;
  }

  const tahun = Number(el.tahun.value);
  const jenis = el.jenis.value;
  const kecamatan = el.kecamatan.value;
  const versi = versiBerikutnya(tahun, jenis, kecamatan);

  const tombol = el.formUnggah.querySelector('button[type="submit"]');
  tombol.disabled = true;

  try {
    let berkasKirim = berkas;
    let infoKompres = '';
    if (el.kompres.checked) {
      try {
        const hasilKompres = await kompresPdf(berkas, teks => pesan(el.pesanUnggah, teks, 'proses'));
        berkasKirim = hasilKompres.berkas;
        if (hasilKompres.dikompres) {
          const hemat = Math.round((1 - berkasKirim.size / berkas.size) * 100);
          infoKompres = ` (dikompres ${formatBytes(berkas.size)} → ${formatBytes(berkasKirim.size)}, hemat ${hemat}%)`;
        }
      } catch {
        infoKompres = ' (kompresi dilewati, memakai berkas asli)';
      }
    }

    const muatan = new FormData();
    muatan.append('tahun', String(tahun));
    muatan.append('jenis', jenis);
    muatan.append('kecamatan', kecamatan);
    muatan.append('versi', String(versi));
    muatan.append('berkas', berkasKirim);

    pesan(el.pesanUnggah, `Mengunggah ${POLA_NAMA(tahun, jenis, kecamatan, versi)}${infoKompres}...`, 'proses');

    const respons = await fetch('/api/unggah', { method: 'POST', credentials: 'same-origin', body: muatan });
    const data = await bacaRespons(respons);
    if (respons.status === 401) {
      pesan(el.pesanUnggah, data.pesan || 'Sesi berakhir. Masuk ulang.', 'galat');
      await periksaSesi();
      return;
    }
    if (respons.status === 413) {
      pesan(el.pesanUnggah, data.pesan || 'Ukuran berkas melebihi batas unggah server (4,5 MB di Vercel). Aktifkan kompresi atau perkecil PDF dulu.', 'galat');
      return;
    }
    if (!respons.ok) {
      pesan(el.pesanUnggah, data.pesan || `Unggah gagal (HTTP ${respons.status}).`, 'galat');
      return;
    }

    const entri = data.entri;
    if (data.manifest) {
      state.manifest = data.manifest;
    } else if (entri) {
      state.manifest.dokumen.push(entri);
    }

    el.panelHasil.hidden = false;
    el.tautanPdf.href = entri.url_blob;
    el.daftarBaru.innerHTML = `
      <li><strong>${escapeHtml(entri.id)}</strong></li>
      <li>${escapeHtml(entri.url_blob)}</li>
      <li>${escapeHtml(entri.ukuran)} · ${escapeHtml(entri.hash_sha256)}</li>
      <li>Status: ${escapeHtml(entri.status)}</li>`;
    pesan(el.pesanUnggah, `Unggah selesai dan langsung tayang${infoKompres}.`, 'berhasil');

    el.formUnggah.reset();
    bersihkanPratinjau();
    renderKelengkapan();
    el.panelHasil.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch {
    pesan(el.pesanUnggah, 'Tidak dapat menghubungi server.', 'galat');
  } finally {
    tombol.disabled = false;
  }
});

periksaSesi();

async function muatManifest() {
  for (const url of ['/api/manifest', '/manifest.json']) {
    try {
      const respons = await fetch(url, { cache: 'no-store' });
      if (respons.ok) return await respons.json();
    } catch {
      // Coba sumber berikutnya.
    }
  }
  throw new Error('Manifest tidak dapat dibaca');
}

muatManifest()
  .then(data => {
    state.manifest = data;
    isiPilihan();
    renderKelengkapan();
  })
  .catch(() => {
    el.statusHalaman.hidden = true;
    pesan(el.ringkasKelengkapan, 'manifest.json tidak dapat dibaca.', 'galat');
  });

// Server sementara untuk menguji halaman admin tanpa deploy. Bukan bagian produksi.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const AKAR = resolve('.');
const TIPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };
const RUTE = {
  '/api/manifest': './api/manifest.js',
  '/api/dokumen': './api/dokumen.js',
  '/api/masuk': './api/masuk.js',
  '/api/keluar': './api/keluar.js',
  '/api/sesi': './api/sesi.js',
  '/api/unggah': './api/unggah.js'
};

createServer(async (permintaan, tanggapan) => {
  const url = new URL(permintaan.url, 'http://localhost:4173');
  try {
    const modul = RUTE[url.pathname];
    if (modul) {
      const { [permintaan.method]: penangan } = await import(modul);
      const web = new Request(url.href, {
        method: permintaan.method,
        headers: permintaan.headers,
        body: permintaan.method === 'GET' || permintaan.method === 'HEAD' ? undefined : permintaan,
        duplex: 'half'
      });
      const hasil = await penangan(web);
      const kepala = Object.fromEntries(hasil.headers);
      const cookie = hasil.headers.getSetCookie?.() ?? [];
      if (cookie.length) kepala['set-cookie'] = cookie;
      tanggapan.writeHead(hasil.status, kepala);
      tanggapan.end(Buffer.from(await hasil.arrayBuffer()));
      return;
    }

    let jalur = url.pathname === '/' ? '/index.html' : url.pathname;
    if (jalur.endsWith('/')) jalur += 'index.html';
    if (!extname(jalur)) jalur += '/index.html';
    const berkas = await readFile(join(AKAR, jalur));
    tanggapan.writeHead(200, { 'Content-Type': TIPE[extname(jalur)] || 'application/octet-stream' });
    tanggapan.end(berkas);
  } catch (galat) {
    tanggapan.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    tanggapan.end(`${galat.message}\n`);
  }
}).listen(4174, () => console.log('uji admin di http://localhost:4174/admin/'));

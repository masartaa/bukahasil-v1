import { createHmac, timingSafeEqual } from 'node:crypto';

const NAMA_COOKIE = 'bh_admin';
const UMUR_COOKIE = 60 * 60 * 8;

function kunci() {
  const nilai = process.env.ADMIN_SESSION_SECRET;
  if (!nilai) throw new Error('ADMIN_SESSION_SECRET belum diset');
  return nilai;
}

function tandaTangan(muatan) {
  return createHmac('sha256', kunci()).update(muatan).digest('base64url');
}

// Panjang disamakan lewat HMAC dulu supaya perbandingan tidak membocorkan panjang nilai.
function samaRahasia(a, b) {
  const kiri = createHmac('sha256', 'banding').update(String(a)).digest();
  const kanan = createHmac('sha256', 'banding').update(String(b)).digest();
  return timingSafeEqual(kiri, kanan);
}

export function terkonfigurasi() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_SESSION_SECRET);
}

export function sandiCocok(tebakan) {
  const diharapkan = process.env.ADMIN_PASSWORD;
  if (!diharapkan) return false;
  return samaRahasia(tebakan, diharapkan);
}

export function buatCookie(permintaan) {
  // Secure dimatikan di http supaya vercel dev di localhost tetap bisa menyimpan cookie.
  const protokol = permintaan.headers.get('x-forwarded-proto') || 'https';
  const samaran = protokol === 'https' ? '; Secure' : '';
  const kedaluwarsa = String(Date.now() + UMUR_COOKIE * 1000);
  return `${NAMA_COOKIE}=${kedaluwarsa}.${tandaTangan(kedaluwarsa)}; HttpOnly; SameSite=Strict; Path=/${samaran}; Max-Age=${UMUR_COOKIE}`;
}

export function sudahMasuk(permintaan) {
  if (!process.env.ADMIN_SESSION_SECRET) return false;
  const mentah = permintaan.headers.get('cookie') || '';
  const cocok = mentah.match(new RegExp(`(?:^|;\\s*)${NAMA_COOKIE}=([^;]+)`));
  if (!cocok) return false;
  const [kedaluwarsa, tanda] = cocok[1].split('.');
  if (!kedaluwarsa || !tanda || Number(kedaluwarsa) < Date.now()) return false;
  return samaRahasia(tanda, tandaTangan(kedaluwarsa));
}

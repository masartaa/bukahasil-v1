import { buatCookie, sandiCocok, terkonfigurasi } from './_auth.js';
import { kirimResponsVercel, tulisResponsVercel } from './_vercel.js';

export async function POST(permintaan) {
  if (!terkonfigurasi()) {
    return Response.json({ pesan: 'Server belum dikonfigurasi. Set ADMIN_PASSWORD dan ADMIN_SESSION_SECRET.' }, { status: 503 });
  }

  const muatan = await permintaan.json().catch(() => ({}));
  if (!sandiCocok(muatan.sandi || '')) {
    return Response.json({ pesan: 'Sandi salah' }, { status: 401 });
  }

  return Response.json({ pesan: 'Masuk berhasil' }, { headers: { 'Set-Cookie': buatCookie(permintaan) } });
}

export default async function handler(permintaanNode, tanggapanNode) {
  const hasil = await kirimResponsVercel(POST, permintaanNode, 'POST');
  return tulisResponsVercel(hasil, tanggapanNode);
}

import { kirimResponsVercel, tulisResponsVercel } from './_vercel.js';

export async function POST(permintaan) {
  const protokol = permintaan.headers.get('x-forwarded-proto') || 'https';
  const samaran = protokol === 'https' ? '; Secure' : '';
  return Response.json({ pesan: 'Keluar' }, {
    headers: { 'Set-Cookie': `bh_admin=; HttpOnly; SameSite=Strict; Path=/${samaran}; Max-Age=0` }
  });
}

export default async function handler(permintaanNode, tanggapanNode) {
  const hasil = await kirimResponsVercel(POST, permintaanNode, 'POST');
  return tulisResponsVercel(hasil, tanggapanNode);
}

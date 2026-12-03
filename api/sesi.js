import { sudahMasuk } from './_auth.js';
import { kirimResponsVercel, tulisResponsVercel } from './_vercel.js';

export async function GET(permintaan) {
  return Response.json({ masuk: sudahMasuk(permintaan) });
}

export default async function handler(permintaanNode, tanggapanNode) {
  const hasil = await kirimResponsVercel(GET, permintaanNode, 'GET');
  return tulisResponsVercel(hasil, tanggapanNode);
}

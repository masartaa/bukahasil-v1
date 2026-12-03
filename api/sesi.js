import { sudahMasuk } from './_auth.js';

export async function GET(permintaan) {
  return Response.json({ masuk: sudahMasuk(permintaan) });
}

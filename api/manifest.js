import { bacaManifest, bacaManifestLokal } from './_manifest.js';
import { kirimResponsVercel, tulisResponsVercel } from './_vercel.js';

export async function GET() {
  try {
    const manifest = await bacaManifest();
    return Response.json(manifest, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    const fallback = await bacaManifestLokal();
    return Response.json(fallback, { headers: { 'Cache-Control': 'no-store' } });
  }
}

export default async function handler(permintaanNode, tanggapanNode) {
  const hasil = await kirimResponsVercel(GET, permintaanNode, 'GET');
  return tulisResponsVercel(hasil, tanggapanNode);
}

import { readFile } from 'node:fs/promises';
import { put, head, BlobNotFoundError } from '@vercel/blob';

const NAMA_MANIFEST = 'manifest.json';
const PATH_LOKAL = new URL('../manifest.json', import.meta.url);

export async function bacaManifestLokal() {
  return JSON.parse(await readFile(PATH_LOKAL, 'utf8'));
}

export async function bacaManifest(token = process.env.BLOB_READ_WRITE_TOKEN) {
  if (token) {
    try {
      const meta = await head(NAMA_MANIFEST, { token });
      const respons = await fetch(`${meta.url}?t=${Date.now()}`, { cache: 'no-store' });
      if (respons.ok) return await respons.json();
    } catch (galat) {
      if (!(galat instanceof BlobNotFoundError)) throw galat;
    }
  }
  return bacaManifestLokal();
}

export async function simpanManifest(manifest, token = process.env.BLOB_READ_WRITE_TOKEN) {
  return put(NAMA_MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`, {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
    token
  });
}

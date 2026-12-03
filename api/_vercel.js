export async function kirimResponsVercel(handler, permintaanNode, metodeDiizinkan) {
  const metode = permintaanNode.method || 'GET';
  if (metodeDiizinkan && metode !== metodeDiizinkan) {
    return Response.json(
      { pesan: 'Metode tidak diizinkan.' },
      { status: 405, headers: { Allow: metodeDiizinkan } }
    );
  }

  const host = permintaanNode.headers.host || 'localhost';
  const protokol = permintaanNode.headers['x-forwarded-proto'] || 'https';
  const headers = new Headers();

  for (const [nama, nilai] of Object.entries(permintaanNode.headers)) {
    if (nilai !== undefined) headers.set(nama, Array.isArray(nilai) ? nilai.join(', ') : String(nilai));
  }

  let body;
  if (metode !== 'GET' && metode !== 'HEAD') {
    // Vercel sudah mem-parse req.body untuk JSON/form-urlencoded sehingga stream req bisa sudah habis.
    if (permintaanNode.body !== undefined && permintaanNode.body !== null) {
      if (Buffer.isBuffer(permintaanNode.body)) {
        body = permintaanNode.body;
      } else if (typeof permintaanNode.body === 'string') {
        body = Buffer.from(permintaanNode.body);
      } else {
        body = Buffer.from(JSON.stringify(permintaanNode.body));
        if (!headers.has('content-type')) headers.set('content-type', 'application/json');
      }
    } else {
      const chunks = [];
      for await (const chunk of permintaanNode) chunks.push(chunk);
      body = Buffer.concat(chunks);
    }
  }

  const permintaanWeb = new Request(`${protokol}://${host}${permintaanNode.url || '/'}`, {
    method: metode,
    headers,
    body: body && body.length ? body : undefined
  });

  return handler(permintaanWeb);
}

export function tulisResponsVercel(hasil, tanggapanNode) {
  for (const [nama, nilai] of hasil.headers) {
    tanggapanNode.setHeader(nama, nilai);
  }
  const cookie = hasil.headers.getSetCookie?.();
  if (cookie?.length) tanggapanNode.setHeader('Set-Cookie', cookie);
  tanggapanNode.status(hasil.status);
  return hasil.arrayBuffer().then(buffer => {
    if (buffer.byteLength) tanggapanNode.send(Buffer.from(buffer));
    else tanggapanNode.end();
  });
}

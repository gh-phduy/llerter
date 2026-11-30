// No persistent storage: the posted JPEG is returned as a downloadable response.
const MAX_BODY = 8 * 1024 * 1024;
export async function onRequest({ request }) {
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
  const fail = (text, status) => new Response(text, { status, headers });
  if (request.method !== 'POST') return fail('Use the download button on /zalo-download/.', 405);
  if (request.headers.get('origin') !== new URL(request.url).origin) return fail('Invalid origin.', 403);
  if (!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) return fail('Invalid form.', 415);
  if (!request.body) return fail('Missing image.', 400);
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_BODY) { await reader.cancel(); return fail('Image too large. Go back and try again.', 413); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    const form = new URLSearchParams(new TextDecoder().decode(bytes));
    const image = form.get('image') || '';
    if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(image)) return fail('Invalid JPEG.', 400);
    const decoded = Uint8Array.from(atob(image.slice(23)), char => char.charCodeAt(0));
    if (decoded[0] !== 255 || decoded[1] !== 216 || decoded[2] !== 255 || decoded.at(-2) !== 255 || decoded.at(-1) !== 217) return fail('Invalid JPEG.', 400);
    const name = (form.get('filename') || 'Thiep-Moi-ACTA.jpg').replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 120);
    return new Response(decoded, { headers: { ...headers,
      'Content-Type': 'image/jpeg',
      'Content-Disposition': `attachment; filename="${name.endsWith('.jpg') ? name : 'Thiep-Moi-ACTA.jpg'}"`,
    } });
  } catch {
    return fail('Cannot download image. Go back and try again.', 400);
  }
}

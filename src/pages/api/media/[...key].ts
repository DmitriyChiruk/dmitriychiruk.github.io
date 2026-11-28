import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ params, request, locals }) => {
  const key = params.key;
  if (!key) {
    return new Response('Missing media key', { status: 400 });
  }

  const bucket = locals.runtime?.env?.MEDIA;
  if (!bucket) {
    return new Response('R2 bucket not configured', { status: 500 });
  }

  try {
    const rangeHeader = request.headers.get('Range');

    if (rangeHeader) {
      const head = await bucket.head(key);
      if (!head) return new Response('Not found', { status: 404 });

      const size = head.size;
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match) {
        return new Response('Invalid Range', { status: 416 });
      }

      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;

      if (start >= size || start > end) {
        return new Response('Range Not Satisfiable', {
          status: 416,
          headers: { 'Content-Range': `bytes */${size}` },
        });
      }

      const length = end - start + 1;
      const object = await bucket.get(key, { range: { offset: start, length } });
      if (!object) return new Response('Not found', { status: 404 });

      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
      headers.set('Content-Length', String(length));
      headers.set('Accept-Ranges', 'bytes');
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      if (object.httpEtag) headers.set('ETag', object.httpEtag);

      return new Response(object.body, { status: 206, headers });
    }

    const object = await bucket.get(key);
    if (!object) {
      return new Response('Not found', { status: 404 });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    if (object.httpEtag) headers.set('ETag', object.httpEtag);
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/octet-stream');
    }

    return new Response(object.body, { status: 200, headers });
  } catch (err) {
    console.error('[R2] Error serving media:', err);
    return new Response('Failed to load media', { status: 500 });
  }
};

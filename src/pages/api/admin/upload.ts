import type { APIRoute } from 'astro';
import { isAdminAuthenticated, jsonResponse } from '@/lib/auth';

const ALLOWED_PREFIXES = ['image/', 'video/', 'application/pdf'];
const MAX_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB (R2 supports much more, safe limit for Pages Functions)

export const POST: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);

  if (!env?.MEDIA) {
    return jsonResponse({ error: 'R2 MEDIA bucket is not configured.' }, 500);
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const folder = String(formData.get('folder') || 'uploads').replace(/[^a-zA-Z0-9_-]/g, '');

    if (!(file instanceof File)) {
      return jsonResponse({ error: 'No file provided.' }, 400);
    }

    const contentType = file.type || 'application/octet-stream';
    const isAllowed = ALLOWED_PREFIXES.some((p) => contentType.startsWith(p));
    if (!isAllowed) {
      return jsonResponse(
        { error: `Unsupported file type: ${contentType}. Allowed: images, videos, PDF.` },
        400
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return jsonResponse({ error: 'File exceeds 100 MB upload limit.' }, 400);
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `${folder}/${Date.now()}-${safeName}`;

    await env.MEDIA.put(key, await file.arrayBuffer(), {
      httpMetadata: {
        contentType,
      },
    });

    return jsonResponse({
      ok: true,
      key,
      url: `/api/media/${key}`,
      contentType,
      size: file.size,
    });
  } catch (err) {
    console.error('[Upload] Failed:', err);
    return jsonResponse({ error: 'Upload failed.' }, 500);
  }
};

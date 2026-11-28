import type { APIRoute } from 'astro';
import { buildSessionCookie, computeSessionToken, jsonResponse } from '@/lib/auth';

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const { password } = (await request.json()) as { password?: string };
    const expectedPassword = locals.runtime?.env?.ADMIN_PASSWORD;

    if (!expectedPassword) {
      return jsonResponse(
        { error: 'Password login is disabled. Use Cloudflare Access or set ADMIN_PASSWORD.' },
        403
      );
    }

    if (!password || password !== expectedPassword) {
      return jsonResponse({ error: 'Invalid password.' }, 401);
    }

    const token = await computeSessionToken(expectedPassword);
    const isHttps = new URL(request.url).protocol === 'https:';

    return jsonResponse(
      { ok: true },
      200,
      { 'Set-Cookie': buildSessionCookie(token, isHttps) }
    );
  } catch {
    return jsonResponse({ error: 'Invalid request body.' }, 400);
  }
};

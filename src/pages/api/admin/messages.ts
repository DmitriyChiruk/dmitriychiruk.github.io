import type { APIRoute } from 'astro';
import { isAdminAuthenticated, jsonResponse } from '@/lib/auth';
import { ensureMessagesReadColumn } from '@/lib/db';

export const PATCH: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  try {
    await ensureMessagesReadColumn(env.DB);
    const body = (await request.json()) as { id?: number; isRead?: boolean };
    const id = Number(body.id);
    if (!id) return jsonResponse({ error: 'Message id is required' }, 400);

    await env.DB.prepare('UPDATE contact_messages SET is_read = ? WHERE id = ?')
      .bind(body.isRead ? 1 : 0, id)
      .run();

    return jsonResponse({ ok: true });
  } catch (err) {
    console.error('[Admin Messages PATCH]', err);
    return jsonResponse({ error: 'Failed to update message' }, 500);
  }
};

export const DELETE: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  try {
    await ensureMessagesReadColumn(env.DB);
    const url = new URL(request.url);
    const mode = url.searchParams.get('mode');

    if (mode === 'read') {
      await env.DB.prepare('DELETE FROM contact_messages WHERE is_read = 1').run();
      return jsonResponse({ ok: true });
    }

    const id = Number(url.searchParams.get('id'));
    if (!id) return jsonResponse({ error: 'Missing id' }, 400);

    await env.DB.prepare('DELETE FROM contact_messages WHERE id = ?').bind(id).run();
    return jsonResponse({ ok: true });
  } catch (err) {
    console.error('[Admin Messages DELETE]', err);
    return jsonResponse({ error: 'Failed to delete message' }, 500);
  }
};

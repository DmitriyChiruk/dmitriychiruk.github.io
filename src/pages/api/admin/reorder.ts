import type { APIRoute } from 'astro';
import { isAdminAuthenticated, jsonResponse } from '@/lib/auth';

const ALLOWED_TABLES = new Set(['projects', 'experience', 'education', 'credentials']);

export const POST: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  try {
    const body = (await request.json()) as { table?: string; ids?: unknown };
    const table = String(body.table ?? '');
    if (!ALLOWED_TABLES.has(table)) {
      return jsonResponse({ error: 'Invalid table' }, 400);
    }

    if (!Array.isArray(body.ids) || body.ids.length === 0) {
      return jsonResponse({ error: 'ids array is required' }, 400);
    }

    const ids = body.ids.map(Number).filter((n) => Number.isInteger(n) && n > 0);
    if (!ids.length) {
      return jsonResponse({ error: 'No valid ids provided' }, 400);
    }

    const statements = ids.map((id, idx) =>
      env.DB.prepare(`UPDATE ${table} SET sort_order = ? WHERE id = ?`).bind(idx + 1, id)
    );

    await env.DB.batch(statements);
    return jsonResponse({ ok: true });
  } catch (err) {
    console.error('[Admin Reorder] Error:', err);
    return jsonResponse({ error: 'Failed to save order' }, 500);
  }
};

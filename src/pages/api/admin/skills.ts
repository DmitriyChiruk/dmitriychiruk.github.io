import type { APIRoute } from 'astro';
import { isAdminAuthenticated, jsonResponse } from '@/lib/auth';
import type { SkillItem } from '@/lib/types';

export const POST: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  const s = (await request.json()) as Partial<SkillItem>;
  if (!s.name || !s.category) return jsonResponse({ error: 'Category and name required' }, 400);

  const res = await env.DB.prepare(
    'INSERT INTO skills (category, name, level, visible, sort_order) VALUES (?, ?, ?, ?, ?)'
  )
    .bind(
      String(s.category).trim(),
      String(s.name).trim(),
      String(s.level ?? '').trim(),
      s.visible === false ? 0 : 1,
      Number(s.sortOrder ?? 0)
    )
    .run();

  return jsonResponse({ ok: true, id: res.meta.last_row_id });
};

export const PUT: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  const s = (await request.json()) as Partial<SkillItem>;
  if (!s.id) return jsonResponse({ error: 'Skill id required' }, 400);

  await env.DB.prepare(
    'UPDATE skills SET category = ?, name = ?, level = ?, visible = ?, sort_order = ? WHERE id = ?'
  )
    .bind(
      String(s.category ?? 'Other').trim(),
      String(s.name ?? '').trim(),
      String(s.level ?? '').trim(),
      s.visible === false ? 0 : 1,
      Number(s.sortOrder ?? 0),
      Number(s.id)
    )
    .run();

  return jsonResponse({ ok: true });
};

export const DELETE: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!id) return jsonResponse({ error: 'Missing id' }, 400);

  await env.DB.prepare('DELETE FROM skills WHERE id = ?').bind(id).run();
  return jsonResponse({ ok: true });
};

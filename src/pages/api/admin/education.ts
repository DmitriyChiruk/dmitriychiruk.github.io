import type { APIRoute } from 'astro';
import { isAdminAuthenticated, jsonResponse } from '@/lib/auth';
import type { EducationItem } from '@/lib/types';

export const POST: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  const e = (await request.json()) as Partial<EducationItem>;
  if (!e.institution || !e.title) {
    return jsonResponse({ error: 'Institution and title are required' }, 400);
  }

  const res = await env.DB.prepare(
    `INSERT INTO education (kind, period, institution, title, description, credential_id, visible, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      e.kind === 'course' ? 'course' : 'university',
      String(e.period ?? '').trim(),
      String(e.institution).trim(),
      String(e.title).trim(),
      String(e.description ?? '').trim(),
      String(e.credentialId ?? '').trim(),
      e.visible === false ? 0 : 1,
      Number(e.sortOrder ?? 0)
    )
    .run();

  return jsonResponse({ ok: true, id: res.meta.last_row_id });
};

export const PUT: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  const e = (await request.json()) as Partial<EducationItem>;
  if (!e.id) return jsonResponse({ error: 'Education id required' }, 400);

  await env.DB.prepare(
    `UPDATE education SET kind = ?, period = ?, institution = ?, title = ?,
     description = ?, credential_id = ?, visible = ?, sort_order = ? WHERE id = ?`
  )
    .bind(
      e.kind === 'course' ? 'course' : 'university',
      String(e.period ?? '').trim(),
      String(e.institution ?? '').trim(),
      String(e.title ?? '').trim(),
      String(e.description ?? '').trim(),
      String(e.credentialId ?? '').trim(),
      e.visible === false ? 0 : 1,
      Number(e.sortOrder ?? 0),
      Number(e.id)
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

  await env.DB.prepare('DELETE FROM education WHERE id = ?').bind(id).run();
  return jsonResponse({ ok: true });
};

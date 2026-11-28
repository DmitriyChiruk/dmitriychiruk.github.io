import type { APIRoute } from 'astro';
import { isAdminAuthenticated, jsonResponse } from '@/lib/auth';
import type { ExperienceItem } from '@/lib/types';

export const POST: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  try {
    const e = (await request.json()) as Partial<ExperienceItem>;
    if (!e.position || !e.company) {
      return jsonResponse({ error: 'Position and company are required' }, 400);
    }

    const res = await env.DB.prepare(
      `INSERT INTO experience (
        period, position, company, company_url, details_json,
        checklist_title, checklist_json, tags_json, visible, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        String(e.period ?? '').trim(),
        String(e.position ?? '').trim(),
        String(e.company ?? '').trim(),
        String(e.companyUrl ?? '').trim(),
        JSON.stringify(Array.isArray(e.details) ? e.details : []),
        String(e.checklistTitle ?? '').trim(),
        JSON.stringify(Array.isArray(e.checklist) ? e.checklist : []),
        JSON.stringify(Array.isArray(e.tags) ? e.tags : []),
        e.visible === false ? 0 : 1,
        Number(e.sortOrder ?? 0)
      )
      .run();

    return jsonResponse({ ok: true, id: res.meta.last_row_id });
  } catch (err) {
    console.error('[Admin Experience POST]', err);
    return jsonResponse({ error: 'Failed to create experience' }, 500);
  }
};

export const PUT: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  try {
    const e = (await request.json()) as Partial<ExperienceItem>;
    if (!e.id) return jsonResponse({ error: 'Experience id is required' }, 400);

    await env.DB.prepare(
      `UPDATE experience SET
        period = ?, position = ?, company = ?, company_url = ?, details_json = ?,
        checklist_title = ?, checklist_json = ?, tags_json = ?, visible = ?,
        sort_order = ?, updated_at = datetime('now')
      WHERE id = ?`
    )
      .bind(
        String(e.period ?? '').trim(),
        String(e.position ?? '').trim(),
        String(e.company ?? '').trim(),
        String(e.companyUrl ?? '').trim(),
        JSON.stringify(Array.isArray(e.details) ? e.details : []),
        String(e.checklistTitle ?? '').trim(),
        JSON.stringify(Array.isArray(e.checklist) ? e.checklist : []),
        JSON.stringify(Array.isArray(e.tags) ? e.tags : []),
        e.visible === false ? 0 : 1,
        Number(e.sortOrder ?? 0),
        Number(e.id)
      )
      .run();

    return jsonResponse({ ok: true });
  } catch (err) {
    console.error('[Admin Experience PUT]', err);
    return jsonResponse({ error: 'Failed to update experience' }, 500);
  }
};

export const DELETE: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!id) return jsonResponse({ error: 'Missing id' }, 400);

  await env.DB.prepare('DELETE FROM experience WHERE id = ?').bind(id).run();
  return jsonResponse({ ok: true });
};

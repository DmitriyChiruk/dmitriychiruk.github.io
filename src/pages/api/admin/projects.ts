import type { APIRoute } from 'astro';
import { isAdminAuthenticated, jsonResponse } from '@/lib/auth';
import { slugify } from '@/lib/db';
import type { Project } from '@/lib/types';

export const POST: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  try {
    const p = (await request.json()) as Partial<Project>;
    const title = String(p.title ?? '').trim();
    if (!title) return jsonResponse({ error: 'Project title is required' }, 400);

    const slug = slugify(p.slug || title);
    const previewType = p.previewType === 'video' ? 'video' : 'image';

    const res = await env.DB.prepare(
      `INSERT INTO projects (
        slug, title, subtitle, description, tags_json,
        preview_url, preview_type, media_json, repo_url, demo_url,
        featured, visible, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        slug,
        title,
        String(p.subtitle ?? '').trim(),
        String(p.description ?? '').trim(),
        JSON.stringify(Array.isArray(p.tags) ? p.tags : []),
        String(p.previewUrl ?? '').trim(),
        previewType,
        JSON.stringify(Array.isArray(p.media) ? p.media : []),
        String(p.repoUrl ?? '').trim(),
        String(p.demoUrl ?? '').trim(),
        p.featured ? 1 : 0,
        p.visible === false ? 0 : 1,
        Number(p.sortOrder ?? 0)
      )
      .run();

    return jsonResponse({ ok: true, id: res.meta.last_row_id, slug });
  } catch (err) {
    console.error('[Admin Projects POST]', err);
    return jsonResponse({ error: 'Failed to create project (slug must be unique)' }, 500);
  }
};

export const PUT: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  try {
    const p = (await request.json()) as Partial<Project>;
    if (!p.id) return jsonResponse({ error: 'Project id is required' }, 400);

    const title = String(p.title ?? '').trim();
    const slug = slugify(p.slug || title);
    const previewType = p.previewType === 'video' ? 'video' : 'image';

    await env.DB.prepare(
      `UPDATE projects SET
        slug = ?, title = ?, subtitle = ?, description = ?, tags_json = ?,
        preview_url = ?, preview_type = ?, media_json = ?, repo_url = ?, demo_url = ?,
        featured = ?, visible = ?, sort_order = ?, updated_at = datetime('now')
      WHERE id = ?`
    )
      .bind(
        slug,
        title,
        String(p.subtitle ?? '').trim(),
        String(p.description ?? '').trim(),
        JSON.stringify(Array.isArray(p.tags) ? p.tags : []),
        String(p.previewUrl ?? '').trim(),
        previewType,
        JSON.stringify(Array.isArray(p.media) ? p.media : []),
        String(p.repoUrl ?? '').trim(),
        String(p.demoUrl ?? '').trim(),
        p.featured ? 1 : 0,
        p.visible === false ? 0 : 1,
        Number(p.sortOrder ?? 0),
        Number(p.id)
      )
      .run();

    return jsonResponse({ ok: true });
  } catch (err) {
    console.error('[Admin Projects PUT]', err);
    return jsonResponse({ error: 'Failed to update project' }, 500);
  }
};

export const DELETE: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!id) return jsonResponse({ error: 'Missing id' }, 400);

  await env.DB.prepare('DELETE FROM projects WHERE id = ?').bind(id).run();
  return jsonResponse({ ok: true });
};

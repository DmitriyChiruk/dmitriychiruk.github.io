import type { APIRoute } from 'astro';
import { isAdminAuthenticated, jsonResponse } from '@/lib/auth';
import type { CredentialItem } from '@/lib/types';

export const POST: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  const c = (await request.json()) as Partial<CredentialItem>;
  if (!c.title) return jsonResponse({ error: 'Title is required' }, 400);

  const res = await env.DB.prepare(
    `INSERT INTO credentials (
      kind, title, issuer, issued_date, credential_id, verify_url,
      description, image_url, visible, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      c.kind === 'diploma' ? 'diploma' : 'certificate',
      String(c.title).trim(),
      String(c.issuer ?? '').trim(),
      String(c.issuedDate ?? '').trim(),
      String(c.credentialId ?? '').trim(),
      String(c.verifyUrl ?? '').trim(),
      String(c.description ?? '').trim(),
      String(c.imageUrl ?? '').trim(),
      c.visible === false ? 0 : 1,
      Number(c.sortOrder ?? 0)
    )
    .run();

  return jsonResponse({ ok: true, id: res.meta.last_row_id });
};

export const PUT: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  const c = (await request.json()) as Partial<CredentialItem>;
  if (!c.id) return jsonResponse({ error: 'Credential id required' }, 400);

  await env.DB.prepare(
    `UPDATE credentials SET
      kind = ?, title = ?, issuer = ?, issued_date = ?, credential_id = ?,
      verify_url = ?, description = ?, image_url = ?, visible = ?, sort_order = ?
     WHERE id = ?`
  )
    .bind(
      c.kind === 'diploma' ? 'diploma' : 'certificate',
      String(c.title ?? '').trim(),
      String(c.issuer ?? '').trim(),
      String(c.issuedDate ?? '').trim(),
      String(c.credentialId ?? '').trim(),
      String(c.verifyUrl ?? '').trim(),
      String(c.description ?? '').trim(),
      String(c.imageUrl ?? '').trim(),
      c.visible === false ? 0 : 1,
      Number(c.sortOrder ?? 0),
      Number(c.id)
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

  await env.DB.prepare('DELETE FROM credentials WHERE id = ?').bind(id).run();
  return jsonResponse({ ok: true });
};

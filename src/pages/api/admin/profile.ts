import type { APIRoute } from 'astro';
import { isAdminAuthenticated, jsonResponse } from '@/lib/auth';
import type { Profile } from '@/lib/types';

export const PUT: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env?.DB) return jsonResponse({ error: 'DB not configured' }, 500);

  try {
    const p = (await request.json()) as Partial<Profile>;

    await env.DB.prepare(
      `INSERT INTO profile (
        id, first_name, last_name, title, tagline, summary_json, photo_url,
        birth_date, location_from, location_live_in, cv_url, cv_filename,
        email, availability_status, social_links_json, updated_at
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        first_name = excluded.first_name,
        last_name = excluded.last_name,
        title = excluded.title,
        tagline = excluded.tagline,
        summary_json = excluded.summary_json,
        photo_url = excluded.photo_url,
        birth_date = excluded.birth_date,
        location_from = excluded.location_from,
        location_live_in = excluded.location_live_in,
        cv_url = excluded.cv_url,
        cv_filename = excluded.cv_filename,
        email = excluded.email,
        availability_status = excluded.availability_status,
        social_links_json = excluded.social_links_json,
        updated_at = datetime('now')`
    )
      .bind(
        String(p.firstName ?? '').trim(),
        String(p.lastName ?? '').trim(),
        String(p.title ?? '').trim(),
        String(p.tagline ?? '').trim(),
        JSON.stringify(Array.isArray(p.summary) ? p.summary : []),
        String(p.photoUrl ?? '').trim(),
        String(p.birthDate ?? '').trim(),
        String(p.locationFrom ?? '').trim(),
        String(p.locationLiveIn ?? '').trim(),
        String(p.cvUrl ?? '').trim(),
        String(p.cvFilename ?? 'Dmytro_Chyruk_CV.pdf').trim(),
        String(p.email ?? '').trim(),
        String(p.availabilityStatus ?? '').trim(),
        JSON.stringify(Array.isArray(p.socialLinks) ? p.socialLinks : [])
      )
      .run();

    return jsonResponse({ ok: true });
  } catch (err) {
    console.error('[Admin Profile] Error:', err);
    return jsonResponse({ error: 'Failed to update profile' }, 500);
  }
};

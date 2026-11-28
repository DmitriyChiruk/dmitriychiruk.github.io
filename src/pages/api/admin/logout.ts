import type { APIRoute } from 'astro';
import { buildLogoutCookie, jsonResponse } from '@/lib/auth';

export const POST: APIRoute = async () => {
  return jsonResponse({ ok: true }, 200, { 'Set-Cookie': buildLogoutCookie() });
};

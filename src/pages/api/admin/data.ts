import type { APIRoute } from 'astro';
import { isAdminAuthenticated, jsonResponse } from '@/lib/auth';
import { getContactMessages, getPortfolioData } from '@/lib/db';

export const GET: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  const auth = await isAdminAuthenticated(request, env);
  if (!auth.ok) return jsonResponse({ error: 'Unauthorized' }, 401);

  const [portfolio, messages] = await Promise.all([
    getPortfolioData(env?.DB, { includeHidden: true }),
    getContactMessages(env?.DB),
  ]);

  return jsonResponse({ ...portfolio, messages, auth });
};

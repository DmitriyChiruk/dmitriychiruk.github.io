const COOKIE_NAME = 'portfolio_admin_session';

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function computeSessionToken(password: string): Promise<string> {
  return sha256Hex(`portfolio-v2-admin::${password}`);
}

export async function isAdminAuthenticated(
  request: Request,
  env: { ADMIN_PASSWORD?: string; CF_ACCESS_ALLOWED_EMAIL?: string } | undefined
): Promise<{
  ok: boolean;
  via: 'cloudflare-access' | 'cookie' | 'dev-open' | 'none';
  user?: string;
}> {
  // 1. Cloudflare Access (recommended in production for /admin & /api/admin/*)
  // Requires BOTH Cloudflare Access headers AND an explicitly configured CF_ACCESS_ALLOWED_EMAIL
  const allowedEmail = (env?.CF_ACCESS_ALLOWED_EMAIL || '').trim().toLowerCase();
  const cfEmail = (request.headers.get('Cf-Access-Authenticated-User-Email') || '')
    .trim()
    .toLowerCase();
  const cfJwt = request.headers.get('Cf-Access-Jwt-Assertion');

  if (allowedEmail && cfEmail && cfJwt && timingSafeEqual(cfEmail, allowedEmail)) {
    return { ok: true, via: 'cloudflare-access', user: cfEmail };
  }

  // 2. Password cookie fallback (signed HttpOnly cookie)
  const password = env?.ADMIN_PASSWORD || '';
  if (password) {
    const cookieHeader = request.headers.get('Cookie') || '';
    const match = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${COOKIE_NAME}=`));

    if (match) {
      const token = decodeURIComponent(match.slice(COOKIE_NAME.length + 1));
      const expected = await computeSessionToken(password);
      if (timingSafeEqual(token, expected)) {
        return { ok: true, via: 'cookie', user: 'admin' };
      }
    }
    return { ok: false, via: 'none' };
  }

  // 3. Local dev convenience ONLY on localhost when no auth secrets are set.
  // In production (any non-localhost host), this fails CLOSED (401 Unauthorized).
  const host = new URL(request.url).hostname;
  if (!allowedEmail && (host === 'localhost' || host === '127.0.0.1')) {
    return { ok: true, via: 'dev-open', user: 'local-dev' };
  }

  return { ok: false, via: 'none' };
}

export function buildSessionCookie(token: string, secure: boolean): string {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${60 * 60 * 24 * 7}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function buildLogoutCookie(): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function jsonResponse(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...headers,
    },
  });
}

import type { APIRoute } from 'astro';
import { jsonResponse } from '@/lib/auth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RATE_LIMIT_WINDOW_SECONDS = 15 * 60; // 15 minutes
const RATE_LIMIT_MAX_REQUESTS = 2; // max 2 messages per IP per 15 min

async function hashIp(ip: string): Promise<string> {
  const data = new TextEncoder().encode(`contact-rl::${ip}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      subject?: string;
      message?: string;
      website?: string; // honeypot
      turnstileToken?: string;
    };

    // 0. Honeypot check — bots fill hidden fields; silently succeed without notifying
    if (body.website && String(body.website).trim().length > 0) {
      return jsonResponse({ ok: true, message: 'Message sent! I will get back to you soon.' });
    }

    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim();
    const subject = String(body.subject ?? '').trim();
    const message = String(body.message ?? '').trim();
    const turnstileToken = String(body.turnstileToken ?? '').trim();

    if (!name || name.length > 100) {
      return jsonResponse({ error: 'Please provide your name (max 100 characters).' }, 400);
    }
    if (!email || !EMAIL_REGEX.test(email) || email.length > 150) {
      return jsonResponse({ error: 'Please provide a valid email address.' }, 400);
    }
    if (!subject || subject.length > 160) {
      return jsonResponse({ error: 'Please provide a subject (max 160 characters).' }, 400);
    }
    if (!message || message.length > 3000) {
      return jsonResponse({ error: 'Please enter a message (max 3000 characters).' }, 400);
    }

    const env = locals.runtime?.env;

    // 1. IP-based rate limiting via D1 (2 messages per 15 min per IP)
    if (env?.DB) {
      const clientIp =
        request.headers.get('CF-Connecting-IP') ||
        request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
        'unknown';
      const ipHash = await hashIp(clientIp);
      const nowSec = Math.floor(Date.now() / 1000);
      const cutoff = nowSec - RATE_LIMIT_WINDOW_SECONDS;

      await env.DB.prepare(
        `CREATE TABLE IF NOT EXISTS contact_rate_limits (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          ip_hash TEXT NOT NULL,
          created_at INTEGER NOT NULL
        )`
      ).run();

      await env.DB.prepare('DELETE FROM contact_rate_limits WHERE created_at < ?')
        .bind(cutoff)
        .run();

      const countRow = (await env.DB.prepare(
        'SELECT COUNT(*) as cnt FROM contact_rate_limits WHERE ip_hash = ? AND created_at >= ?'
      )
        .bind(ipHash, cutoff)
        .first()) as { cnt?: number } | null;

      if ((countRow?.cnt ?? 0) >= RATE_LIMIT_MAX_REQUESTS) {
        return jsonResponse(
          { error: 'Too many messages sent recently. Please wait 15 minutes before sending again.' },
          429
        );
      }

      // Record attempt after passing Turnstile (or immediately below)
      // 2. Verify Cloudflare Turnstile if configured
      if (env.TURNSTILE_SECRET_KEY) {
        if (!turnstileToken) {
          return jsonResponse({ error: 'Please complete the anti-spam verification.' }, 400);
        }

        const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            secret: env.TURNSTILE_SECRET_KEY,
            response: turnstileToken,
            remoteip: clientIp,
          }),
        });

        const verifyData = (await verifyRes.json()) as { success?: boolean };
        if (!verifyData.success) {
          return jsonResponse({ error: 'Anti-spam verification failed. Please try again.' }, 403);
        }
      }

      await env.DB.batch([
        env.DB.prepare('INSERT INTO contact_rate_limits (ip_hash, created_at) VALUES (?, ?)').bind(
          ipHash,
          nowSec
        ),
        env.DB.prepare(
          'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)'
        ).bind(name, email, subject, message),
      ]);
    } else if (env?.TURNSTILE_SECRET_KEY) {
      if (!turnstileToken) {
        return jsonResponse({ error: 'Please complete the anti-spam verification.' }, 400);
      }
      const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret: env.TURNSTILE_SECRET_KEY,
          response: turnstileToken,
        }),
      });
      const verifyData = (await verifyRes.json()) as { success?: boolean };
      if (!verifyData.success) {
        return jsonResponse({ error: 'Anti-spam verification failed. Please try again.' }, 403);
      }
    }

    // 3. Forward to Telegram Bot if configured
    if (env?.TELEGRAM_BOT_TOKEN && env?.TELEGRAM_CHAT_ID) {
      const text = [
        `📩 New Portfolio Message`,
        `From: ${name} (${email})`,
        `Subject: ${subject}`,
        ``,
        message,
      ].join('\n');

      await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text,
        }),
      }).catch((err) => console.error('[Telegram] Failed to notify:', err));
    }

    return jsonResponse({ ok: true, message: 'Message sent! I will get back to you soon.' });
  } catch (err) {
    console.error('[Contact] Error:', err);
    return jsonResponse({ error: 'Failed to send message. Please try again later.' }, 500);
  }
};

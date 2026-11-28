import type { APIRoute } from 'astro';
import { jsonResponse } from '@/lib/auth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      subject?: string;
      message?: string;
      turnstileToken?: string;
    };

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

    // 1. Verify Cloudflare Turnstile if configured
    if (env?.TURNSTILE_SECRET_KEY) {
      if (!turnstileToken) {
        return jsonResponse({ error: 'Please complete the anti-spam verification.' }, 400);
      }

      const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret: env.TURNSTILE_SECRET_KEY,
          response: turnstileToken,
          remoteip: request.headers.get('CF-Connecting-IP') || '',
        }),
      });

      const verifyData = (await verifyRes.json()) as { success?: boolean };
      if (!verifyData.success) {
        return jsonResponse({ error: 'Anti-spam verification failed. Please try again.' }, 403);
      }
    }

    // 2. Store in D1 so no message is ever lost
    if (env?.DB) {
      await env.DB.prepare(
        'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)'
      )
        .bind(name, email, subject, message)
        .run();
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

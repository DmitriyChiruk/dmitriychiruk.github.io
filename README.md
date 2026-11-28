# Dmytro Chyruk — Portfolio v2

Modern AI/ML & Computer Vision portfolio built with **Astro (SSR)**, **Tailwind CSS**, **React Islands**, and **Cloudflare Pages + D1 (SQLite) + R2 (Media Storage)**.

## Features
- **Light-by-default minimalist UI** (Stripe/Apple vibe) with Dark Mode toggle.
- **Projects Showcase**: Cards with live image/MP4/WebM preview + **80% viewport overlay modal** with media gallery (images, HTML5 video, YouTube), tech stack, repo/demo links, prev/next case switching, and `#project=<slug>` deep links.
- **QR Quick Share**: Instant QR code modal for sharing at conferences & meetups.
- **Web Admin (`/admin`)**: Add, edit, hide, and reorder projects, experience, skills, education, diplomas/certificates, profile, and upload videos/images/PDF resume directly to **Cloudflare R2**.
- **Contact Form**: Validated server-side, protected by **Cloudflare Turnstile**, persisted in **D1**, and optionally forwarded to **Telegram**.

## Local Development

```powershell
# 1. Install dependencies
npm install

# 2. Initialize & seed local Cloudflare D1 SQLite database
npm run db:reset

# 3. Start Astro dev server (with local D1 & R2 emulation)
npm run dev
```

- Public site: `http://localhost:4321`
- Web Admin: `http://localhost:4321/admin` (open automatically on `localhost` if `ADMIN_PASSWORD` is not set, or configure `.dev.vars` from `.env.example`).

## Deploying to Cloudflare Pages (Free Tier)

1. **Create D1 Database** in Cloudflare Dashboard (or via CLI):
   ```powershell
   npx wrangler d1 create portfolio-db
   ```
   Paste the generated `database_id` into `wrangler.jsonc`.
2. **Apply Schema & Initial Seed to Remote D1**:
   ```powershell
   npm run db:init:remote
   npm run db:seed:remote
   ```
3. **Create R2 Bucket**:
   ```powershell
   npx wrangler r2 bucket create portfolio-media
   ```
4. **Connect Repository to Cloudflare Pages**:
   - Branch: `v2` (or `master` once merged)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Bindings in Pages Settings → Functions:
     - D1 database binding: `DB` → `portfolio-db`
     - R2 bucket binding: `MEDIA` → `portfolio-media`
   - Optional Environment Variables / Secrets:
     - `PUBLIC_SITE_URL` (e.g. `https://dmytro-chyruk.pages.dev`)
     - `PUBLIC_TURNSTILE_SITE_KEY` & `TURNSTILE_SECRET_KEY` (Cloudflare Turnstile anti-spam)
     - `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` (instant Telegram alerts on contact form)
5. **Protect `/admin` & `/api/admin/*` with Cloudflare Access**:
   - In Cloudflare Zero Trust → Access → Applications → Add Self-Hosted App protecting `/admin*` and `/api/admin/*` (allow only your email / GitHub login).
   - Set environment variable `CF_ACCESS_ALLOWED_EMAIL=dchiruk@gmail.com` in Pages Settings → Environment variables.
   - *(Note: On non-localhost hosts, `/admin` and `/api/admin/*` fail CLOSED by default — nobody can access them unless `CF_ACCESS_ALLOWED_EMAIL` or `ADMIN_PASSWORD` is explicitly configured.)*

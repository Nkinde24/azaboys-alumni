# Azaboys Alumni 1998–2001

Membership records for the Azaboys Alumni association. The app is a Next.js project with server actions, and membership data lives in **Supabase Postgres**.

## What it does

- Administrator and alumni accounts, with password hashing.
- Public registration that stays pending until an administrator approves it.
- Membership numbers such as `AZB-98-01-00001`.
- Profile updates that return to pending until they are reviewed.
- Dashboard counts and charts.
- Searchable directory.
- CSV, Excel, and PDF exports for administrators.
- Guidance for Supabase-hosted database backups.

## Requirements

- Node.js 20 or later.
- A Supabase project (Postgres database).

## Environment variables

Copy [`.env.example`](.env.example) to `.env.local` for local development:

| Variable | Required | Purpose |
|----------|----------|---------|
| `DATABASE_URL` | Yes | Supabase Postgres URI (prefer **Transaction pooler**, port `6543`) |
| `AZABOYS_SECRET_KEY` | Yes in production | Long random string for signed session cookies |
| `AZABOYS_ADMIN_USER` | No | First admin username if none exists (default `admin`) |
| `AZABOYS_ADMIN_PASSWORD` | No | First admin password if none exists (default `ChangeMe!2026`) |

## Database setup (Supabase)

1. Create a project at [supabase.com](https://supabase.com).
2. Click **Connect** in the project header → copy the **Transaction pooler** URI (port **6543**, host `*.pooler.supabase.com`, user `postgres.<project-ref>`).
3. Put it in `DATABASE_URL` (URL-encode special characters in the password, e.g. `@` → `%40`).
4. Do **not** use the direct `db.<project>.supabase.co:5432` URL on Vercel — that host is IPv6-only and causes `ENOTFOUND` / server errors.
5. Optionally run [`supabase/migrations/20260318_init.sql`](supabase/migrations/20260318_init.sql) in the SQL Editor. The app also creates the tables and seeds the first admin on first request when they are missing.

## Run it locally

```bash
npm install
cp .env.example .env.local
# edit .env.local with your DATABASE_URL and secret
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

### First administrator

Created only when the database has no administrator:

- Username: `admin` (or `AZABOYS_ADMIN_USER`)
- Password: `ChangeMe!2026` (or `AZABOYS_ADMIN_PASSWORD`)

Change that password after signing in. Changing those variables later does not reset an administrator that already exists.

## Deploy on Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the project in [vercel.com](https://vercel.com) (framework: Next.js).
3. Set these environment variables for **Production** and **Preview**:
   - `DATABASE_URL` — Supabase **pooler** URI
   - `AZABOYS_SECRET_KEY` — long random string (do not reuse the local `.session-secret` casually)
   - `AZABOYS_ADMIN_USER` / `AZABOYS_ADMIN_PASSWORD` — optional first-admin seed
4. Deploy, open the site, sign in as admin, and change the admin password immediately.
5. Use **Database → Backups** in the Supabase dashboard for full DB recovery. Use the in-app CSV / Excel / PDF exports for offline copies.

Never expose the Supabase **service role** key in `NEXT_PUBLIC_*` variables. This app only needs `DATABASE_URL` on the server.

## Production notes

Put the app behind HTTPS (Vercel does this by default). Member exports contain personal information. This baseline does not add login rate limiting — add that before exposing a large public registration surface.

## Scripts

```bash
npm run dev
npm run build
npm start
```

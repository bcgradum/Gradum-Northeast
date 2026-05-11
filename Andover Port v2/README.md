# Gradum Andover + Portsmouth Command Center

Isolated second instance of the Gradum command center, scoped to the Andover (MA) and Portsmouth (NH) franchise locations. Brand-new GitHub repo, brand-new Railway project, brand-new Supabase project — fully independent from the multi-facility national command center.

## Stack

- Node + TypeScript Express server (`server/`)
- React + Vite + Tailwind frontend (`client/`)
- Drizzle ORM
  - Local SQLite (`gradum.db`) for facilities / athletes / schools / users (regenerated on first run from `server/seed.ts`)
  - Supabase Postgres for `bookings` + `followups` (live sales data)
- Anthropic Claude — IG handle pattern matching (`server/pipeline.ts`)
- Apify — MaxPreps / PBR / USSSA roster scraping (`server/pipeline.ts`)
- Deployed to Railway via Nixpacks (`railway.json`, `.nixpacks.toml`)

## Facilities

Two active facilities, defined in `server/seed.ts` and `server/supabase-seed.ts`:

| # | Name | City, State | Phone | IG |
|---|------|-------------|-------|----|
| 1 | Gradum Andover | Middleton, MA 01949 | (978) 880-1482 | @gradumandover |
| 2 | Gradum Portsmouth | Portsmouth, NH 03801 | (603) 380-8269 | @gradumportsmouth |

> Latitude/longitude in `seed.ts` are approximate. Verify by pasting each address into Google Maps and copying the exact coords if the map pin is off.

## Environment variables

Copy `.env.example` to `.env` for local dev. In Railway, set these in **Variables**:

| Variable | Source |
|---|---|
| `SUPABASE_URL` | Supabase project Settings → API → Project URL |
| `SUPABASE_ANON_KEY` | Supabase project Settings → API → `anon` public key |
| `ANTHROPIC_API_KEY` | console.anthropic.com → API Keys |
| `APIFY_API_TOKEN` | console.apify.com → Account → Integrations |

`PORT` and `NODE_ENV` are set automatically by Railway.

## Supabase schema

In your new Supabase project, run this SQL once (also reproduced in the comment block at the top of `server/supabase.ts`):

```sql
CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  location TEXT NOT NULL,
  date_booked TEXT NOT NULL,
  eval_date TEXT NOT NULL,
  eval_time TEXT NOT NULL,
  lead_name TEXT NOT NULL,
  ig_handle TEXT,
  phone TEXT,
  assigned_rep TEXT,
  show_status TEXT,
  close_status TEXT,
  revenue REAL,
  reschedule_date TEXT,
  reschedule_time TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS followups (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  location TEXT NOT NULL,
  date TEXT NOT NULL,
  ig_username TEXT NOT NULL,
  assigned_rep TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

## Default credentials

Seeded on first run by `server/seed.ts`. **Change these before going live.**

- Admin: `media@gradumgswing.com` / `gradum2024`
- Staff: username `Teamgradum` / `MediaLNS1!`

## Local dev

```bash
npm install
cp .env.example .env   # then fill in values
npm run dev
```

App boots on `http://localhost:5000`.

## Deploy (Railway)

1. Push this repo to GitHub.
2. Railway → New Project → Deploy from GitHub repo → pick this repo.
3. Variables tab → paste in the four env vars above.
4. Deploy. Healthcheck: `GET /api/activity`.

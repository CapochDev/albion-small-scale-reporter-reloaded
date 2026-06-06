# ASSR — Albion Small Scale Reporter (Next.js)

Single Next.js app (UI + data pipeline) reporting the most relevant "small scale"
Albion Online battles in the daily **19:00–22:00 UTC** prime-time window. Replaces
the old two-repo Express backend + Vite frontend.

- **Frontend**: App Router Server Components read Neon Postgres directly (no internal API, no CORS).
- **Ingest**: `GET /api/cron/ingest` — incremental, idempotent. Pages recent Albion
  battles, keeps in-window 25–60 player fights, processes and upserts them, then
  enriches each with per-player kill detail (item power + main-hand weapon type).
- **Scheduling**: an external scheduler (cron-job.org) hits the ingest route every
  30 min. Vercel's native cron is daily-only on the free plan, so it isn't used.
- **DB**: Neon (serverless driver). Reports are queries over a single `battles` table.

## Stack
Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · shadcn/ui ·
recharts · `@neondatabase/serverless`.

## Project layout
```
lib/            db, queries, types, time-window, Albion fetch, processBattles, enrich (per-kill), report, display
app/            page.tsx (daily), weekly-ranking/page.tsx (weekly ranking), api/cron/ingest, api/battles/{day,week}
components/     battle-card, battle-list, guild-card, date-picker, weekly-ladder, nav-links, site-header/footer, ui/*
schema.sql      battles (+ enriched_at) + kill_players (per-player detail) + ingest_state (cursor) tables
```

## Local setup
1. **Database** — run `schema.sql` against your Neon DB (Neon SQL Editor, or
   `psql "$DATABASE_URL" -f schema.sql`). Creates `battles` and `ingest_state`.
2. **Env** — copy `.env.example` to `.env.local` and fill in:
   - `DATABASE_URL` — Neon **pooled** connection string (`...-pooler...sslmode=require`)
   - `CRON_SECRET` — long random string (`node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`)
3. **Run** — `npm install` then `npm run dev` → http://localhost:3000
4. **Trigger ingest manually**:
   ```bash
   curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/ingest
   ```
   First run (empty cursor) pages up to `MAX_OFFSET` (~4000); later runs are shallow.
   It only stores battles inside an evening window, so outside 19–22 UTC you'll see
   `qualifying: 0` — expected.

## Deploy (Vercel free plan)
1. Push to GitHub, import into Vercel.
2. Set env vars (Production + Preview): `DATABASE_URL`, `CRON_SECRET`.
3. Deploy. Hit `https://<app>.vercel.app/api/cron/ingest` once with the Bearer
   header to confirm it works in prod.

## Scheduling (cron-job.org)
Create a job:
- **URL**: `https://<app>.vercel.app/api/cron/ingest`
- **Schedule**: every 30 minutes
- **Header**: `Authorization: Bearer <CRON_SECRET>`

The HTTP response returns right after the battle upsert (~1–2s, a few pages,
thanks to the `ingest_state` cursor) — comfortably under cron-job.org's ~30s
request timeout. Kill enrichment, which makes many slower Albion API calls, then
runs via Next.js [`after()`](https://nextjs.org/docs/app/api-reference/functions/after)
in the same invocation, bounded by `maxDuration` (60s, the Vercel Hobby ceiling).
Whatever enrichment can't finish in that budget is retried on the next run.

## How the report is derived
- **Daily** (`/`, `?day=today|yesterday`): battles whose `start_time` is in that
  day's 19–22 UTC window, richest fights first. `today` shows tonight's battles live.
- **Weekly Ranking** (`/weekly-ranking`): per-guild battle/victory tally over the last 14 days, ranked by victories.
- **Processing** (`lib/processBattles.ts`): guild aggregation, ≥150k fame/death gate,
  alliance merging (`A+B`), dominant-side rejection (>25 players), winner = most kills.
- **Kill enrichment** (`lib/enrich.ts`): the Albion API has no "all kills for battle
  X" endpoint, so each stored battle's kill events are gathered per player —
  `/players/<id>/kills` (killer side) **unioned with** `/players/<id>/deaths`
  (victim side), filtered to the battle and de-duped by `EventId`. The `/deaths`
  side recovers kills an active killer's last-10 `/kills` has already pushed out
  (≈65% → ≈100% coverage in testing). For each event we record every player in its
  `Participants` ∪ `GroupMembers` (deduped per event, keeping each player's
  higher-item-power appearance) — their guild, average item power, and main-hand
  weapon type — in the `kill_players` table. Enrichment runs after the ingest
  response via `after()` (so the request stays under the scheduler's timeout),
  bounded by a wall-clock budget; battles it can't reach are retried next run
  (`enriched_at` cursor on `battles`).
- **Weapons display**: each daily battle card joins in its players and, under every
  guild box, shows one weapon icon per player of that box's guild(s) — the player's
  highest-item-power weapon, rendered from
  `https://render.albiononline.com/v1/item/<MainHand.Type>.png` (hover for name ·
  IP). Players map to a box by matching their guild against the box's name(s)
  (merged boxes are `A+B`, split on `+`).

## Credits

This project is a reworked, single-app Next.js rewrite of the original **ASSR**
(Albion Small Scale Reporter) created by **[Pierbit](https://github.com/Pierbit)**.
The concept, battle-filtering logic, and report format originate from their work:

- **[Pierbit/ASSR](https://github.com/Pierbit/ASSR)** — the original backend
  (Node.js · Express · PostgreSQL), proxying the Albion Online API and producing
  the small-scale battle reports.
- **[Pierbit/ASSR_web](https://github.com/Pierbit/ASSR_web)** — the original
  frontend (React · Vite).

This "reloaded" version consolidates that two-repo backend + frontend into one
Next.js App Router app. All credit for the original idea and implementation goes
to Pierbit.

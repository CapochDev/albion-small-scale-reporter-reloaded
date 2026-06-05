-- ASSR database schema (Neon Postgres).
-- Run once against your Neon database: paste into the Neon SQL Editor, or
--   psql "$DATABASE_URL" -f schema.sql
-- One row per qualifying battle; the primary key gives free dedup, and the
-- daily/weekly reports are derived as queries over this table.

CREATE TABLE IF NOT EXISTS battles (
  id          BIGINT PRIMARY KEY,
  start_time  TIMESTAMPTZ NOT NULL,
  data        JSONB NOT NULL,
  -- NULL until the per-kill enrichment pass (see below) has run for this battle.
  -- Lets the ingest job find battles still needing kill detail and retry them.
  enriched_at TIMESTAMPTZ
);

-- Older databases created before kill enrichment: add the column if missing.
ALTER TABLE battles ADD COLUMN IF NOT EXISTS enriched_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_battles_start ON battles (start_time);
-- Speeds up "which stored battles still need enrichment?" during ingest.
CREATE INDEX IF NOT EXISTS idx_battles_unenriched
  ON battles (start_time) WHERE enriched_at IS NULL;

-- One row per player per kill event inside a stored battle. The Albion API has
-- no "all kills for battle X" endpoint, so kill events are gathered per player
-- from /players/<id>/kills UNION /players/<id>/deaths, filtered to this battle
-- and de-duplicated by event_id. For each event we record every player in its
-- Participants ∪ GroupMembers (deduped per event by the composite primary key),
-- keeping just the fields the weapons display needs: the player's guild, average
-- item power, and main-hand weapon type.
DROP TABLE IF EXISTS kills;

CREATE TABLE IF NOT EXISTS kill_players (
  event_id      BIGINT NOT NULL,
  battle_id     BIGINT NOT NULL REFERENCES battles (id) ON DELETE CASCADE,
  player_id     TEXT   NOT NULL,
  player_name   TEXT,
  guild_name    TEXT,                 -- maps a player to its guild box in the report
  avg_ip        REAL,
  mainhand_type TEXT,                 -- Equipment.MainHand.Type (NULL if unarmed)
  PRIMARY KEY (event_id, player_id)   -- one row per player per event
);

CREATE INDEX IF NOT EXISTS idx_kill_players_battle ON kill_players (battle_id);

-- Single-row ingest cursor: the newest battle id the ingest job has scanned.
-- Lets each run page only through battles newer than the last run (stays shallow
-- even between evenings, when no battles qualify).
CREATE TABLE IF NOT EXISTS ingest_state (
  id              INT PRIMARY KEY,
  last_scanned_id BIGINT NOT NULL
);
INSERT INTO ingest_state (id, last_scanned_id)
VALUES (1, 0)
ON CONFLICT (id) DO NOTHING;

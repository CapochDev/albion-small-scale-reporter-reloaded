-- ASSR database schema (Neon Postgres).
-- Run once against your Neon database: paste into the Neon SQL Editor, or
--   psql "$DATABASE_URL" -f schema.sql
-- One row per qualifying battle; the primary key gives free dedup, and the
-- daily/weekly reports are derived as queries over this table.

CREATE TABLE IF NOT EXISTS battles (
  id          BIGINT PRIMARY KEY,
  start_time  TIMESTAMPTZ NOT NULL,
  data        JSONB NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_battles_start ON battles (start_time);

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

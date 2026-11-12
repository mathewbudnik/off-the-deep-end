-- Daily board schema (Cloudflare D1 / SQLite). Applied by `wrangler d1 execute --file schema.sql` and by the test shim.
-- runs.status: started | passed | verified | review | rejected | abandoned. runs.reason: why a check rejected the run.
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  username TEXT,
  username_lc TEXT UNIQUE,
  key_hash TEXT,
  created_at INT,
  clearance INT DEFAULT 0,  -- career (server/src/career.js): points from passed runs
  feats TEXT,               -- JSON { featId: day }
  found TEXT,               -- JSON ["kind:id"]: Archive entries, for the receipt's NEW TO THE ARCHIVE line
  title TEXT,               -- the worn title (null: the rank title)
  suit TEXT                 -- the worn suit id (null: mint)
);

CREATE TABLE IF NOT EXISTS days (
  day TEXT PRIMARY KEY,
  sim_version TEXT,
  closed INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  account_id TEXT,
  day TEXT,
  sim_version TEXT,
  ticket_at INT,
  finished_at INT,
  status TEXT,
  tier INT,
  killed INT,
  tiebreak REAL,
  time_alive REAL,
  clear_time REAL,
  kills INT,
  build TEXT,
  reason TEXT,
  clearance INT,            -- points this run paid (null: none yet); taken back if the run is rejected later
  feats TEXT,               -- JSON [featId] this run first earned
  net TEXT,                 -- salted hash of the ticket's network (runs.js netKey), for the per-network cap; never the address
  UNIQUE(account_id, day)
);

CREATE TABLE IF NOT EXISTS run_chunks (
  run_id TEXT,
  seq INT,
  data BLOB,
  PRIMARY KEY(run_id, seq)
);

CREATE INDEX IF NOT EXISTS runs_rank ON runs(day, status, tier DESC, killed DESC, tiebreak DESC);
CREATE INDEX IF NOT EXISTS runs_net ON runs(day, net);

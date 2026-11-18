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
  suit TEXT,                -- the worn suit id (null: mint)
  named INT DEFAULT 1       -- 0: a guest's given name (Subject_1234), which it may change once (POST /me/name)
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
  score INT,                -- the run's score (src/score.js), ranked first (board.js BOARD_ORDER); null before the score existed
  best_chain INT,           -- the run's longest chain (score.bestChain), the CHAIN stat tab (score S4); null before it
  UNIQUE(account_id, day)
);

CREATE TABLE IF NOT EXISTS run_chunks (
  run_id TEXT,
  seq INT,
  data BLOB,
  PRIMARY KEY(run_id, seq)
);

-- Friend labs (server/src/labs.js, viral loop V5): a code, its owner, and its members.
CREATE TABLE IF NOT EXISTS labs (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE,
  owner_id TEXT,
  created_at INT
);

CREATE TABLE IF NOT EXISTS lab_members (
  lab_id TEXT,
  account_id TEXT,
  joined_at INT,
  PRIMARY KEY(lab_id, account_id)
);

CREATE INDEX IF NOT EXISTS runs_rank ON runs(day, status, tier DESC, killed DESC, tiebreak DESC);
CREATE INDEX IF NOT EXISTS runs_day_score ON runs(day, score);
CREATE INDEX IF NOT EXISTS runs_net ON runs(day, net);
CREATE INDEX IF NOT EXISTS lab_members_account ON lab_members(account_id);

-- Counting the loop (viral loop V9, server/src/counts.js): one row per (board day, kind, src) with its count; no personal data.
CREATE TABLE IF NOT EXISTS day_counts (day TEXT, kind TEXT, src TEXT, n INT, PRIMARY KEY(day, kind, src));
-- The per-network cap on counts: key = netKey hash|kind|src (never an address), n so far that day. Cleared when the day closes.
CREATE TABLE IF NOT EXISTS count_nets (day TEXT, key TEXT, n INT, PRIMARY KEY(day, key));

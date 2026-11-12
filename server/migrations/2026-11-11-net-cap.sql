-- Per-network ranked cap (Mathew 2026-11-11, runs.js NET_CAP). schema.sql has it for new databases; run this once on an existing one:
--   wrangler d1 execute daily-lab-board --remote --file migrations/2026-11-11-net-cap.sql
ALTER TABLE runs ADD COLUMN net TEXT;
CREATE INDEX IF NOT EXISTS runs_net ON runs(day, net);

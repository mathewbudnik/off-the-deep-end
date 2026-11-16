-- Counting the loop (viral loop V9, docs/2026-11-15-viral-loop-design.md): day counters and their per-network cap (server/src/counts.js).
-- schema.sql has them for new databases; run this once on an existing one:
--   wrangler d1 execute daily-lab-board --remote --file migrations/2026-11-16-counts.sql
CREATE TABLE IF NOT EXISTS day_counts (day TEXT, kind TEXT, src TEXT, n INT, PRIMARY KEY(day, kind, src));
CREATE TABLE IF NOT EXISTS count_nets (day TEXT, key TEXT, n INT, PRIMARY KEY(day, key));

-- The board ranks by score (docs/2026-11-16-score-and-board-design.md §3.3, slice S3): each run's score, ranked first.
-- schema.sql has it for new databases; run this once on an existing one:
--   wrangler d1 execute daily-lab-board --remote --file migrations/2026-11-16-score.sql
-- Runs from before it keep score NULL and sort under every scored run, by their depth rank.
ALTER TABLE runs ADD COLUMN score INT;
CREATE INDEX IF NOT EXISTS runs_day_score ON runs (day, score);
-- Score S4: the longest chain, for the board's CHAIN stat tab (kills already has its column).
ALTER TABLE runs ADD COLUMN best_chain INT;

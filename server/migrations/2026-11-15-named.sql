-- Given names (viral loop V1, docs/2026-11-15-viral-loop-design.md): a guest gets a Subject_1234 account at its first dive and may rename it once.
-- schema.sql has it for new databases; run this once on an existing one:
--   wrangler d1 execute daily-lab-board --remote --file migrations/2026-11-15-named.sql
ALTER TABLE accounts ADD COLUMN named INT DEFAULT 1;

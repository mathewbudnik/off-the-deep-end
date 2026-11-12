-- Career columns (career design C6). schema.sql has them for new databases; run this once on an existing one:
--   wrangler d1 execute daily-lab-board --remote --file migrations/2026-11-10-career.sql
ALTER TABLE accounts ADD COLUMN clearance INT DEFAULT 0;
ALTER TABLE accounts ADD COLUMN feats TEXT;
ALTER TABLE accounts ADD COLUMN found TEXT;
ALTER TABLE accounts ADD COLUMN title TEXT;
ALTER TABLE accounts ADD COLUMN suit TEXT;
ALTER TABLE runs ADD COLUMN clearance INT;
ALTER TABLE runs ADD COLUMN feats TEXT;

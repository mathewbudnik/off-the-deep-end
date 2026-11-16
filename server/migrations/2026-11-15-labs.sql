-- Friend labs (viral loop V5, docs/2026-11-15-viral-loop-design.md): a lab code, its owner and its members (server/src/labs.js).
-- schema.sql has them for new databases; run this once on an existing one:
--   wrangler d1 execute daily-lab-board --remote --file migrations/2026-11-15-labs.sql
CREATE TABLE IF NOT EXISTS labs (id TEXT PRIMARY KEY, code TEXT UNIQUE, owner_id TEXT, created_at INT);
CREATE TABLE IF NOT EXISTS lab_members (lab_id TEXT, account_id TEXT, joined_at INT, PRIMARY KEY(lab_id, account_id));
CREATE INDEX IF NOT EXISTS lab_members_account ON lab_members(account_id);

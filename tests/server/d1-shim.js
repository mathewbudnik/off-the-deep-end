// Test stand-in for Cloudflare D1, built on node:sqlite so handlers written against env.DB run unchanged in `node --test`.
// Mirrors the D1 Worker API: prepare(sql).bind(...) -> first(col?) / all() / run(), plus DB.batch(stmts) and DB.exec(sql).
import { readFileSync } from 'node:fs';

// node:sqlite prints an ExperimentalWarning on first load; drop just that one.
const emit = process.emitWarning;
process.emitWarning = (w, ...a) => {
  if (/SQLite/i.test(typeof w === 'string' ? w : w?.message || '')) return;
  return emit.call(process, w, ...a);
};
const { DatabaseSync } = await import('node:sqlite');
process.emitWarning = emit;

const SCHEMA = readFileSync(new URL('../../server/schema.sql', import.meta.url), 'utf8');

class Statement {
  constructor(db, sql, args = []) { this.db = db; this.sql = sql; this.args = args; }
  bind(...args) { return new Statement(this.db, this.sql, args); }
  async first(col) {
    const row = this.db.prepare(this.sql).get(...this.args);
    if (!row) return null;
    return col === undefined ? { ...row } : row[col];
  }
  async all() {
    const results = this.db.prepare(this.sql).all(...this.args).map(r => ({ ...r }));
    return { results, success: true, meta: { changes: 0, last_row_id: 0 } };
  }
  async run() {
    const r = this.db.prepare(this.sql).run(...this.args);
    return { success: true, results: [], meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
  }
  async raw() {
    return this.db.prepare(this.sql).setReturnArrays(true).all(...this.args);
  }
}

export function d1(dbPath = ':memory:') {
  const db = new DatabaseSync(dbPath);
  db.exec(SCHEMA);
  return {
    prepare: sql => new Statement(db, sql),
    // D1 batches are atomic: roll back everything if one statement fails.
    async batch(statements) {
      const out = [];
      db.exec('BEGIN');
      try {
        for (const s of statements) {
          const isRead = /^\s*(select|with|pragma)\b/i.test(s.sql) || /\breturning\b/i.test(s.sql);
          out.push(isRead ? await s.all() : await s.run());
        }
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      return out;
    },
    async exec(sql) { db.exec(sql); return { count: sql.split(';').filter(s => s.trim()).length, duration: 0 }; },
  };
}

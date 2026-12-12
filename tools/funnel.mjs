// The launch funnel (launch plan L6), one row per board day, newest first, from the Worker's /admin/counts.
//   node tools/funnel.mjs [days]        reads the admin token from ADMIN_TOKEN or ~/.daily-lab-admin-token
// Columns: link opens, the orientation tank (opened, played through, skipped), daily dives, reached depth 3, the depth each run ended on, DIVE AGAIN presses, next-day returns and the return rate, shares.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { BOARD_URL } from "../src/board-config.js";

const days = Number(process.argv[2] ?? 14);
const token = process.env.ADMIN_TOKEN ?? (() => { try { return readFileSync(`${homedir()}/.daily-lab-admin-token`, "utf8").trim(); } catch { return ""; } })();
if (!token) { console.error("No admin token: set ADMIN_TOKEN or write it to ~/.daily-lab-admin-token"); process.exit(1); }
const res = await fetch(`${BOARD_URL}/admin/counts?days=${days}`, { headers: { authorization: `Bearer ${token}` } });
if (!res.ok) { console.error(`The board said ${res.status}`); process.exit(1); }
const rows = (await res.json()).days.map((d) => ({
  day: d.day, opens: d.opens.total, "tank start / done / skip": d.orient ? `${d.orient.start ?? "-"} / ${d.orient.done} / ${d.orient.skip}` : "-", dives: d.dives, depth3: d.depth3 ?? "-",
  "ended on 1-6 / clear": d.ends ? `${[1, 2, 3, 4, 5, 6].map((f) => d.ends[f]).join(" ")} / ${d.ends.clear}` : "-", again: d.again ?? "-",
  returns: d.returns, "return %": d.returnRate == null ? "-" : Math.round(d.returnRate * 100), shares: d.shares.total,
}));
console.table(rows);

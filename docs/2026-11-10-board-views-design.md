# Board views: today, all time, and your own runs (design, provisional)

Status: Mathew asked 2026-11-10 for a daily board that resets each day, a toggle to an all-time board, and a view of a player's own
best score and runs. Every call below is provisional until he playtests it. Roadmap: Phase 5.3 (records), pulled forward for playtests.

## What exists

- `GET /days/:day/board`: the day's verified runs, best first. The day is the Eastern board day (`clock.js` `boardDayKey`), so this
  board already starts empty at the ET rollover. It stays the TODAY tab unchanged.
- `GET /players/:name/days/:day`: one player's row for a day, with its position.
- Local history (`storage.history()`): one record per daily dive on this device, guests included.

## The board page gets three tabs: TODAY · ALL TIME · MINE

Borrowed from arcade high-score tables (Geometry Wars, Tetris Effect): one entry per player, their best ever, next to a daily table.

**TODAY** (unchanged): the day's runs, your row pinned under the list.

**ALL TIME**: each account's single best counted run across every day, ranked by the same key as the daily board
(`tier`, `killed`, `tiebreak`, from `rank.js`), with the day it was set. Your best is pinned under the list.
- Rejected runs and started runs with no checkpoint never count (the daily board's `COUNTED` rule).
- Days differ (seed, gun, boss), so an all-time best partly reflects the day it was set. The row names the day so this stays visible.

**MINE**: your own record from this device's history. It works for guests and offline.
- Your best dive, then every dive newest first: date, depth reached, time, kills, gun.
- Nothing ranked here, so nothing here can be forged onto the board.
- A second device shows only what it played. Syncing history to the account is roadmap 1.5 / Phase 2 work.

## Server

- `GET /board/all-time?limit=` (default 50, max 100): rows like the daily board's, plus `day`. Competition ranking for ties,
  matching the daily board.
- `GET /players/:name/best`: that player's best counted run with its all-time position, or 404.

## Tests

- Server: the best of several days is the one row per player; a rejected or unchecked run never counts; ties share a position;
  `limit` clamps; a player's best has the same position as their all-time row.
- Client: the MINE model picks the best dive by the board's rank key and lists dives newest first; empty history says so.
- A review view for each tab (`tools/review-views.mjs`).

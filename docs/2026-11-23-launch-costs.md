# What Daily Lab costs to run at 1,000 players a day

Launch plan L6. Written 2026-11-23 from the live board's own numbers. Cloudflare's prices are as published in late 2026; check them before you rely on this.

## The short answer

| Players a day | Monthly cost | What forces it |
| --- | --- | --- |
| up to about 300 | **$0** (free plans) | nothing yet |
| 1,000 | **$5** (Workers Paid) | D1's free reads (5M a day) and the Worker's free requests (100k a day) run out |
| 10,000 | about **$5–15** | still inside Workers Paid's allowances, plus replay storage |

**The real limit is storage, not money.** Replays fill the database. One D1 database holds at most 10 GB, and at 1,000 players a day that's about 4 months. Fix it before then (below).

## What one player does in a day

These figures were measured on the live board on 2026-11-23, across 9 ranked runs.

- **Requests:** about 50 a day. That's one ticket, about 35 checkpoints, one finish, around 5 count posts and around 8 board, rank and career reads.
- **Writes:** about 40 rows (the run, its replay chunks, the counts).
- **Replay:** about 35 chunks of about 2.5 KB gzipped, so **about 90 KB per ranked run**.
- **Reads:** each daily board view reads at most that day's runs. The season (all-time) board ranks every run since the season started, so it costs more as the season gets older: about 30,000 rows per view after 30 days at 1,000 a day.

## At 1,000 players a day

| | A day | A month | Free plan | Workers Paid ($5/month) |
| --- | --- | --- | --- | --- |
| Worker requests | 50k | 1.5M | 100k a day: fits, but only just at peaks | 10M a month included |
| D1 rows written | 40k | 1.2M | 100k a day: fits | 50M a month included |
| D1 rows read | about 30M+ (the season board) | about 1B | **5M a day: over** | 25B a month included |
| D1 storage (replays) | 90 MB | 2.7 GB | 5 GB total | 5 GB included, then $0.75 a GB-month; **10 GB a database at most** |
| Pages (the game itself) | | | free, unlimited bandwidth | free |

So at 1,000 a day, take **Workers Paid at $5 a month** before launch. It covers D1 too.

## Two things to do before the database fills up (by about month 3)

1. **Keep fewer replays** (ROADMAP Phase 6, "top 3 replays only"). Keep the full replay for a day's top runs and any run someone shared. For every other run, drop its chunks once the nightly verifier has passed it. Storage then grows by a few MB a day instead of 90 MB.
2. **Or move replays to R2.** R2 is Cloudflare's file storage: 10 GB free, then $0.015 a GB-month, no 10 GB cap, and reads are free to send out. A year of every replay at 1,000 a day is about 33 GB, which is about $0.35 a month.

Also cheap and worth doing: **cache the season board for 60 seconds** in the Worker. That cuts its reads by the number of viewers a minute, about 100 times at peak.

## What's already protecting the bill

- **Rate limits** on account creation (5 a minute), writes (120) and reads (600) per address (`server/src/router.js`, 2026-11-23).
- **One ranked ticket** per account a day, and a per-network cap on ranked tickets (`server/src/runs.js`).
- **Count posts** capped per network a day (`server/src/counts.js`).
- **Replay chunks** capped in size and count (`MAX_CHUNK_BYTES`, `MAX_SEQS`).

## Where to watch it

The Cloudflare dashboard, under Workers & Pages and then D1, shows requests, rows read and written, and the database size. Set a billing notification at $10 a month, so a surprise shows up in your email and not on the invoice.

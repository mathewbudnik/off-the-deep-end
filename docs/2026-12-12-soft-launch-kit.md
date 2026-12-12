# Soft-launch kit

Written 2026-12-12 (Claude). Launch plan L7 and the completion plan's Stage 2. Everything here is ready to use the day `RELEASE` flips. The post copy is a draft: change the wording to sound like you.

## 1. Before the flip

| # | Step | Who | State |
| --- | --- | --- | --- |
| 1 | Contact address in `privacy.html` and `terms.html` | Mathew supplies, Claude wires | done 2026-12-12 (`dailylab.help@gmail.com`) |
| 2 | Decide the address players use (section 2). It can't change later without wiping saves. | Mathew | waiting |
| 3 | Worker's `GITHUB_TOKEN` (section 3) | Mathew | done 2026-12-12 |
| 4 | Worker redeployed with the new counts | Claude | done 2026-12-12 (`promote-live`, `worker_only`) |
| 5 | Flip: `RELEASE = true` in `src/release.js`, drop the tunnel from `ORIGIN` in `server/wrangler.toml`, run `node tools/verify_build.mjs`, push | Claude | done 2026-12-12, on `daily-lab.pages.dev` (the domain is still open; see section 2) |
| 6 | Record the 15-second clip from a good run on a phone ("save clip" on the result screen) | Mathew | any time |
| 7 | Workers Paid ($5 a month) before a public post; not needed for ten testers (`docs/2026-11-23-launch-costs.md`) | Mathew | before section 5's public post |

## 2. The address: decide before anyone plays

Saves, streaks, the lab career and the account's secret live in the browser's storage, and a browser keeps that per address. A player who starts on `daily-lab.pages.dev` and is later sent to a new domain arrives as a stranger: no streak, no name, no history. So the address is picked once, before the soft launch.

- **Free, and already live:** `https://daily-lab.pages.dev`. It works, it has HTTPS, the link card already points at it. Staying here for good is a fine answer.
- **A real domain** costs about $10 to $30 a year depending on the ending. Registered through Cloudflare it is sold at cost, attaches to the Pages project in a few clicks, and comes with free email forwarding, which also gives a contact address (`hello@…`) that isn't a personal inbox.
- A move touches four places: `ORIGIN` in `server/wrangler.toml`, `og:image` and `og:url` in `index.html`, the Pages custom domain, and the contact lines.

## 3. The Worker's GitHub token

The Worker's clock starts the nightly rollover by dispatching `promote-live`. Without the token a changed sim never promotes on its own.

1. On the token page: **Repository access → Only select repositories → `off-the-deep-end`**. Permissions: **Actions: Read and write**, nothing else.
2. Expiry: the form is prefilled with 90 days. Pick a year if you'd rather not think about it; write the date in `server/README.md` either way. When it lapses the rollover stops silently (`no-token` in the Worker log, and `rollover-watch` opens an issue).
3. Generate, copy, then in a terminal:

```bash
cd server && npx wrangler secret put GITHUB_TOKEN
```

4. Redeploy the Worker:

```bash
gh workflow run promote-live -f worker_only=true
```

## 4. The ten-stranger test (one week)

Who: people who have never seen the game and owe you nothing. Send only the link. Watch three of them play without speaking; read the rest from the funnel. Afterwards ask one question: "What is this game? Say it in one sentence."

Where to find them (read each community's self-promotion rule before posting; most want a "playtest" or "feedback" flair and a participating account):

- r/playtesters and r/DestroyMyGame: built for this.
- r/roguelites, r/roguelikes (Saturday sharing thread), r/WebGames: the actual audience.
- A roguelike Discord's playtest channel.
- Friends of friends, not friends.

Read the numbers each morning:

```bash
node tools/funnel.mjs 7
```

| Measure | Column | Pass |
| --- | --- | --- |
| Got moving | `tank start` → `done` + `skip` | 9 of 10 |
| First-run depth | `ended on 1-6 / clear` | median 4 or deeper |
| Played again the same day | `again` against `dives` | 6 of 10 |
| Came back the next day | `return %` | 40 |
| Can say what it is | your one question | 7 of 10 |

Ten is a small sample: read each as clearly yes, clearly no, or run ten more. Also watch `rollover-watch` and `verify-board` issues on GitHub: a week with no missed rollover and no unverifiable run is the L7 exit.

## 5. Post copy (drafts)

**Playtest ask (r/playtesters, Discord):**

> Daily Lab: a daily roguelite for your phone browser. Looking for 10 first-time players.
>
> Everyone gets the same seeded dive each day. Your diver fires on its own; you steer, dash and pick items between floors. Six floors, a boss, then a board for the day. A run is about five minutes. No install, no account, no ads.
>
> [link]
>
> One thing I'd like back: after your first run, tell me in one sentence what you think the game is.

**Roguelike community (after the test passes):**

> I made a daily roguelite that runs in a phone browser: one seed a day, same for everyone
>
> The whole skill is movement. The gun aims itself, so a run is about where you stand and when you dash. Between floors you pull three items from a dispenser and keep one. Floor 6 is a layered boss that is weak to a different element per layer, then it goes endless. Your first dive of the day is the ranked one; after that you can re-dive the same seed for practice.
>
> Free, no install, no login: [link]
>
> It's a solo project, so blunt feedback is welcome, especially on the first two minutes.

**Short (a text to someone, or a social post with the clip):**

> One dive a day, same for everyone. Five minutes, in your phone browser. Today's boss is [strain]. [link]

Images to attach: `docs/store/01`–`05` (1170×2532), `docs/store/link-card-1200x630.png`, and the clip once recorded. A pasted link shows the link card on its own.

## 6. After the week

- Passed: take Workers Paid, post to the roguelike communities, and keep the same morning read.
- One measure clearly failed: fix that one thing only, then ten more strangers.
- Rarity tables run out on 2027-01-29 and after any sim change: `node tools/build_rarity.mjs --from <day> --days <n>`.

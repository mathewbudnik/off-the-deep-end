# Daily Lab Fast Loop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Daily Lab into a fast, 3-minute daily run. You tap DIVE and get a 3-card reel, then fight 5 floors of 25 s under a follow camera with free pods and chaos events, then face a 3-layer element-puzzle boss, then see the autopsy and a synergy web. There's no gold anywhere.

**Architecture:**
- The sim (`world.js`, deterministic, camera-agnostic) gets a bigger arena, spawns relative to the player, free picks recorded in `world.picks`, an event scheduler, and boss layers from Codex's `bosses.js` and `elements.js`.
- The renderer gets a camera transform for the world pass and a separate screen-space HUD pass.
- The game state machine gains a briefing and a pick state, and loses the shop.
- One new pure module, `offers.js`, makes every offer from the day plus the picks made so far (the middle path).

**Tech Stack:** plain JS ES modules, Canvas 2D plus DOM overlays, `node --test`, no dependencies.

**Spec:** `docs/2026-10-27-daily-lab-fast-loop-design.md`. Read it: it is the authority, and §13b holds rulings this plan relies on.

## Global Constraints

- **Running commands:** run everything from `daily-lab/` with `export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"`. `node --test` must pass at every commit, apart from tests explicitly marked `{ todo }` by Task 0 until Task 14.
- **No dependencies.** Plain ES modules, and no build step.
- **Determinism.** The sim (`world.js`, `waves.js`, `pods.js`, `challenges.js`, `offers.js`, `combat.js`) never uses `Math.random` or `Date`. Every random draw comes from `rngFor(seedKey, label)` or the world rng. Render randomness stays seeded.
- **The camera is render-only.** The sim may read the constant `VIEW` (world units) but never a camera object.
- **Colours.** `src/render/draw.js` contains no hex literals; colours come from `PALETTE` (pinned by `tests/render.test.js`). Art-spec palette rules apply:
  - mint is for the hero only;
  - mutants are cool, never warm;
  - warm means hope or grab-it;
  - danger yellow is only for threat tells;
  - no red damage border.
- **Files you don't own.** Never edit `assets/`, since Gemini owns it. Never stage files you didn't change: no `git add -A`, `git add .` or `git commit -a`. The working tree holds other agents' uncommitted art and docs.
- **Commit messages** end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (Sonnet implementers use their own model name).
- **Copy rule.** Card names are up to 5 words, and event banners are up to 3 words in caps. No paragraph appears before play. Descriptions show only on long-press or hover.
- **Gate:** `node tools/verify_build.mjs` (tests plus a 10-seed benchmark) passes at the end of every task.

## Review Focus

1. **A desktop landscape window and a short phone.** The camera scale formula (Task 3) must never show more than `VIEW_MAX`, never letterbox the world, and never let the HUD overlap the mute button. Task 3 tests 390×844, 1440×900 and 320×568.
2. **A player hugging a wall or corner.** The camera clamps inside the arena, spawns still land outside the visible rectangle and inside the arena bounds (Task 2), and edge arrows point the right way (Task 4).
3. **A tier ending while a pick is open, or a pod landing during an event.** The tier end resolves first, and a pick state never starts on the tier's last frame. Event timers and the tier clock freeze during `pick` (Tasks 5 and 9).
4. **A build where everything offered is at level 3, or the pool runs dry.** `reelOffers` returns fewer than 3 cards, never a duplicate or a level-3 id, and the UI handles 0–3 cards, with 0 meaning "Continue" (Tasks 6 and 8).
5. **Same picks in a different order.** Seeding uses the ordered pick list, so A-then-B and B-then-A may differ, and that's intended. The same ordered list always gives identical offers, including after pod and event picks (Task 6).

---

## File map

| File | Change |
|---|---|
| `src/world.js` | `ARENA` 450×800, `VIEW`, spawn ring, free pods, `pick` state, picks/pickLog, events, boss layers |
| `src/waves.js` | `TIER_SECONDS` 25, `FINAL_TIER` 6, `BOSS_AT` 2, surge, elite type |
| `src/offers.js` (new) | `reelOffers`, `podOffers`, `rewardOffers`, `linkedIds`, `counterIds` |
| `src/daily.js` | keep `draft` and the counter repair, drop `labPool`, `shops`, `mythicPreview`, `rerollOffers` and the old `podOffers`/`rewardOffers` |
| `src/game.js` | states `briefing → lab → fight ⇄ reel / pick → finalChoice → reward → endless → result` |
| `src/economy.js`, `src/ui/shop.js`, `tests/economy.test.js`, `tests/shop-reveal.test.js` | delete |
| `src/augments.js`, `src/reactions.js`, `src/combat.js` | coins removed, 3 coin augments retuned, goldBlast becomes nova |
| `src/challenges.js` | becomes the event scheduler, with item rewards, elite and vent |
| `src/pods.js`, `src/ui/pod.js` | free pods, multiple per tier; the pod bar is deleted in favour of the reel |
| `src/render/camera.js` (new) | camera state, smoothing, look-ahead, clamp, view scale |
| `src/render/draw.js` | camera world pass, screen HUD pass, edge arrows, boss layer look, no red border |
| `src/render/feel.js`, `src/main.js` | no rumble, a softer boss pause, the new screens |
| `src/ui/lab.js` | `showReel` shared by every pick |
| `src/ui/briefing.js` (new) | briefing card |
| `src/ui/web.js` (new) | synergy web |
| `src/ui/result.js` | web plus autopsy, dive number |
| `src/harness.js`, `tools/verify_build.mjs`, `tests/balance.test.js` | new loop strategies and targets |
| `index.html` | full-screen canvas (cabinet removed) |

---

### Task 0: Stabilise the working tree

**Files:**
- Commit (already modified, reviewed in the design §12):
  - `src/ui/lab.js`, `src/daily.js` (draft), `src/audio.js` (`playReelLock`), `src/harness.js`;
  - `src/waves.js` (`OPENING_PACK`, push radii), `src/world.js` (hurt and push boxes, `separate`, dart capsule, opening pack);
  - `src/input.js`, `src/main.js` (rect-relative resize, mute button `position:absolute`), `src/render/draw.js` (shadows, shot sprites);
  - `package.json`;
  - their tests: `tests/{audio,daily,lab-reveal,pods,ui-text,waves,world}.test.js`.
- Restore: `index.html` with `git checkout -- index.html`. The cabinet is replaced in Task 3.

**Interfaces:** Produces a clean base. `git status` shows only files other agents own: `assets/`, untracked docs and tools, `docs/agent-handoff.md`, `CLAUDE.md`, `AGENTS.md` and similar.

- [ ] **Step 1:** Run `node --test`. Expected: 503 pass and 4 fail ("good strategies sometimes clear", "good runs end with 6-10 distinct augments", "a mythic costs about 2-4 tiers of income", "challenge gold is a real share of income").
- [ ] **Step 2:** In `tests/balance.test.js`, mark exactly those 4 tests `{ todo: "retuned in fast-loop Task 14" }`. Run `node --test`. Expected: 0 fail.
- [ ] **Step 3:** Run `git checkout -- index.html`, then `node tools/verify_build.mjs`. Expected: PASS.
- [ ] **Step 4:** Commit in two commits, staging only the listed files:
  - `feat(lab): 3-card opening reel draft` (lab.js, daily.js, audio.js, harness.js and their tests);
  - `feat(combat): opening pack, hurt/push boxes, dart capsule, shot sprites` (the rest).

### Task 1: Feel fixes from the approved batch

**Files:** `src/render/draw.js`, `src/main.js`, `src/render/feel.js`, `tests/main-feel.test.js`, `tests/render.test.js`, `tests/draw.test.js`

**Interfaces:** `freezeForFrame(state, kills, damage, enemies, now)` keeps its signature. `HIT_FREEZE` becomes `{ dur: 0.06, gap: 1.0 }`.

- [ ] **Step 1: Failing tests.**
  - `draw does not stroke a siren perimeter when the player is hurt`: with a stub ctx recording `strokeStyle`/`strokeRect`, and `world.player.hurtT = 0.05`, there's no `strokeRect` with `PALETTE.siren`.
  - `boss hit freeze waits 1 s between pauses`: two boss hits 0.6 s apart give one freeze.
  - `no boss hit freeze within 0.5 s after a kill freeze`: a shared budget, so the state's `lastAt` within 0.5 s blocks hit freezes.
  - In `main-feel.test.js`, replace the damage-rumble tests with `player damage never sets a shake`.
- [ ] **Step 2:** Run `node --test`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.**
  - Delete `drawPlayerHurt` and its call.
  - In `main.js`, delete `lastHurtAt` and the hurt-shake branch. Keep consuming `w.lastHurtT` so nothing else changes.
  - In `freezeForFrame`, a hit freeze also requires `now - state.lastAt >= 0.5`.
  - Update the `feel.js` header comment to match.
- [ ] **Step 4:** Run `node --test` and verify_build. Expected: PASS.
- [ ] **Step 5:** Commit `fix(feel): drop hurt border and rumble, soften boss-hit pause`.

### Task 2: Bigger arena and spawns around the player (sim)

**Files:** `src/world.js`, `src/pods.js`, `src/challenges.js`, `src/render/fx.js`, `tests/world.test.js`, `tests/pods.test.js`, `tests/challenges.test.js`

**Interfaces:**
- Produces `export const ARENA = { w: 450, h: 800 }` and `export const VIEW = { w: 180, h: 320 }` (the nominal phone view in world units) from `world.js`.
- Produces `spawnPoint(world, edge, along, margin) -> {x, y}`, exported for tests.
- Every arena-size literal (`360`, `640`, `ARENA_W`, `ARENA_H` in `pods.js` and `challenges.js` point ranges) derives from `ARENA`. Challenge points are drawn within a `VIEW`-sized box around the arena centre scaled to `ARENA`, in the existing ranges times `ARENA.w/360` and `ARENA.h/640`.

- [ ] **Step 1: Failing tests** in `world.test.js`.
  - `player starts at the arena centre`: (225, 400).
  - `spawnPoint lands outside the view rectangle around the player`: for each edge 0–3 and along in {0, 0.5, 1}, with the player at the centre, the point is outside `|dx| <= VIEW.w/2 && |dy| <= VIEW.h/2`.
  - `spawnPoint stays within ARENA expanded by margin`: with the player at (5, 5), every result has `-m <= x <= ARENA.w + m`.
  - `a player in a corner still gets spawns outside view when the arena allows`: at (5, 5), edges 1 and 3 (right and bottom) land outside view.
- [ ] **Step 2:** Run `node --test tests/world.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `spawnPoint` uses the rectangle `VIEW` around the player, expanded by `margin = radius + 6`. Edge 0 is left, 1 right, 2 top, 3 bottom, and `along` runs across that side.
  - Clamp the result to `[-margin, ARENA + margin]`.
  - If clamping put it inside the view rectangle, mirror to the opposite side, then clamp again.
  - `spawnEnemy` and `OPENING_PACK` use it.
  - `fx.js` `W`/`H` follow `ARENA` (no change needed beyond confirming the import).
- [ ] **Step 4:** Fix tests that hard-code 360/640 by deriving from `ARENA`. Run `node --test` and verify_build. Expected: PASS.
- [ ] **Step 5:** Commit `feat(world): 450x800 arena, spawns just outside the player's view`.

### Task 3: Follow camera and the screen-space HUD

**Files:**
- Create: `src/render/camera.js`, `tests/camera.test.js`
- Modify: `src/render/draw.js`, `src/main.js`, `index.html`, `src/render/fx.js` (draw-culling only), `tests/draw.test.js`, `tests/render.test.js`

**Interfaces:**
- Consumes `ARENA` and `VIEW` (Task 2).
- Produces from `camera.js`:
  - `export const VIEW_MAX = { w: 360, h: 400 }`;
  - `export const LOOK_AHEAD = 0.2, CAM_SMOOTH = 8`;
  - `createCamera(world) -> {x, y}`, centred on the player;
  - `updateCamera(cam, world, dt, view) -> cam`. It moves toward the player plus `LOOK_AHEAD * VIEW.w` along `world.moveFacing` (only while `world.player.moving`), with exponential smoothing `k = 1 - exp(-CAM_SMOOTH*dt)`, then clamps so the visible rect stays inside `ARENA`. On an axis where the visible span is at least the arena span, it centres on the arena.
  - `viewScale(cw, ch) -> number`, equal to `Math.max(cw / VIEW_MAX.w, ch / VIEW_MAX.h, Math.min(cw / VIEW.w, ch / VIEW.h))`.
  - `worldToScreen(view, cam, x, y) -> {x, y}`.
- `computeView(cw, ch)` in `draw.js` now returns `{ scale: viewScale(cw,ch), cw, ch, hud }`, where `hud = { scale: Math.min(cw / 360, ch / 640), ox, oy: 0 }`. The HUD is a 360-wide virtual strip, centred horizontally and anchored to the top.
- `draw(ctx, world, view, pool, fx, shake, cam)`. The world pass translates to the `cam` centre, and the HUD and GO pass use `view.hud`.

- [ ] **Step 1: Failing tests** (`camera.test.js`).
  - `viewScale on a 390x844 phone shows ~180 units across`: `390 / viewScale(390,844)` is within 175–185.
  - `viewScale on 1440x900 never shows more than VIEW_MAX`: the visible w is at most 360 and the visible h at most 400.
  - `viewScale on 320x568 shows at most VIEW_MAX`.
  - `updateCamera clamps inside the arena with the player in a corner`: the player at (0, 0) gives a cam whose visible rect has `left >= 0` and `top >= 0`.
  - `updateCamera leads in the swim direction`: after 2 s of updates with the player at the centre moving right, `cam.x > player.x + 0.15*VIEW.w`.
  - `updateCamera is still when the player is still`: after convergence it doesn't move.
- [ ] **Step 2:** Run `node --test tests/camera.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement `camera.js`.** Run its tests. Expected: PASS.
- [ ] **Step 4: Failing draw tests.**
  - `world pass is translated so the camera centre is the canvas centre`: with a stub ctx, the first `setTransform` after clearing equals `scale, 0, 0, scale, cw/2 - cam.x*scale, ch/2 - cam.y*scale` (plus shake).
  - `HUD text is drawn with the hud transform, not the camera`.
  - `enemies outside the visible rect plus 40 units are not drawn`.
- [ ] **Step 5: Implement.**
  - `draw` takes `cam`.
  - Split it into `drawWorld` (camera transform, clip to `ARENA`) and `drawScreen` (HUD, challenge HUD, GO, all on `view.hud`).
  - Cull enemies, shots and fx floor tiles outside the visible rect plus 40 units.
  - In `main.js`, create `cam` per world (with `fxFor`), call `updateCamera(cam, w, dt, view)` each frame before `draw`, and pass `cam`.
  - Revert `index.html` to full-screen, as at HEAD.
  - The mute button stays at top-right, 12px, and the HUD keeps its right side clear for 48 HUD px.
- [ ] **Step 6:** Run `node --test` and verify_build. Expected: PASS.
- [ ] **Step 7: Browser check.** Use launch config "daily", `?sim&fresh`, phone preset. Screenshot: the hero is roughly thumb-sized in the centre, the floor scrolls when moving, and the HUD and mute button are readable and clear of each other.
- [ ] **Step 8:** Commit `feat(render): follow camera, 2x zoom, screen-space HUD`.

### Task 4: Edge arrows

**Files:** `src/render/draw.js`, `tests/draw.test.js`

**Interfaces:**
- Consumes `cam`, `view` and `worldToScreen` (Task 3).
- Produces `edgeArrows(world, cam, view) -> [{x, y, angle, tone}]`, in screen pixels.
  - It includes the live pod (`tone: "hope"`), the hunt's marked enemy (`"hope"`), the vip drone (`"hope"`), elites (`e.elite`, `"danger"`) and the boss (`"danger"`).
  - It includes only targets outside the visible rect.
  - The arrow sits on the rect inset 18 px from the screen edge, along the line from the screen centre to the target.

- [ ] **Step 1: Failing tests.**
  - `no arrow for an on-screen pod`.
  - `an off-screen pod to the right gives an arrow on the right edge pointing right`: x ≈ `cw - 18`, angle ≈ 0.
  - `grunts never get arrows`.
  - `boss arrow tone is danger`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement**, and draw the arrows in `drawScreen` as filled triangles. Hope uses `PALETTE.hope.orange` and danger uses `PALETTE.danger`, at 14 device-independent px.
- [ ] **Step 4:** Run `node --test` and verify_build. Expected: PASS.
- [ ] **Step 5:** Commit `feat(render): edge arrows for off-screen pods, targets, elites, boss`.

### Task 5: Run structure (5 floors of 25 s, then a boss floor, with reels between and no shop)

**Files:** `src/waves.js`, `src/world.js`, `src/game.js`, `src/main.js`, `src/render/draw.js` (HUD tier text), `tests/waves.test.js`, `tests/game.test.js`, `tests/world.test.js`

**Interfaces:**
- `TIER_SECONDS = 25`, `FINAL_TIER = 6` (tier 6 is the boss floor: grunts plus the boss at `BOSS_AT = 2`), `SURGE_SECONDS = 6`.
- `tierPlan(key, tier).spawnRate(t)` doubles for `t >= TIER_SECONDS - SURGE_SECONDS` on non-boss tiers.
- `world.picks: string[]`, the ordered ids picked this run, including the opening.
- `world.pickLog: [{ source: "draft"|"reel"|"pod"|"event"|"reward", offers: string[], pick: string|null }]`.
- `takePick(world, source, offers, id)`, exported from `world.js`. It validates `id ∈ offers` and level below 3, raises `owned`, pushes to `picks` and `pickLog`, then calls `refreshStats`. A null id logs a skip.
- Game states: `"briefing" | "lab" | "fight" | "reel" | "pick" | "finalChoice" | "reward" | "endless" | "result" | "locked"`. `"shop"` is gone. `"pick"` is defined here and populated in Task 9.
  - `createGame` starts in `"briefing"`. `game.dive()` moves briefing to lab.
  - `game.release(id)` takes a single id (not a Map). It creates the world with empty `owned`, then calls `takePick(w, "draft", day.draft, id)`.
  - A tier clear goes to `"reel"`, with `game.reelOffers` set by the caller in Task 6. Until then it uses `day.draft`-free placeholder offers: `[]`.
  - `game.takeReel(id|null)` takes the pick, starts the next tier and returns to `"fight"`.
- HUD shows `FLOOR n/5`, and `BOSS` on tier 6.

- [ ] **Step 1: Failing tests.**
  - `tier plan surges in the last 6 s`: `spawnRate(20) >= 2 * spawnRate(18)*0.9`.
  - `boss floor spawns the boss at 2 s`.
  - `new game starts at briefing; dive goes to lab; release(id) spends the attempt and starts tier 1 owning id at L1`.
  - `tier clear goes to reel; takeReel(id) starts the next tier and logs the pick`.
  - `takeReel(null) logs a skip and continues`.
  - `picks and pickLog record draft then reel picks in order`.
  - Replace every old `shop`/`shopDone` test with these.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - In `main.js`, the briefing state shows the old lab screen temporarily until Task 12. `showLab`'s callback adapts with `(owned) => game.release([...owned.keys()][0])` until Task 8. Strategies must not use `priceOf`, which Task 7 deletes; the draft picks by rarity rank. Reel states reuse `showLab` with `[]` until Task 8. That's acceptable mid-plan because the app still runs.
  - The harness calls `release(strat.draft(day))` and `takeReel(strat.reel(offers))`. The strategies' interface becomes `{ draft(day) -> id, reel(offers, owned) -> id|null, pod(offers, owned) -> id|null }`.
- [ ] **Step 4:** Run `node --test` and verify_build. Expected: PASS, except the `{todo}` balance tests.
- [ ] **Step 5:** Commit `feat(game): 5x25s floors + boss floor, reel between floors, no shop state`.

### Task 6: Offers on the middle path, with the synergy lean and counter guarantee

**Files:**
- Create: `src/offers.js`, `tests/offers.test.js`
- Modify: `src/daily.js`, `src/game.js`, `src/world.js`, `src/harness.js`, `tests/daily.test.js`

**Interfaces:**
- Consumes `AUGMENT_ELEMENT_MAP`, `calculateDamage`, `ELEMENTS` (elements.js), `BOSS_LAYERS`, `bossForDay` (bosses.js), `REACTIONS` (reactions.js), and `weightsFor` from `daily.js` (export it).
- Produces, from `offers.js`:
  - `linkedIds(owned: Map) -> Set<id>`: ids that complete a reaction with an owned id, or share a non-kinetic element with an owned id. Never an owned level-3 id.
  - `counterIds(dayKey, layerIndex) -> Set<id>`: ids whose element `calculateDamage(el, BOSS_LAYERS[bossForDay(dayKey)][layerIndex], 1).isStrong`.
  - `reelOffers(day, picks: string[], n: number, owned: Map) -> string[]` (0–3 ids). `n` is the reel number: 1–5 between floors (n = tier just cleared), and `"e" + k` for endless. The rules:
    - The rng is `rngFor(day.seedKey, "reel" + n + "|" + picks.join(","))`.
    - The 3 slots are drawn with `weightsFor(min(n, 5) - 1)` rarity weights.
    - Never include a duplicate, an id at level 3, or an id unknown to `getAugment`.
    - **Synergy lean:** if `linkedIds(owned)` is non-empty, slot 0 draws from it (seeded). Slots are then shuffled by the same rng.
    - **Counter guarantee:** for `n ∈ {1, 2, 3}`, if no offered id is in `counterIds(day.key, n - 1)`, replace the last non-linked slot with a seeded pick from that set (one available below level 3). If none is available, leave it.
  - `podOffers(day, picks, tier, podIndex, owned) -> string[]`, with the rng label `"pod" + tier + "#" + podIndex + "|" + picks`, the same lean and no counter rule.
  - `rewardOffers(day, picks, k, owned) -> string[]`, with the label `"reward" + k + "|" + picks`.
- From `daily.js`, remove `labPool`, `shops`, `mythicPreview`, `rerollOffers` and the old `podOffers`/`rewardOffers` and their exports.
  - Keep `draft`.
  - The counter repair now applies to `draft` instead: if `day.draft` has no counter for layer 0, swap the element-branch card for a seeded counter from `DRAFT_BRANCHES[0]` ∪ `counterIds(key, 0)`.
  - `buildDay`'s reroll loop condition becomes: at least 2 reactions reachable from `AUGMENTS` minus nothing. In practice it always passes, so remove the loop and keep `seedKey = key`. The `seedKey` field stays for compatibility.
- `game.js` sets `game.reelOffers = reelOffers(day, w.picks, w.tier, owned)` on tier clear.

- [ ] **Step 1: Failing tests** (`offers.test.js`).
  - `same day + same picks give identical reel offers`.
  - `different picks give (usually) different offers`: across 20 days, more than 15 differ.
  - `reel never offers duplicates, level-3 ids, or unknown ids`: fuzz 30 days × 50 random pick paths (seeded `mulberry`).
  - `returns fewer than 3 when the pool is exhausted`: owned has every augment at L3, so the result is `[]`.
  - `slot lean: with an owned reaction half, at least one linked id is offered in ≥ 80% of 200 sampled reels`.
  - `counter guarantee on every path`: for 60 days and 40 seeded pick paths each, reels 1, 2 and 3 each contain a counter id for layers 0, 1 and 2 respectively, whenever `counterIds` has an id below L3.
  - In `daily.test.js`, `draft has a layer-0 counter on every 2026 day` (365 keys).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement**, then delete obsolete daily tests about lab pools and shops.
- [ ] **Step 4:** Run `node --test` and verify_build. Expected: PASS.
- [ ] **Step 5:** Commit `feat(offers): middle-path seeding by picks, synergy lean, counter guarantee`.

### Task 7: Remove gold

**Files:**
- Delete: `src/economy.js`, `src/ui/shop.js`, `tests/economy.test.js`, `tests/shop-reveal.test.js`
- Modify: `src/world.js`, `src/combat.js`, `src/augments.js`, `src/reactions.js`, `src/challenges.js`, `src/pods.js`, `src/render/draw.js`, `src/ui/pod.js`, `src/ui/augment-copy.js`, `src/harness.js`, `src/dev.js`, `tests/*` that reference coins, wallet or prices

**Interfaces:**
- `world.wallet`, `enemy.coins`, `coinScale`, `earn`, `shopBuy`, `buyFromPod` and `challengeGold` are all gone. `buildStats(owned, level, ctx)` drops the `coins` parameter and the `"coin"` scaling unit.
- Retuned augments keep their ids, names, icons and tiers, so the icons and the element map still work:
  - `loot-goblin` (common, onKill): `heal{amount: 2}`, line `"Kills patch you up"`.
  - `hoarders-hunger` (rare, scaling): `per: "kill"`, `damagePct 0.002`, cap 300, line `"Damage grows with every kill"`.
  - `midas-apocalypse` (mythic, onKill): `explode{radius: 70, dmgMult: 1.5}` plus `damagePct 0.15`, line `"Every kill bursts, +15% damage"`.
- Reaction `goldBlast` becomes `nova` with the same radius and dmgMult, minus `coins`. Every reaction colour is unchanged.
- The `price` fields on augments are deleted.

- [ ] **Step 1: Failing tests.**
  - `no augment mentions coins or gold in its line`.
  - `buildStats has no coin unit`.
  - `killing an enemy never creates world.wallet`.
  - `goldBlast no longer exists in REACTIONS`.
  - `the 3 retuned augments keep id, name, tier and icon`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Remove the HUD coin text.
  - The pod bar (`ui/pod.js`) stays only as a stub until Task 9, which deletes it.
  - Remove `dev.js` coin buttons.
- [ ] **Step 4:** Run `grep -rn "coin\|wallet\|shopPrice\|priceOf" src tests`. Expected: only the reaction comment history, or nothing.
- [ ] **Step 5:** Run `node --test` and verify_build. Expected: PASS.
- [ ] **Step 6:** Commit `feat(economy): remove gold, shop and prices; retune coin augments`.

### Task 8: One reel UI for every pick

**Files:** `src/ui/lab.js`, `src/main.js`, delete `src/ui/reward.js`, `tests/lab-reveal.test.js`

**Interfaces:**
- `showReel(root, { offers: string[], owned: Map, title: string, labels?: string[] }, onPick: (id|null) => void) -> { destroy }`.
  - It keeps the existing spin and lock timing (`REEL_TICK_MS`, `DRAFT_LOCK_MS`) and `audio.playReelTick`/`playReelLock`.
  - **Cards:** an icon, a name, an element pip (a coloured dot from `ELEMENT_COLOUR` in `palette.js`, new: plasma `PALETTE.hope.orange`, radiation a lime added to the palette, nanites violet, gravity navy, cryo cyan, kinetic none), a rarity rim, and "Lv n→n+1" when owned.
  - **Auto-pick:** the middle card (index 1, else 0) pulses at `PULSE_MS = 5000` and is picked at `AUTO_MS = 8000`. The timers start after the last lock.
  - **Long-press:** 450 ms long-press (or hover on desktop) shows `augment-copy.js` inspection text in a tooltip.
  - **Empty offers:** with 0 offers it shows one "Continue" button that calls `onPick(null)`.
- `showLab(root, day, onRelease)` becomes `showReel` with `title: "Pick your starter"`, the `DRAFT_LABELS` and `onRelease(id)`.
- Between floors the title is `"FLOOR n CLEAR"`, and the endless reward title is `"BOSS DOWN"`. Endless reward uses `showReel`, and `reward.js` is deleted.
- After a pick, `main.js` flashes the hero (render: `world.pickFlashT = world.t`, with `drawHero` whitening for 0.15 s) and shows GO (the existing `drawGo`).

- [ ] **Step 1: Failing tests** (jsdom-free, using the existing fake-DOM helpers in `lab-reveal.test.js`).
  - `showReel renders 3 cards with name and element pip, no price text`.
  - `auto-picks the middle card at 8 s after the last lock`.
  - `0 offers renders Continue which calls onPick(null)`.
  - `owned card shows Lv1→Lv2`.
  - `no element pip for kinetic`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement**, and wire `main.js` for `lab`, `reel` and `reward`.
- [ ] **Step 4:** Run `node --test` and verify_build. Expected: PASS.
- [ ] **Step 5: Browser check** (phone preset). The reel spins and locks, tapping starts the floor, and between-floor reels appear and pick.
- [ ] **Step 6:** Commit `feat(ui): one reel for draft, floors and rewards`.

### Task 9: Free bonus pods that pause the fight

**Files:** `src/pods.js`, `src/world.js`, `src/game.js`, `src/main.js`, delete `src/ui/pod.js`, `tests/pods.test.js`, `tests/game.test.js`

**Interfaces:**
- `podSchedule(seedKey) -> PodSpec[][]`, indexed by tier − 1 for tiers 1–5. The counts are tier 1: 1, tiers 2–3: 1, tiers 4–5: 2. Each spec is `{ tier, index, at, candidates }`.
  - The `at` values are seeded in `[3, TIER_SECONDS - SURGE_SECONDS - POD.life]`, with at least 8 s between pods in one tier.
  - Endless gets 1 per tier via `endlessPod`.
- `POD.life = 6` and `POD.chance` is removed (pods always come). A pod can't land in the last `POD.life` seconds of a tier.
- `world.pendingPick: null | { source: "pod" | "event", offers }`. A landed pod with the player inside sets `pendingPick = { source: "pod", offers: podOffers(day, picks, tier, index, owned) }`, removes the pod and sets `world.state = "pick"`. `update` does nothing while the state isn't `"fight"`, so every clock freezes.
- Ordering: in `update`, the tier-end check runs before the pod open check, so a pick never starts on the tier's last frame.
- `game.step` maps `w.state === "pick"` to `game.state = "pick"` and remembers `game.resumeState` (fight or endless). `game.takePick(id|null)` calls `takePick(w, w.pendingPick.source, offers, id)`, clears `pendingPick`, sets `w.state = "fight"` and restores the game state.
- `main.js` shows `showReel` with the title `"SUPPLY POD"` in the `pick` state.

- [ ] **Step 1: Failing tests.**
  - `tier 4 schedules 2 pods at least 8 s apart`.
  - `no pod lands in the last 6 s of a tier`.
  - `walking into a landed pod pauses the world in pick state`: two updates later, `t` hasn't advanced.
  - `takePick resumes the fight and logs source pod`.
  - `tier end on the same frame as entering a pod resolves the tier end, no pick`.
  - `pod offers depend on picks so far`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** The harness's autopilot goal steers to a pod when the strategy's `pod(offers)` would take something, and picks instantly in `pick` state.
- [ ] **Step 4:** Run `node --test` and verify_build. Expected: PASS.
- [ ] **Step 5:** Commit `feat(pods): free pods, up to 2 per floor, pause-to-pick`.

### Task 10: Chaos events with anti-overwhelm rules

**Files:** `src/challenges.js` (keeps its name), `src/waves.js`, `src/world.js`, `src/render/draw.js`, `src/main.js`, `tests/challenges.test.js`, `tests/draw.test.js`

**Interfaces:**
- `CHALLENGE_TYPES` gains `"elite"` and `"vent"`.
- Labels become caps of 3 words or fewer:
  - holdZone `HOLD ZONE`
  - noDash `NO DASH`
  - untouched `UNTOUCHED`
  - hunt `HUNT IT`
  - frenzy `FRENZY`
  - collector `GRAB ALL`
  - closeCall `CLOSE CALL`
  - keepAway `GUARD DRONE`
  - elite `ELITE!`
  - vent `VENT!`
  
  `detail` is removed from the HUD.
- `challengeSchedule(seedKey) -> Spec[][]` for tiers 1–5: tier 1 has `[]`, tiers 2–3 have 1, tiers 4–5 have 2. Each spec is `{ tier, type, at, reward, ...params }`, where `reward ∈ {"pick","heal","levelUp"}` is seeded.
  - The second event's `at` is at least the first's `at + EVENT_MAX[type] + 5`, where `EVENT_MAX` is each type's max duration in seconds: holdZone 14, noDash 12, untouched 14, hunt 12, frenzy 12, collector 10, closeCall 15, keepAway 10, elite 12, vent 8.
  - If the event wouldn't end before `TIER_SECONDS - SURGE_SECONDS`, it's dropped.
- **Runtime:** a scheduled event whose `at` arrives while another is active is postponed until 5 s after that one ends, and dropped if it no longer fits.
- **Rewards on win:**
  - `pick`: sets `pendingPick = { source: "event", offers: rewardOffers(day, picks, "ev"+tier+type, owned) }` and the pick state.
  - `heal`: +30% maxHp.
  - `levelUp`: one owned augment below L3, seeded from `rngFor(seedKey, "lvl"+tier)` over the sorted owned ids, gets +1 via `takePick(world, "event", [id], id)`.
- **elite:** spawns one elite at `spawnPoint`. The elite is a runner or swarmer (seeded) with `elite: true`, hp ×4, radius ×1.4 and damage ×1.5. It wins on kill and fails at 12 s. Kill events carry `elite: true` (feel.js already uses it).
- **vent:** a seeded zone `{x, y, r: 55, dir}` within the view-sized box around the player at start. For 8 s, inside it the player's speed is ×0.6 and they're pushed 40 u/s along `dir`. It never damages. It always "wins" (survive) and its reward is `heal`.
- **Banner:** on start, `drawScreen` shows the icon and label centred at 30% height for 1.0 s (scale-in, like GO), then a corner tag (icon, label, ring, seconds left) at top-left under the HP bar. The tag replaces `drawChallengeHud`'s text line. Reward icon glyphs: pick 🎁, heal ✚, levelUp ⬆.
- **Colours:** zone, canister and drone are warm (`PALETTE.hope.*`). The elite ring and vent bubbles use `PALETTE.danger` only on the elite wind-up; the vent uses `PALETTE.world.sheen` (water).

- [ ] **Step 1: Failing tests.**
  - `tier 1 has no events`.
  - `tiers 4-5 events are at least EVENT_MAX+5 apart and end before the surge` (365 days).
  - `a late event waits for the active one plus 5 s`.
  - `winning a heal event heals 30%`.
  - `winning a pick event enters pick state with event offers`.
  - `levelUp raises one owned augment, deterministic per seed`.
  - `elite spawns with elite flag and 4x hp; killing it wins`.
  - `vent slows and pushes but never damages`.
  - `banner draws the label for 1 s then the corner tag`.
  - `every label is at most 3 words`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `node --test` and verify_build. Expected: PASS.
- [ ] **Step 5: Browser check** with `?dev` (start a tier-4 world). The banner reads cleanly, there's only one event at a time, and the tag ring counts down.
- [ ] **Step 6:** Commit `feat(events): chaos event scheduler, item rewards, elite ambush, vents`.

### Task 11: The boss puzzle (layers, elements, breaks)

**Files:** `src/world.js`, `src/combat.js`, `src/waves.js`, `src/render/draw.js`, `src/render/numbers.js`, `src/render/feel.js`, `src/render/palette.js`, `tests/world.test.js`, `tests/combat.test.js`, `tests/draw.test.js`

**Interfaces:**
- Consumes `createBoss`, `damageBoss`, `tickBoss`, `BOSS_LAYERS`, `bossForDay` (bosses.js), plus `calculateDamage` and `AUGMENT_ELEMENT_MAP` (elements.js).
- When the boss spawns, `spawnEnemy` attaches `e.boss = createBoss(bossForDay(world.day.key), 1)`, with each layer's hp scaled by the tier plan's `hpMult`. Add an optional `hpScale` param to `createBoss`; it defaults to 1, so the existing tests are unchanged. `e.hp`/`e.maxHp` mirror the current layer.
- `buildElements(owned) -> Set<element>`, exported from `combat.js`: the non-kinetic elements of owned ids.
- `bossLayerMultiplier(elements, layer) -> { mult, tone }`: `1.5` with tone `"strong"` if any owned element is strong vs the layer. Otherwise `LAYER_RESIST = 0.5` with tone `"resist"`.
- `applyDamage` on a boss multiplies by that, then routes through `damageBoss`. The damage event gets `tone`.
  - On `layerBroken && !isDead`, push `world.events.layerBreak {x, y, layer, next}`, spawn 4 swarmers at `spawnPoint`, and multiply the boss speed by 1.25.
  - During `transitionRemaining > 0` the boss takes no damage.
- **Render:**
  - `drawEnemy` overlays the boss's current layer: plating is 6 grey hex plates (`PALETTE.mutant[2]`), barrier a translucent bubble (`PALETTE.world.sheen`, alpha 0.35), flesh a pulsing violet rim (`PALETTE.mutant[5]`), swarm 10 orbiting dots.
  - The boss HP bar shows 3 segments.
- **Numbers:** tone `"strong"` gives 1.4× size in `ELEMENT_COLOUR` of the matching element. Tone `"resist"` gives 0.8× size in `PALETTE.term.dim` grey.
- **Feel:** `freezeForFrame` also accepts `layerBreak` events, giving a `0.15 s` freeze that ignores gaps. `shakeFor` gets a layer break with amp 6.

- [ ] **Step 1: Failing tests.**
  - `boss spawns with today's strain layers`.
  - `a counter element deals 3x the damage of a non-counter`: 1.5 vs 0.5.
  - `breaking layer 0 moves to layer 1, pushes layerBreak, spawns 4 swarmers, speeds the boss`.
  - `no damage during transition`.
  - `final layer break kills the boss and clears the run`.
  - `kinetic-only build deals resist damage to every layer`.
  - `draw: plating overlay drawn for a plating boss`.
  - `numbers: strong tone draws larger than resist`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `node --test` and verify_build. Expected: PASS.
- [ ] **Step 5:** Commit `feat(boss): 3-layer element puzzle with breaks`.

### Task 12: Briefing card

**Files:** Create `src/ui/briefing.js` and `tests/briefing.test.js`; modify `src/main.js`, `src/render/palette.js` (if a colour is needed), `docs/agent-handoff.md` (append only, a Gemini art request)

**Interfaces:**
- `diveNumber(key) -> number` equals the days since `2026-10-27` plus 1, computed in UTC like `bossForDay`.
- `showBriefing(root, day, onDive) -> { destroy }`. It shows:
  - `DIVE #n`;
  - the boss portrait (an `<img>`/canvas of `mutants/boss_amalgam_idle` frame 0 at 2×, CSS `filter: brightness(0.15)` plus a cool glow, with a CSS circle fallback if the sheet is missing);
  - the strain name (`STRAIN_NAMES` from `result.js`, exported);
  - 3 layer icons as inline SVG: plating a hexagon, barrier a circle with a highlight arc, flesh a wavy blob, swarm 5 dots;
  - one `DIVE` button.

  The icons and button fade in over about 600 ms. No other text appears.
- `main.js` shows the briefing in `"briefing"`, and the DIVE button calls `game.dive()`. `music` treats `"briefing"` like menus.
- Gemini request, appended to `docs/agent-handoff.md` with `>>`-style append: never rewrite the file, and stage only your hunk with `git add -p`. It asks for:
  - `ui/layer_plating|barrier|flesh|swarm.png` at 16×16;
  - `ui/arrow.png`;
  - boss portraits `mutants/boss_<strain>_portrait.png` at 64×64.
  
  The code already falls back.

- [ ] **Step 1: Failing tests.**
  - `diveNumber("2026-10-27") === 1, ("2026-11-03") === 8`.
  - `briefing shows DIVE #n, strain name, 3 layer icons in phase order, one button, no other text`.
  - `tapping DIVE calls onDive once`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `node --test` and verify_build. Expected: PASS.
- [ ] **Step 5:** Commit `feat(ui): Nightreign-style briefing card`.

### Task 13: Synergy web and the result screen

**Files:** Create `src/ui/web.js` and `tests/web.test.js`; modify `src/game.js` (result carries `path`), `src/ui/result.js`, `tests/result.test.js`

**Interfaces:**
- `result.path = world.pickLog` (copied), and `result.dive = diveNumber(key)`.
- `webModel(result) -> { nodes, links }`, pure:
  - **nodes:**
    - `{ id, kind: "pick", order, source }` for each logged pick;
    - `{ id, kind: "passed", order }` for each passed offer at that pick;
    - `{ id: element, kind: "element", counter: bool }` for the 5 elements, where `counter` means strong vs any of today's boss layers.
  - **links:**
    - `{ a, b, kind: "path" }` between consecutive picks;
    - `{ a, b, kind: "reaction", name }` for reactions in `result.reactions` (found);
    - `{ a, b, kind: "nearMiss" }` where one reaction id was picked and its partner appeared as a passed offer. It carries no name.
    - `{ a: pick, b: element, kind: "element" }` for each pick's element.
- `showWeb(root, result) -> { destroy }` renders an inline SVG:
  - picks on a left-to-right path;
  - passed offers dimmed above and below;
  - elements ringing the edge, with counters glowing;
  - reaction lines lit (warm), near-miss lines dotted, labelled "?".
  
  Tapping a node shows its name and line. The SVG is at most 360 px wide and scales down.
- `showResult` order: on a loss the autopsy text and then the web; on a win the share card and then the web. `shareText` uses `INTO THE DEEP #${result.dive}` in place of the key.

- [ ] **Step 1: Failing tests.**
  - `webModel links picks in order`.
  - `passed offers become passed nodes at their pick's order`.
  - `found reactions are named links; near misses are unnamed`.
  - `undiscovered reactions never appear by name anywhere in the model`.
  - `today's counters are flagged`.
  - `share card uses the dive number`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `node --test` and verify_build. Expected: PASS.
- [ ] **Step 5:** Commit `feat(result): synergy web, dive number on share card`.

### Task 14: Balance retune and the gate

**Files:** `src/harness.js`, `tools/verify_build.mjs`, `tests/balance.test.js`, `src/waves.js` / `src/world.js` (numbers only)

**Interfaces:**
- Strategies:
  - `synergy`: picks a linked id if offered, else the highest rarity, and always takes pods.
  - `greedyCheap`: the lowest rarity first; it's renamed `firstCard` and takes offers[0].
  - `random`: seeded.
- `simulateRun` returns `{ ..., picks: n, path }`. `session` is `clearTime + 6 * 3` (reel seconds).
- **Targets** (rewrite `balance.test.js`, removing the 4 todos and the gold tests):
  - `random rarely clears`: rate ≤ 0.05.
  - `synergy sometimes clears`: 0.05 ≤ rate ≤ 0.35.
  - `firstCard clears less than synergy`.
  - `good runs end with 6-10 distinct augments`: the median of runs reaching tier 5.
  - `a cleared run lasts 150-210 s of fight time`: clearTime.
  - `endless still ends`: a god build dies before 600 s of endless.
- Tune only numbers: tierPlan `base`, `hpMult` growth, the boss `PHASE_HP_SHARE` via `hpScale`, `LAYER_RESIST`, and event reward weights.
- `verify_build.mjs` runs `simulateRun("2026-10-27", "synergy", s)` with the threshold "10/10 reach tier 3+".

- [ ] **Step 1:** Rewrite the tests to the targets above. Run them. Expected: some FAIL.
- [ ] **Step 2:** Tune numbers until they pass, recording the final values in the ledger.
- [ ] **Step 3:** Run `node --test` and `node tools/verify_build.mjs`. Expected: PASS, and the benchmark line shows 10/10.
- [ ] **Step 4: Browser check.** Play one run at `?sim&fresh` on the phone preset from briefing to result. Screenshot each state.
- [ ] **Step 5:** Commit `balance: retune for the fast loop`.

### Task 15: Comic-loot pixel style, game-wide (runs after Task 13, before Task 14)

Mathew, 2026-10-27: "A comic loot the entire game, I'd like that in a pixel art format", and "more damage numbers in different colours like Borderlands". The decisions below that aren't his words are [C].

**Files:**
- Create: `src/render/type.js`, `tests/type.test.js`
- Modify: `index.html`, `src/render/palette.js`, `src/render/numbers.js`, `src/combat.js`, `src/render/draw.js`, `src/ui/lab.js` (shared CSS), `src/ui/briefing.js`, `src/ui/result.js`, `src/ui/web.js`, `src/main.js` (banner CSS), `tests/numbers.test.js`, `tests/combat.test.js`

**Interfaces:**
- **Font.** One pixel font everywhere: **Pixelify Sans** at weights 400 and 700, loaded in `index.html` from Google Fonts (`<link rel="stylesheet">`, with preconnect). The fallback stack is `"Pixelify Sans", ui-monospace, monospace`. `type.js` exports `FONT = '"Pixelify Sans", ui-monospace, monospace'` and `font(px, weight = 700) -> string` for canvas use.
- **Comic outline.** Every game text gets a thick dark outline in `PALETTE.ink`, a new near-black ink colour.
  - **DOM:** `.dl` text uses `paint-order: stroke fill; -webkit-text-stroke: 3px var(--ink)` on titles and numbers, and 2px on small labels. Add a 2px hard offset `text-shadow` (no blur).
  - **Canvas:** `strokeText` with `lineWidth = max(3, size/5)` and `lineJoin = "miter"`, then `fillText`.
  - Remove the glow `text-shadow`s and `box-shadow` glows from the terminal CSS.
- **Loot colours** go in `PALETTE.loot`:
  - `common` #F4F1E8 (white)
  - `rare` #3EC1FF (blue)
  - `prismatic` #B05CFF (purple)
  - `mythic` #FF9F1A (orange)
  
  Card rims are 3px in the rarity colour, with a hard 3px ink offset shadow. The card name colour is the rarity colour. The card background is `PALETTE.term.panel`. The title is big `PALETTE.loot.common` with an ink outline.
- **Element colours.** `ELEMENT_COLOUR` (Task 8) is retuned to:
  - plasma #FF8A1A
  - radiation #A8FF3E
  - nanites #C06BFF
  - cryo #7FE6FF
  - gravity #4D7BFF
  - kinetic `PALETTE.loot.common` (white)
- **Damage events carry `element`.** `applyDamage` meta gains `element`.
  - **Direct dart hits:** `world.shotN` cycles through the build's non-kinetic elements, sorted, so a mixed build throws a rainbow. With no elements the hit is kinetic.
  - **Augment hook damage:** `AUGMENT_ELEMENT_MAP[augmentId]`. `hooksOf` must carry the id.
  - **Status ticks:** burn is plasma, slow and freeze are cryo, and any other tick uses its augment's element.
  - **Reactions:** keep their reaction colour.
  - **Boss hits:** a `strong` tone (Task 11) uses the matching strong element.
- **Numbers (`NumberPool`):**
  - Every direct hit is its own number; only status ticks on the same target within 0.15 s merge.
  - Each number launches on an arc: a seeded x-velocity in ±40 px/s, an upward 90 px/s, and gravity 260 px/s². The seed comes from a `mulberry` built in `main.js` from the day seed.
  - Fill is `ELEMENT_COLOUR[element]`, with the outline from above.
  - **Sizes:** normal 13, crit 20 in `PALETTE.loot.mythic`-yellow (`PALETTE.crit` #FFE03A) with a `CRIT!` tag above, reaction 26, and boss strong ×1.4 / resist ×0.8 (Task 11).
  - The pool is capped at 90 live numbers; the oldest goes first.
  - `numbers.js` must contain no hex literals; all colours come from `PALETTE`.
- **HUD, banners and briefing:** all canvas text uses `font()` plus the outline. Event banners (Task 10) and GO are drawn in `PALETTE.crit` yellow, outlined. Briefing and result/web DOM text use the font and outline CSS.

- [ ] **Step 1: Failing tests.**
  - `type.font(20) === '700 20px "Pixelify Sans", ui-monospace, monospace'`.
  - `a dart hit with a plasma+cryo build alternates element plasma/cryo by shotN`.
  - `kinetic-only build hits are kinetic`.
  - `burn ticks are plasma`.
  - `NumberPool does not merge two direct hits on one target`.
  - `NumberPool caps at 90`.
  - `numbers.js and draw.js contain no hex literals`.
  - `crit number fill is PALETTE.crit`.
  - `element number fill is ELEMENT_COLOUR[element]`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `node --test` and verify_build. Expected: PASS.
- [ ] **Step 5: Browser check** at 375×812. Screenshot the reel, a fight with coloured numbers, and the result screen.
- [ ] **Step 6:** Commit `feat(style): comic-loot pixel style and Borderlands element numbers`.

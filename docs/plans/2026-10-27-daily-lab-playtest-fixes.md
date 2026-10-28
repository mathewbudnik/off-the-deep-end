# Daily Lab Playtest Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the fast-loop build readable and physical: nearest-enemy aim, a clear floor rhythm, darker floors as you descend, punchy hits, 5 pixel hearts, explained events and an explained reel.

**Architecture:**
- **Sim changes** (aim, hearts, invulnerability, floor phases, event and pod windows, and the new `cue` pause state) live in the deterministic sim: `world.js`, `waves.js`, `challenges.js`, `pods.js`, `augments.js`, `combat.js`.
- **Presentation** (cards, countdown bar, depth darkness, flashes, goo, hearts HUD, hints, reel text) lives in `src/render/*` and `src/ui/*` and reads sim state and `world.events.*`.
- **Pauses are a sim state.** A new `world.state = "cue"` with `world.cue` freezes the fight clock for the floor card, event card and floor-clear breather. The browser and the harness both step through it with `update`.

**Tech Stack:** Plain JS ES modules, Canvas 2D plus DOM overlays, `node --test`, Node v24.14.0 (`export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"`).

**Spec:** `docs/2026-10-27-daily-lab-playtest-fixes-design.md` (read §10, the builder-check rulings, as binding). Base design: `docs/2026-10-27-daily-lab-fast-loop-design.md`.

## Global Constraints

**Determinism:**
- Sim files never use `Math.random` or `Date`. Randomness comes from `rngFor(seedKey, label)` or `mulberry`/`hash`.
- Render randomness is seeded.

**Gates, every task:**
- `node --test` all green, run from `daily-lab/`.
- `node tools/verify_build.mjs` passes (10/10 seeds reach tier 3+). Task 11 owns balance, so earlier tasks only need it not to crash. A tier-3+ failure before Task 11 is reported as a concern, not fixed by retuning.

**Git and repo hygiene:**
- Stage explicit paths only. Never `git add -A`, `git add .` or `commit -a`, because other agents have uncommitted work in `assets/`.
- Never touch `assets/`.
- Commit message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

**Design rules:**
- Mid-fight pauses stay at 0.5 s or less (event card, hit freezes). Only the floor card (2.0 s) and the floor-clear breather (1.5 s) are longer.
- Goal texts are 5 words or fewer, in caps. Card effect lines are one line.
- No screen shake on player hits.
- Mutants stay cool-coloured (never warm). Darkness never covers enemies, darts, pods, numbers or the HUD.
- Hearts are integers in the sim. Start with 5, cap at 10 (`MAX_HEARTS`).
- Floors stay 25 s of fight time. `OPEN_SECONDS = 5`, `SURGE_SECONDS = 6` (unchanged), and the build window is 5–19 s.

## Review Focus

1. **A pod or bonus pick never opens during a cue**, and a cue never starts while a pick is open. `world.state` changes only from "fight". Test in Task 3.
2. **Taking a hit on the frame an event card starts still kills you** at 0 hearts. "dead" always wins over "cue". Test in Task 3.
3. **Two hits on one frame** (touch plus enemy shot) cost exactly one heart, because the first starts invulnerability. Test in Task 2.
4. **Health stacking:** many health augments never push hearts past 10, and heals never exceed max. Test in Task 2.
5. **Hint storage that throws** (private mode) never breaks the game. The hint just shows again. Test in Task 6.

---

### Task 1: Nearest-enemy aim

**Files:**
- Modify: `src/world.js` (remove `AIM_CONE_COS`, `coneTarget`, the Paradigm 2 comment block near lines 30 and 381–396; rewrite `autoFire`)
- Modify: `CLAUDE.md` in `daily-lab/` and `../CLAUDE.md` (session root, not in git). Replace non-negotiable #3 with: `**Nearest-Enemy Auto-Aim**: Darts auto-fire straight at the nearest living enemy (no homing, no swim-direction cone); the skill is movement and kiting. (Mathew, 2026-10-27 playtest)`. In the same file, replace the "Task 1: Directional Shooting" line with `Task 1: Nearest-enemy auto-aim (done, playtest fixes plan)`.
- Modify: `docs/CLAUDE-GAMEPLAY-REWORK-HANDOFF.md`. Mark its directional-shooting task "superseded by docs/2026-10-27-daily-lab-playtest-fixes-design.md §3".
- Test: `tests/world.test.js`

**Interfaces:**
- Produces: `autoFire` targets `nearestEnemy(world, world.player)` (the existing helper at line 61, centre-to-centre distance, any living enemy including the boss). `world.facing` is the unit vector to that target. If nothing is alive, it holds fire and `world.facing` keeps its last value.

- [ ] **Step 1: Write the failing tests** in `tests/world.test.js`:
  - `aim: fires at the nearest enemy behind the swim direction`: the player moves up (`my: -1`) and a single swarmer sits directly below. After enough frames for one shot, the first shot has `vy > 0` and `|vx| < 1e-6`.
  - `aim: darts fly straight (no homing)`: fire one shot at an enemy, then move the enemy 60 units sideways. The shot's `vx, vy` are unchanged on later frames.
  - `aim: picks the nearer of two enemies regardless of heading`.
- [ ] **Step 2: Run** `node --test tests/world.test.js`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** In `autoFire`, use `target = nearestEnemy(world, p)`. Shots get `vx, vy` toward the target's position at fire time and no `target` steering. `stepShots` must not re-aim a shot that has `vx/vy`; keep `initializeShot` for legacy callers. Keep `backpedaling` (move direction against facing). Update the header comments that mention moveFacing, the cone or Paradigm 2. Delete tests that assert the cone behaviour.
- [ ] **Step 4: Run** `node --test`. Expected: all PASS.
- [ ] **Step 5: Commit**: `git add src/world.js tests/world.test.js CLAUDE.md docs/CLAUDE-GAMEPLAY-REWORK-HANDOFF.md && git commit -m "feat(aim): darts auto-fire straight at the nearest enemy"` (the root `../CLAUDE.md` is outside the repo, so it is edited but not staged).

### Task 2: Hearts in the sim

**Files:**
- Modify: `src/augments.js` (baseStats `maxHp: 5`; health mods and lines; heal-on-kill data; cond semantics; `MAX_HEARTS`)
- Modify: `src/progression.js` (`levelStats` gives `maxHp: 0`)
- Modify: `src/world.js` (`hurtPlayer`, `contactDamage`, enemy-shot hit, new `healPlayer`, `resumeEndless`, `refreshStats` ctx, invulnerability)
- Modify: `src/combat.js` (the `lifeNova` and onKill `heal` cases)
- Modify: `src/challenges.js` (`applyHeal` heals 1 heart; drop `HEAL_FRAC`; header comment)
- Modify: `src/game.js` (`REWARD_HEAL = 2`, as hearts)
- Test: `tests/hearts.test.js` (new). Update `tests/augments.test.js`, `tests/combat.test.js`, `tests/world.test.js`, `tests/challenges.test.js`, `tests/game.test.js` and `tests/progression.test.js` where they assert the old hp numbers.

**Interfaces:**
- Produces, in `augments.js`:
  - `export const MAX_HEARTS = 10`.
  - `buildStats(owned, level, ctx)` returns `maxHp` as an integer heart count: `min(MAX_HEARTS, 5 + Σ round(mod.maxHp × levelFactor))`. `ctx` gains `hearts` (current hp) next to `hpFrac`.
- Produces, in `world.js`:
  - `export function healPlayer(world, hearts: number): number`. Returns the hearts actually restored, clamps to `player.maxHp`, and pushes `world.events.heal.push({ n })` when `n > 0`.
  - `export const HURT_IFRAMES = 1.0` and `export const BOSS_TOUCH_HEARTS = 2`.
  - `hurtPlayer(world, hearts, from)`, where `from` is `{x, y}` or null:
    - ignored while `world.iframes > 0`;
    - otherwise `hp -= hearts` and `world.iframes = HURT_IFRAMES`;
    - pushes the player 14 units away from `from`;
    - pushes `world.events.hurt.push({ x, y, hearts, left: hp })`.
  - `world.events.heal` and `world.events.hurt` arrays exist from `createWorld` and are trimmed with the other small event lists.
  - `resumeEndless(world, hearts)` now takes hearts.

- [ ] **Step 1: Write the failing tests** in `tests/hearts.test.js`:
  - `hearts: a new world starts with 5 hearts` (`player.hp === 5 && player.maxHp === 5` after `startTier`).
  - `hearts: any touch costs exactly 1 heart, the boss touch costs 2`.
  - `hearts: a lunge and an enemy shot each cost 1 heart regardless of dmgMult`.
  - `hearts: two hits on the same frame cost 1 heart` (touch plus shot; Review Focus 3).
  - `hearts: invulnerability lasts HURT_IFRAMES`: a second touch at +0.9 s costs nothing, a touch at +1.05 s costs 1.
  - `hearts: health augments add whole hearts and cap at 10`: Beefcake +1, Spare Guts +1, Ironclad +2, Immortal Meat Pact +3, and owning all of them at L3 gives exactly 10 (Review Focus 4).
  - `hearts: level-ups add no hearts`.
  - `hearts: healPlayer never exceeds max and returns what it restored`.
  - `hearts: heal-on-kill restores 1 heart every N kills`: Loot Goblin `every: 12`, Gut Snack `every: 20`, Fountain Fangs `every: 8`. At augment level L the threshold is `max(1, round(every / levelFactor(L)))`. Count per augment id in `world.healKills` (a Map).
  - `hearts: an event heal restores 1 heart; the endless reward restores 2`.
  - `hearts: Desperado Dose is active at 2 hearts or fewer, Last Gasp Glory at 1, Glass Cannon Heart only when all hearts are full`.
- [ ] **Step 2: Run** `node --test tests/hearts.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Augment data:**
    - Beefcake Gland `{maxHp: 1}`, line `"+1 heart"`.
    - Spare Guts `{maxHp: 1, damagePct: 0.05}`, line `"+1 heart, +5% damage"`.
    - Ironclad Liver `{maxHp: 2}`, line `"+2 hearts"`.
    - Immortal Meat Pact `{maxHp: 3, damagePct: 0.3}`, line `"+3 hearts, +30% damage"`.
    - Kill heals become `{effect: "heal", every: N}` with lines `"Every 12 kills: +1 heart"`, `"Every 20 kills: +1 heart"` and `"Every 8 kills: +1 heart"`.
  - **Conditions:** `cond` gains `when: "heartsAtMost"`, with value 2 for Desperado Dose (line `"+30% damage at 2 hearts or less"`) and 1 for Last Gasp Glory (line `"+60% damage, +15% crit on your last heart"`). `hpFull` means `hearts >= maxHp`.
  - **lifeNova** heals 1 heart through `healPlayer`.
  - **Player damage:** touch damage is no longer `e.dmg * dt`. Lunge and enemy shots pass 1, and contact with `e.type === "boss"` passes `BOSS_TOUCH_HEARTS`. Pass the attacker as `from`.
  - **Dash:** dash invulnerability stays at 0.3 s. Starting a dash must not shorten a longer hurt window, so set `iframes = max(iframes, IFRAMES)`.
  - **Leave alone:** the `elements.js` Nanites leech has no player source wired anywhere. `startTier` still refills hearts to max (unchanged behaviour).
- [ ] **Step 4: Run** `node --test`. Expected: all PASS, with old hp-number tests updated to hearts.
- [ ] **Step 5: Commit**: `git add src/augments.js src/progression.js src/world.js src/combat.js src/challenges.js src/game.js tests/*.test.js && git commit -m "feat(hearts): 5-heart health, 1 heart per hit, 1 s invulnerability"`.

### Task 3: Floor rhythm in the sim — cue state, phases, event and pod windows

**Files:**
- Modify: `src/world.js` (cue state, `startTier`, tier end, `scheduleEvents`, `openPod`, `openEventPick`, `rollEndlessTier`)
- Modify: `src/waves.js` (`OPEN_SECONDS`, `BUILD_END`, `phaseAt`, `tierPlan.spawnRate`)
- Modify: `src/challenges.js` (`EVENT_START_MIN = OPEN_SECONDS`, `EVENT_END_LIMIT = BUILD_END`, `EVENTS_PER_TIER = [0, 1, 1, 1, 1]`, every `EVENT_MAX` value at most 12: holdZone 12, untouched 12, closeCall 12, others unchanged; header comment)
- Modify: `src/pods.js` (regular pod `at` times fall in `[OPEN_SECONDS, BUILD_END]`)
- Modify: `src/game.js` header comment (a cue keeps game.state "fight"/"endless")
- Test: `tests/rhythm.test.js` (new); update `tests/waves.test.js`, `tests/challenges.test.js`, `tests/pods.test.js`.

**Interfaces:**
- Produces, in `waves.js`:
  - `export const OPEN_SECONDS = 5` and `export const BUILD_END = TIER_SECONDS - SURGE_SECONDS` (19).
  - `export function phaseAt(tier, t): "open" | "build" | "surge"`. Boss tiers and endless tiers always return "build".
- Produces, in `world.js`:
  - `export const FLOOR_CARD_SECONDS = 2.0, EVENT_CARD_SECONDS = 0.5, CLEAR_SECONDS = 1.5`.
  - `world.cue = null | { kind: "floor" | "event" | "clear", left: number, total: number }`.
  - `world.state === "cue"` while one runs. `world.events.cleared` holds `[{x, y, type}]`, the enemies removed at floor end, for the breather's goo chain.

- [ ] **Step 1: Write the failing tests** in `tests/rhythm.test.js`:
  - **Floor card:** `startTier` on any regular or boss floor sets `state "cue"` with `cue.kind "floor"` and `left === FLOOR_CARD_SECONDS`. Stepping 1.9 s keeps `tierT === 0`, `world.t` unchanged and no new spawns. At 2.0 s, state is "fight".
  - **Clear cue:** at `tierT >= TIER_SECONDS` on floors 1–5, state becomes "cue" with kind "clear". `world.enemies` is empty, `world.events.cleared.length` equals the enemies that were alive, and the kill count is unchanged. After `CLEAR_SECONDS`, state is "tierClear".
  - **Event cue:** when an event starts, state is "cue" with kind "event" for `EVENT_CARD_SECONDS`, and the event's own clock does not advance during it.
  - **Phases:** `phaseAt(2, 4.9) === "open"`, `phaseAt(2, 5) === "build"`, `phaseAt(2, 19) === "surge"` and `phaseAt(6, 24) === "build"`.
  - **Spawn ramp:** the spawn rate on a regular floor is `base × 0.6` in "open", rises linearly from `base × 0.8` at 5 s to `base × 1.3` at 19 s, and is `base × 2.6` in "surge". The boss floor keeps today's formula.
  - **Event schedule:** for 50 seed keys, every event has `at >= 5` and `at + EVENT_MAX[type] <= 19`. Floor 1 has none, and floors 2–5 have at most one each.
  - **Pod schedule:** for 50 seed keys, every regular pod has `5 <= at <= 19`.
  - **Review Focus 1:** with a landed pod under the player on the frame an event cue starts, no pick opens until the cue ends. A pick that is open never gets replaced by a cue.
  - **Review Focus 2:** if the player drops to 0 hearts on the frame an event starts, `state === "dead"`.
  - **Endless:** `rollEndlessTier` starts no cue (state stays "fight").
- [ ] **Step 2: Run** `node --test tests/rhythm.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **`update`:** when `state === "cue"`, subtract dt from `cue.left`. On reaching zero: kind floor or event → "fight"; kind clear → "tierClear". Clear the cue and return.
  - **Starting cues:** `startTier` sets the floor cue last, after spawning the opening pack. `scheduleEvents` sets the event cue right after `startChallenge`.
  - **Order inside `advance`:** dead check first, then tier end, and pick openers only when `state === "fight"`.
  - **Tier end on floors 1–5:** call `endTierChallenge`, increment `tiersSurvived`, push the enemies into `events.cleared`, empty `world.enemies` and shots, then start the clear cue. The breather pops give no kills, xp or heals.
  - **Spawning:** `spawnRate` uses `phaseAt`. Keep `lungerRate`'s current shape.
- [ ] **Step 4: Run** `node --test`. Expected: all PASS (existing tests that step from `startTier` advance past the card first; add a `skipCue(world)` test helper in the tests that need it).
- [ ] **Step 5: Commit**: `git add src/world.js src/waves.js src/challenges.js src/pods.js src/game.js tests/*.test.js && git commit -m "feat(rhythm): floor card, open/build/surge phases, one mid-floor event, clear breather"`.

### Task 4: Floor rhythm on screen

**Files:**
- Modify: `src/render/draw.js` (floor card overlay, countdown bar, surge stamp and edge pulse, "FLOOR CLEAR" stamp, endless "TIER N" stamp; remove `drawGo` and `GO_SECONDS`)
- Modify: `src/render/fx.js` (the breather goo chain from `world.events.cleared`, drained in `fxEvents`)
- Modify: `src/main.js` (fx particles run at 0.35× dt while `cue.kind === "clear"`)
- Test: `tests/draw.test.js`, `tests/fx.test.js`

**Interfaces:**
- Consumes: `world.cue`, `phaseAt`, `world.events.cleared`, and the briefing portrait source (`getSheet("mutants/boss_amalgam_idle")`, as in `src/ui/briefing.js:33`).
- Produces, in `draw.js`:
  - `export function countdownFrac(world): number | null`: 1 → 0 over the floor; null on the boss floor; endless uses tier time.
  - `export function cueText(world): { big: string, small: string } | null`. Floor card: `{big: "FLOOR N", small: "3" | "2" | "1"}`, counting down in thirds of `cue.total`. Boss floor: big is `"BOSS"`. Clear cue: `{big: "FLOOR CLEAR", small: ""}`. Otherwise null.

- [ ] **Step 1: Write the failing tests**:
  - `cueText` returns "FLOOR 3" with "3" at the card's start and "1" in its last third.
  - On floor 6 it returns "BOSS".
  - It returns "FLOOR CLEAR" during a clear cue, and null in "fight".
  - `countdownFrac` is 1 at `tierT 0`, 0.6 at 10 s, and null on the boss floor.
  - `fxEvents` turns 5 `cleared` entries into 5 goo bursts staggered at least 0.05 s apart, then empties the list.
- [ ] **Step 2: Run** `node --test tests/draw.test.js tests/fx.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Floor card:** dims the screen to about 60% black, with the big text in the comic style (`outlined`, `PALETTE.crit`) and the small strain portrait under the count.
  - **Countdown bar:** full HUD width at y ≈ 4, 5 px tall, `PALETTE.hero.main`, turning red in the surge.
  - **Surge:** a "HOLD ON!" stamp for 1.2 s when the surge starts, plus a red edge vignette pulsing at about 1 Hz, alpha ≤ 0.25, for the whole surge.
  - **Endless:** a "TIER N" stamp for 1 s on `rollEndlessTier`.
  - The hp bar is left for Task 9.
- [ ] **Step 4: Run** `node --test`. Expected: all PASS.
- [ ] **Step 5: Commit**: `git add src/render/draw.js src/render/fx.js src/main.js tests/draw.test.js tests/fx.test.js && git commit -m "feat(rhythm): floor card, countdown bar, surge pulse, floor-clear breather"`.

### Task 5: Readable events

**Files:**
- Modify: `src/challenges.js` (`CHALLENGE_DEFS[type].goal`, see below)
- Modify: `src/render/draw.js` (`challengeHudText` adds `progressText`; event card during `cue.kind "event"`; tracker under the countdown bar; DONE and MISSED stamps replace the old won/failed flashes)
- Test: `tests/challenges.test.js`, `tests/draw.test.js`

**Interfaces:**
- Produces:
  - `CHALLENGE_DEFS[type].goal`, exactly:
    - holdZone `"STAND IN THE ZONE"`;
    - noDash `"DON'T DASH"`;
    - untouched `"DON'T GET HIT"`;
    - hunt `"KILL THE MARKED ONE"`;
    - frenzy `"KILL 10 FAST"`;
    - collector `"GRAB ALL CANISTERS"`;
    - closeCall `"KILL 5 UP CLOSE"`;
    - keepAway `"GUARD THE DRONE"`;
    - elite `"KILL THE ELITE"`;
    - vent `"SURVIVE THE VENT"`.
  - `challengeHudText(world)` also returns `progressText`:
    - holdZone `` `Zone ${floor(progress)}/${hold}s` ``;
    - untouched `` `Clean ${floor(progress)}/${hold}s` ``;
    - frenzy `` `${best}/10 kills` ``;
    - closeCall `` `${progress}/5 close` ``;
    - hunt `"Hunt: 1 left"`;
    - elite `` `Elite ${round(ring*100)}%` ``;
    - collector `` `${progress}/${n} grabbed` ``;
    - keepAway, noDash and vent `` `${ceil(timeLeft)}s left` ``.

- [ ] **Step 1: Write the failing tests:**
  - every `goal` has 5 words or fewer and is in caps;
  - `progressText` matches the formats above for holdZone, frenzy and collector fixtures;
  - during an event cue, `challengeHudText` still returns the goal for the card.
- [ ] **Step 2: Run** the two test files. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Event card:** a dim of about 40%, the goal in big comic text, and the reward icon with "REWARD" under it.
  - **Tracker:** the existing ring, plus `goal` (small) and `progressText` under the countdown bar, left-aligned at y ≈ 14. Arrows stay as they are.
  - **End stamps:** a green "DONE" plus the reward icon, or a grey "MISSED", for 1.0 s at about 30% height.
- [ ] **Step 4: Run** `node --test`. Expected: PASS.
- [ ] **Step 5: Commit**: `git add src/challenges.js src/render/draw.js tests/challenges.test.js tests/draw.test.js && git commit -m "feat(events): event card, goal tracker, DONE/MISSED stamps"`.

### Task 6: First-time hints

**Files:**
- Modify: `src/storage.js` (`hintSeen(kind)`, `markHint(kind)`; keys `"hint:" + kind`, read without the `started` check, every call wrapped in try/catch)
- Create: `src/ui/hints.js` (`HINTS`, `createHintQueue(root, storage)`)
- Modify: `src/world.js` (push `world.events.hint`: `"pod"` when a pod lands, `"event:" + type` when an event starts, `"boss"` when the boss spawns; trimmed like the other small lists)
- Modify: `src/main.js` (drain `world.events.hint` into the queue each frame)
- Test: `tests/hints.test.js` (new)

**Interfaces:**
- Produces:
  - `HINTS`: kind → one line of at most 60 characters, for `"pod"`, `"boss"` and every `"event:<type>"` in `CHALLENGE_TYPES`.
  - `createHintQueue(root, storage) -> { push(kind), destroy() }`. It shows unseen kinds one at a time as a bottom toast for 2.5 s, without pausing, and marks each one seen when shown.

- [ ] **Step 1: Write the failing tests:**
  - every hint kind has text of 60 characters or fewer;
  - a kind is shown once and never again with the same storage;
  - with a backend whose `getItem`/`setItem` throw, `hintSeen` returns false, `markHint` doesn't throw, and the in-memory copy stops a repeat in the same session (Review Focus 5);
  - the world pushes `"pod"` on a pod landing and `"event:hunt"` when a hunt starts.
- [ ] **Step 2: Run** `node --test tests/hints.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** Write the hint copy in the game's dry lab voice, plain enough to be instructions, for example pod: `"Swim into a supply pod for a free pick"` and boss: `"Each boss layer is weak to one element"`.
- [ ] **Step 4: Run** `node --test`. Expected: PASS.
- [ ] **Step 5: Commit**: `git add src/storage.js src/ui/hints.js src/world.js src/main.js tests/hints.test.js && git commit -m "feat(hints): one-time tips for pods, events and the boss"`.

### Task 7: Depth — each floor darker

**Files:**
- Create: `src/render/depth.js`
- Modify: `src/render/draw.js` (call `drawDepth` after floor, props and stains, before enemies, darts, pods, numbers and HUD; at `dark >= 0.45`, give enemies a 1 px outline in their own colour)
- Test: `tests/depth.test.js` (new)

**Interfaces:**
- Produces:
  - `export function depthFor(tier: number, endless: boolean): { tint: string, dark: number, light: number | null, flicker: number }`. Exact table:

    | tier | dark | flicker | light |
    |---|---|---|---|
    | 1 | 0 | 0 | null |
    | 2 | 0.15 | 0.1 | null |
    | 3 | 0.3 | 0.2 | null |
    | 4 | 0.45 | 0.3 | null |
    | 5 | 0.6 | 0.2 | 140 |
    | 6 | 0.82 | 0 | 110 |

    Endless, or any tier above 6, uses the tier-6 row. `tint` deepens from `"#123a44"` to `"#03080c"`.
  - `export function drawDepth(ctx, world, cam, view, t)`. A tint-coloured overlay at alpha `dark`, with a radial clear hole of radius `light` (world units) around the hero when light is set. Flicker modulates alpha by up to `flicker × 0.15`, using seeded render noise keyed on `world.day.seedKey`.

- [ ] **Step 1: Write the failing tests:**
  - `depthFor` returns the table rows exactly;
  - `dark` never decreases from tier 1 to 6;
  - endless returns row 6;
  - `drawDepth` with a recording ctx stub makes no fill on tier 1 and one overlay fill on tier 3.
- [ ] **Step 2: Run** `node --test tests/depth.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** per the interfaces. The tier changes inside `startTier`, which runs under the floor card, so the switch is hidden behind the card.
- [ ] **Step 4: Run** `node --test`. Expected: PASS.
- [ ] **Step 5: Commit**: `git add src/render/depth.js src/render/draw.js tests/depth.test.js && git commit -m "feat(depth): floors darken as you descend, entities stay readable"`.

### Task 8: Enemy hit feel

**Files:**
- Modify: `src/world.js` (`KNOCKBACK` 4 → 10)
- Modify: `src/combat.js` (`applyDamage` stamps `enemy.hitT = world.t` on every hit)
- Modify: `src/render/draw.js` (white flash while `world.t - e.hitT < 0.05`, using a cached white silhouette per sprite frame; squash and stretch for 0.1 s after a hit, x scale `1 + 0.15k`, y scale `1 − 0.15k`, `k = 1 − age/0.1`)
- Modify: `src/render/fx.js` (kill goo burst in the enemy's colour, plus a floor stain that fades over 4 s, capped at 40)
- Modify: `src/render/feel.js` (crit hit-stop of 0.04 s inside the existing freeze budget, and a small shake of amplitude 1.5 at most once per 0.5 s on crits; elite and layer-break freezes and shakes as now)
- Modify: `src/audio.js` (`playHit()`, `playKill()`, `playCrit()` as short WebAudio blips in the `playReelTick` style, each throttled to at most one per 50 ms)
- Modify: `src/main.js` (trigger the sounds from `world.events.damage` and `world.events.kills` before draining them)
- Test: `tests/fx.test.js`, `tests/main-feel.test.js`, `tests/audio.test.js`, `tests/combat.test.js`

**Interfaces:**
- Consumes: the `crit` flag on damage events (as the numbers use it) and `world.events.kills` `{x, y, type, elite}`.
- Produces: `e.hitT`; `export function soundThrottle(last: number, now: number, gap = 0.05): boolean` in `audio.js`.

- [ ] **Step 1: Write the failing tests:**
  - `applyDamage` sets `hitT` to `world.t`;
  - a direct hit pushes a swarmer 10 units;
  - 3 kills make 3 bursts and 3 stains, and 50 kills leave exactly 40 stains;
  - stains fade to gone after 4 s of `fxUpdate`;
  - `freezeForFrame` adds about a 0.04 s freeze for a crit when no freeze happened in the last gap, and none inside the gap;
  - `soundThrottle` is false within 50 ms and true after it.
- [ ] **Step 2: Run** the listed tests. Expected: FAIL.
- [ ] **Step 3: Implement** per the files list.
- [ ] **Step 4: Run** `node --test`. Expected: PASS.
- [ ] **Step 5: Commit**: `git add src/world.js src/combat.js src/render/draw.js src/render/fx.js src/render/feel.js src/audio.js src/main.js tests/*.test.js && git commit -m "feat(feel): hit flash, knockback, squash, goo bursts and stains, crit hit-stop, hit sounds"`.

### Task 9: Player hurt feel and the hearts HUD

**Files:**
- Modify: `src/render/draw.js`:
  - pixel hearts replace the hp bar at the same HUD position, one heart per `maxHp` and at most 10 in one row; the cells come from the prototype's `HEART = [[1,0,2],[4,0,2],[0,1,7],[0,2,7],[1,3,5],[2,4,3],[3,5,1]]` with full `#ff4d6d`, empty `#3a2228`, shine `#ffb3c1` and an ink outline;
  - the diver flashes red while `player.hurtT < 0.15`;
  - the diver blinks (hidden every other 0.1 s) while `world.iframes > 0` after a hurt;
  - on the last heart, the heart beats at about 1.2 Hz and the screen edges pulse red at alpha ≤ 0.3, sharing the vignette with the surge pulse (max of the two).
- Modify: `src/render/fx.js` (a cracked heart flies off from the lost heart's HUD slot on each `world.events.hurt`, drained there)
- Modify: `src/render/feel.js` (a hurt freeze of 0.07 s, ignoring the hit budget like a layer break; no shake; update the header comment that says player damage has no freeze)
- Modify: `src/audio.js` (`playHurt()`, a low thump)
- Modify: `src/main.js` (drain `world.events.hurt` and `world.events.heal`: sound, fx and freeze)
- Test: `tests/draw.test.js`, `tests/fx.test.js`, `tests/main-feel.test.js`

**Interfaces:**
- Consumes: `world.events.hurt` `{x, y, hearts, left}`, `world.events.heal` `{n}`, `HURT_IFRAMES` and `player.hurtT`.
- Produces: `export function heartSlots(hp: number, maxHp: number): ("full" | "empty")[]` in `draw.js`.

- [ ] **Step 1: Write the failing tests:**
  - `heartSlots(3, 5)` deep-equals `["full","full","full","empty","empty"]`;
  - `heartSlots(12, 12)` returns 10 slots;
  - a hurt event produces a 0.07 s freeze even within the hit-budget gap;
  - a hurt event spawns one flying heart fx;
  - `fxEvents` empties `world.events.hurt`.
- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Implement** per the files list.
- [ ] **Step 4: Run** `node --test`. Expected: PASS.
- [ ] **Step 5: Commit**: `git add src/render/draw.js src/render/fx.js src/render/feel.js src/audio.js src/main.js tests/*.test.js && git commit -m "feat(hearts): pixel hearts HUD, hurt flash, blink, last-heart pulse"`.

### Task 10: The reel explains itself

**Files:**
- Modify: `src/ui/augment-copy.js` (`cardLine`)
- Modify: `src/reactions.js` (`comboFor`)
- Modify: `src/offers.js` (`isBossCounter`)
- Modify: `src/ui/lab.js` (`showReel` card content and build strip; portrait layout stacks 3 wide cards below 520 px width; keep the reel spin, sounds and 1-tap pick; the long-press tip keeps only headline and flavor)
- Modify: `src/main.js` (pass `dayKey: game.day.key` to every `showReel`; `showLab` passes it through for the draft)
- Test: `tests/augment-copy.test.js`, `tests/reactions.test.js`, `tests/offers.test.js`, `tests/lab-reveal.test.js`

**Interfaces:**
- Produces:
  - `export function cardLine(id: string, level: number): string`.
    - Level 0 gives the Lv1 effect. Level L ≥ 1 gives `` `Lv${L}→Lv${L+1}: ${from} → ${to}` ``.
    - For augments with `mods`, values are scaled by `levelFactor`, formatted as:
      - damagePct `"+X% damage"`;
      - fireRatePct `"+X% fire rate"`;
      - crit `"+X% crit"`;
      - critMult `"+X% crit damage"`;
      - maxHp `"+N heart(s)"`;
      - speedPct `"+X% speed"`;
      - dashCdPct `"-X% dash cooldown"`;
      - joined with `", "`, X rounded to whole numbers.
    - Any other augment returns `getAugment(id).line` (with `"(Lv L→L+1)"` appended when upgrading).
  - `export function comboFor(id: string, owned: Map): { partner: string, reaction: string } | null`. It returns the first reaction (in `REACTIONS` order) whose `needs` include `id`, whose other needs are all owned, and that is not already active. `partner` and `reaction` are display names.
  - `export function isBossCounter(dayKey: string, id: string): boolean`, true if `counterIds(dayKey, layer)` has the id for layer 0, 1 or 2.
  - `showReel(root, { offers, owned, title, labels, autoPick, dayKey }, onPick)`. Each card shows:
    - icon and name;
    - an element tag (coloured pip plus capitalised element name, omitted for kinetic);
    - `cardLine` text;
    - a combo row `` `⚡ Combos with ${partner} → ${reaction}` `` with a `combo` class that glows;
    - a boss-counter mark (the small strain portrait, `title="Counters today's boss"`).

    A build strip under the cards shows every owned augment's icon and `Lv`.

- [ ] **Step 1: Write the failing tests:**
  - `cardLine("rage-juice", 0)` gives its damage line, and `cardLine("rage-juice", 1)` contains "Lv1→Lv2" and both values;
  - `cardLine("beefcake-gland", 0) === "+1 heart"`;
  - `comboFor` returns null when the partner is not owned and when the reaction is already active, and the partner and reaction names when it applies;
  - `isBossCounter` matches `counterIds` for a fixed day key;
  - a jsdom-free DOM stub test of `showReel` finds one `.line` per card, a `.combo` only on the comboing card, and a build strip entry per owned augment;
  - with zero offers, the Continue button still shows and works.
- [ ] **Step 2: Run** the listed tests. Expected: FAIL.
- [ ] **Step 3: Implement** per the interfaces. Match the existing comic-loot pixel style (Pixelify Sans, `PALETTE.ink` outlines, loot-coloured rims).
- [ ] **Step 4: Run** `node --test`. Expected: PASS.
- [ ] **Step 5: Commit**: `git add src/ui/augment-copy.js src/reactions.js src/offers.js src/ui/lab.js src/main.js tests/*.test.js && git commit -m "feat(reel): card effect lines, element tags, combo glow, boss-counter mark, build strip"`.

### Task 11: Balance retune

**Files:**
- Modify: `src/waves.js` (spawn base, hpMult, caps), `src/augments.js` (heal-on-kill `every` values), `src/world.js` (`HURT_IFRAMES` within 0.5–1.5) and `src/bosses.js` (`BOSS_HP_MULT`) as needed
- Modify: `tools/verify_build.mjs` only if a report line needs hearts wording
- Test: `tests/balance.test.js`

**Interfaces:**
- Consumes: `simulateRun` in `src/harness.js` with the strategies synergy, firstCard and random.

- [ ] **Step 1: Measure.** Run the harness over 60 seed keys per strategy and record the clear rate, the median fight-time clear and the deaths per floor. The harness steps through cues, and fight time is `world.runTime`.
- [ ] **Step 2: Tune to these targets:**
  - synergy clears 15–30%, with a median clear fight time of 180–210 s;
  - random clears at least 2%;
  - floor 1 deaths under 10% for random;
  - `verify_build` 10/10 seeds reach tier 3+;
  - `HURT_IFRAMES` stays within 0.5–1.5.
- [ ] **Step 3: Update `tests/balance.test.js`** bounds to the measured values, with the targets above as the asserted ranges.
- [ ] **Step 4: Run** `node --test && node tools/verify_build.mjs`. Expected: PASS and 10/10.
- [ ] **Step 5: Commit**: `git add src/waves.js src/augments.js src/world.js src/bosses.js tests/balance.test.js && git commit -m "balance: retune for hearts and the floor rhythm"`. Do not touch `docs/agent-handoff.md`. It holds other agents' uncommitted edits, so the controller handles it.

# Daily Lab v2 Stage 1 (Pace and Pressure) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn v1 into v2 stage 1:
- 30 s tiers and a 15 s timed shop.
- About 20 enemies, and grunts that die in 2-3 shots.
- The Lunger.
- 8 seeded mid-fight challenges.
- Drop pods.
- Rising prices and scaling gold.
- Optional endless mode in place of overtime.

**Architecture:**
- **Existing modules:** the v1 pure modules (`waves`, `economy`, `world`, `game`, `daily`, `combat`) are retuned and extended in place.
- **New modules:** `src/challenges.js` and `src/pods.js` are new pure, seeded modules. `src/world.js` calls them every frame.
- **Browser layer:** draws the new things and adds three small screens: the pod bar, the endless choice and the reward pick.
- **Harness:** the autopilot learns to chase zones, canisters and pods, so the balance tests can measure the new targets.

**Tech Stack:**
- Plain JavaScript ES modules and canvas.
- Tests use the Node 24 built-in runner, `node --test`, run from `daily-lab/`. Pass no folder argument. A single file runs with `node --test tests/<file>.test.js`.
- No dependencies.

**Spec:** `docs/2026-10-25-daily-lab-v2-design.md` (approved 2026-10-25). It builds on `docs/2026-10-24-daily-lab-design.md`. Read sections 3-8 and 13-14 of the v2 doc before starting.

## Global Constraints

- **One seeded run per day**, the same for everyone, with one attempt per day.
  - Every new random choice uses its own stream: `rngFor(day.seedKey, "<stream>")`.
  - Never `Math.random` or `Date` in `src/` simulation code.
  - Challenges and pods appear at seeded fixed times within a tier. They are never triggered by player actions.
- **Pace:**
  - `TIER_SECONDS = 30`, `FINAL_TIER = 8`.
  - The shop is 15 s, and "Next tier" leaves early.
  - The lab stays 40 s and 10 credits, with 12 augments.
- **Enemies:**
  - About 20 on screen at the busiest moment of regular mode.
  - A tier-1 grunt (swarmer, runner) dies in 2 or 3 base shots (base damage 10).
- **Colours:**
  - The player and player effects are warm.
  - Enemies and enemy attacks are cool, with hue between green and cyan, as the existing `waves.test.js` test enforces.
  - Challenge and pod markers are warm gold or cream, because they belong to the player.
- **Synergies stay hidden.** No text mentions combos or reactions.
- **Failing a challenge costs nothing.** Rewards in stage 1 are gold only.
- **Endless:**
  - No reset and no shop.
  - A boss every 5 tiers after tier 8.
  - End or Continue after every boss.
  - On Continue after an endless boss: a free pick of 1 of 3 augments and a partial heal.
  - No hard time cap.
- **Targets that tuning must hold (Task 11):**
  - A good run ends with about 7-9 augments.
  - Gold is roughly half from kills and half from challenges.
  - A random build almost never clears; a good build sometimes does.
- **Phone layout:** works at 375 px portrait, with no horizontal page scroll.
- **Subagents** run on haiku or sonnet only. They never dispatch their own subagents.

## Review Focus

1. **A challenge that can't be finished.** Every scheduled challenge, on every day, must start early enough that its window fits before the tier ends (`at + minWindow <= TIER_SECONDS`). Test in Task 5, over 365 days.
2. **A pod landing on the player.** Wherever the player stands, a landed pod is at least `POD.clearance` from them and outside any active challenge zone. Test in Task 7, with the player placed on every candidate point.
3. **A tier ending mid-challenge.** At tier end, an unfinished challenge fails and pays nothing. Its marked enemy, VIP drone or canisters do not leak into the next tier, and `noDash` pays only if no dash happened. Tests in Tasks 5 and 6.
4. **An endless reward when everything offered is already level 3.** No offer may be a level-3 augment. If fewer than 3 valid augments exist, offer what is left. Taking nothing still heals and resumes. Test in Task 8.
5. **A v1 save on a v2 page.** An old attempt record without `v`, with `result.overtime`, must still lock the day, and `shareText` must not crash on it. Test in Task 10.

---

## File Structure

```
src/waves.js        MODIFY  30 s tiers, new roster (swarmer, runner, lunger, marked, boss), caps, burst, endless pressure
src/world.js        MODIFY  cap, burst, spawn stream, lunger AI, challenge and pod hooks, endless tiers and bosses
src/economy.js      MODIFY  shopPrice(id, tier), rerollCost(tier), coinScale(tier), wallet.earned; shopBuy/reroll take tier
src/combat.js       MODIFY  onKill pushes to world.killLog; uses enemy.coins as already scaled at spawn
src/challenges.js   CREATE  schedule + runtime for the 8 challenge types
src/pods.js         CREATE  pod schedule, landing, standing, buying
src/daily.js        MODIFY  podOffers(seedKey, tier, exclude), rewardOffers(seedKey, n, owned)
src/game.js         MODIFY  endless replaces overtime; reward state; result.endless; bosses beaten
src/storage.js      MODIFY  attempt records carry v: 2
src/render/draw.js  MODIFY  lunger glow, zone, canisters, marked, VIP drone, pod, challenge HUD, endless HUD
src/ui/shop.js      MODIFY  15 s countdown, tier prices, rising reroll
src/ui/pod.js       CREATE  bottom bar of 3 pod offers while standing in a pod
src/ui/reward.js    CREATE  pick 1 of 3 after an endless boss
src/ui/result.js    MODIFY  share text "Endless: tier N, bosses beaten B"
src/main.js         MODIFY  wiring for endless, reward, pod bar, challenge banner
src/harness.js      MODIFY  autopilot goals, pod buying, endless, new metrics
tests/*.test.js     MODIFY/CREATE per task
```

## Task order and shared interfaces

Tasks 1-3 change the core numbers. Tasks 4-8 add the systems. Tasks 9-10 are the browser layer. Task 11 tunes.

The names below are fixed. Every task's Interfaces block uses exactly these.

```
// waves.js
TIER_SECONDS = 30, FINAL_TIER = 8, BOSS_AT = 15, ENDLESS_BOSS_EVERY = 5, ENDLESS_HARD_AFTER = 180
ENEMY_TYPES: { swarmer, runner, lunger, marked, boss }      // tank and shooter removed
tierPlan(key, tier) -> { spawnRate(t), mix, hpMult, dmgMult, cap, burst }   // any tier >= 1
bossWave(key, tier) -> tierPlan(...) + { spawns: [{ type: "boss", at: BOSS_AT }] }
isBossTier(tier) -> tier === FINAL_TIER || (tier > FINAL_TIER && (tier - FINAL_TIER) % ENDLESS_BOSS_EVERY === 0)
lungerFrom(key) -> integer 2..4
endlessPressure(endlessT) -> { mult, capBonus }
finalEscalation(tierT)  // unchanged, applies to every boss tier

// economy.js
priceOf(id)                       // unchanged: lab credit prices
SHOP_BASE, PRICE_GROWTH, COIN_GROWTH
priceScale(tier), coinScale(tier), shopPrice(id, tier), rerollCost(tier)
shopBuy(wallet, owned, id, tier), reroll(wallet, tier)
createRunWallet() -> { coins: 0, earned: 0 };  earn(wallet, n) adds to coins and earned

// world fields added
world.spawnRng, world.cap, world.killLog [{t, id, near}], world.dashCount, world.lastHurtT
world.challenge (null | active challenge), world.challengeGold, world.pod (null | pod)
world.endless, world.endlessT, world.bossesBeaten
world.state adds "bossClear" (endless boss down); "finalClear" stays for the tier-8 boss
```

---

### Task 1: Pace, roster and caps

**Files:**
- Modify: `src/waves.js`, `src/world.js`
- Test: `tests/waves.test.js`, `tests/world.test.js`

**Interfaces:**
- Produces:
  - `TIER_SECONDS`, `BOSS_AT`, `tierPlan` with `cap` and `burst`, `bossWave`, `isBossTier` and `lungerFrom`.
  - The `ENEMY_TYPES` roster below.
  - `world.spawnRng` and `world.cap`.
- Keeps for now:
  - `overtimePlan`, `OVERTIME_MAX_SECONDS` and `startOvertime` stay until Task 8, which removes them.
  - `finalWave(key)` becomes `bossWave(key, FINAL_TIER)`. Keep `finalWave` as a one-line alias until Task 8.

**Starting values** (Task 11 may retune any number; the shapes are fixed):

- **ENEMY_TYPES:**

| type | hp | speed | damage (contact dps) | radius | coins | xp | colour | extra |
|---|---|---|---|---|---|---|---|---|
| swarmer | 25 | 75 | 8 | 9 | 2 | 1 | `#5ee89a` | |
| runner | 18 | 135 | 6 | 7 | 2 | 2 | `#3fd6c8` | |
| lunger | 30 | 55 | 6 | 10 | 4 | 3 | `#2fd6b8` | `lunge: { range: 140, windup: 0.6, speed: 430, time: 0.32, recover: 0.9, damage: 22 }` |
| marked | 120 | 70 | 0 | 11 | 10 | 5 | `#b8fff0` | `flees: true` |
| boss | 1500 | 45 | 25 | 34 | 40 | 50 | `#18a8a0` | |

- **tierPlan(key, tier):**
  - `hpMult = 1.45^(tier-1)`.
  - `dmgMult = 1.18^(tier-1)`.
  - `spawnRate(t) = (1.0 + 0.15*(tier-1)) * (1 + 0.5*clamp(t,0,30)/30)`.
  - `cap = min(20, 12 + 2*(tier-1))`.
  - `burst = 5`.
- **Mix:**
  - Tier 1 is `{ swarmer: 6, runner: 2 }`.
  - From tier 2, the runner weight is `1 + floor(rng()*3)` and the swarmer weight is `max(3, 7 - tier)`.
  - From `lungerFrom(key)`, the lunger weight is `2 + floor(rng()*3)`.
  - The mix is drawn from `rngFor(key, "waves" + tier)`, as in v1.
- **lungerFrom(key):** `2 + floor(rngFor(key, "lunger")() * 3)`.

**Changes in `world.js`:**
- `MAX_ENEMIES` becomes the per-frame `world.cap = world.plan.cap` (endless adds `capBonus` in Task 8).
  - The spawn loop never exceeds it.
  - The final-tier backstop branch keeps its "replace the oldest non-boss" rule, against `world.cap`.
- `world.spawnRng = rngFor(day.seedKey, "spawns")` replaces `world.rng` for spawn edges and `pickType`.
  - `world.rng` stays for combat.
- `startTier` sets `world.spawnAcc = world.plan.burst` after `clearField`, so each tier opens with 5 enemies on the first frame.
- Delete the `tank` and `shooter` definitions.
  - Leave the generic `def.ranged` branch in `moveEnemies` and the enemy-shot code in place. Stage 4 reuses them.

- [ ] **Step 1: Update `tests/waves.test.js`.**
  - Replace the v1 constant, rate, multiplier, mix and `ENEMY_TYPES` tests with these:
    - `"constants match the v2 spec"`: `TIER_SECONDS === 30`, `FINAL_TIER === 8`, `BOSS_AT === 15`.
    - `"tier-1 grunts die in 2 or 3 base shots"`: for `swarmer` and `runner`, `Math.ceil(ENEMY_TYPES[t].hp * tierPlan(k,1).hpMult / 10)` is 2 or 3.
    - `"cap starts at 12, reaches 20 by tier 5 and never exceeds 20 in tiers 1-8"`.
    - `"burst is 5"`.
    - `"lungerFrom is 2-4 and varies across 60 days"`: at least 2 distinct values.
    - `"lungers appear in the mix from lungerFrom(key) and never before"`: over 30 days.
    - `"bossWave has exactly one boss at BOSS_AT and the boss is never in a mix"`.
    - `"isBossTier: 8, 13, 18 true; 1, 7, 9, 12 false"`.
    - `"ENEMY_TYPES is exactly swarmer, runner, lunger, marked, boss with the required fields"`.
  - Keep the `pickType` tests, the cool-colour test and the "mixes vary between days" test.
  - Keep the overtime tests until Task 8.
- [ ] **Step 2: Run `node --test tests/waves.test.js`.** Expected: the new tests fail.
- [ ] **Step 3: Implement the `waves.js` changes.**
  - Rewrite the top-of-file BALANCE comment to say "v2 stage 1 starting values, see Task 11".
  - Keep the other doc comments accurate.
- [ ] **Step 4: Update `tests/world.test.js`.**
  - Replace imports of `MAX_ENEMIES`, if any.
  - Add `"enemy count never exceeds world.cap"`: a god build runs 3 tiers, and `w.enemies.length <= w.cap` is checked every frame.
  - Add `"a tier opens with burst enemies on its first frame"`: after `startTier(w, 2)` and one update, `w.enemies.length >= 5`.
  - Add `"spawn positions do not depend on combat rng use"`: two worlds with different `rng` but the same day have the same first 5 enemy x/y.
- [ ] **Step 5: Implement the `world.js` changes, then run `node --test`.**
  - Expected: the waves and world tests pass.
  - Other files may fail only where they assert v1 balance (`balance.test.js`).
  - Mark `balance.test.js` with `test.skip` (one line at its top: `// skipped until Task 11 retunes`). Task 11 rewrites it.
- [ ] **Step 6: Commit.** `git commit -m "feat(v2): 30 s tiers, grunt roster, enemy cap 20, tier burst"`

---

### Task 2: The Lunger

**Files:**
- Modify: `src/world.js`
- Test: `tests/lunger.test.js` (create)

**Interfaces:**
- Consumes: `ENEMY_TYPES.lunger.lunge` from Task 1.
- Produces: the enemy fields `e.mode`, which is `"chase" | "windup" | "lunge" | "recover"` (lungers only), `e.modeT` (seconds left in the mode), `e.lx`/`e.ly` (the locked unit direction) and `e.hitThisLunge`. Task 9 draws the windup glow from `e.mode === "windup"` and `e.modeT`.

**Behaviour:**
- **chase:** moves like a grunt. When its distance to the player is at most `range`, it enters `windup` for `windup` s and stands still.
- **End of windup:** it locks the direction to the player and enters `lunge` for `time` s, moving at `lunge.speed × slow factor` along that locked direction. It does not steer, and it is clamped to the arena.
- **During a lunge:** the first contact with the player calls `hurtPlayer(world, lunge.damage * dmgMult)` once (iframes still protect) and sets `hitThisLunge`.
  - No contact dps is dealt while lunging, winding up or recovering.
  - Contact dps applies in chase only.
- **After a lunge:** it enters `recover` for `recover` s and stands still, then returns to `chase`.
- Store `dmgMult` on the enemy at spawn as `e.dmgMult`, so the lunge hit scales with the tier.

- [ ] **Step 1: Write `tests/lunger.test.js`.**
  - Build a world with a god build. Clear the enemies, then push one lunger by hand through the exported `spawnEnemy`. Export `spawnEnemy(world, type, hpMult, dmgMult)` from `world.js` for this.
  - Place the player at (180, 320) and the lunger at (180, 200), with the input idle.
  - `"enters windup within range and stands still for 0.6 s"`: after 0.1 s, `mode === "windup"`, and its position is unchanged after 0.5 s more.
  - `"lunges along the direction locked at windup end"`: when the player moves sideways during the lunge, the lunger's x stays within 1 unit of 180.
  - `"a lunge hit deals lunge.damage × dmgMult once"`: with no iframes, hp drops by exactly `22 * e.dmgMult` over the whole lunge. Set the player's maxHp high and read the difference.
  - `"after a miss it recovers for 0.9 s without moving, then chases"`: the player is placed off the lunge line at windup end.
  - `"no contact dps while winding up"`: the player stands touching a lunger in windup, and hp is unchanged.
- [ ] **Step 2: Run `node --test tests/lunger.test.js`.** Expected: FAIL.
- [ ] **Step 3: Implement the lunger branch in `moveEnemies`, and the chase-only contact rule in `contactDamage`, in `src/world.js`.**
- [ ] **Step 4: Run `node --test`.** Expected: all pass, except the skipped balance test.
- [ ] **Step 5: Commit.** `git commit -m "feat(v2): Lunger enemy with windup, locked lunge and recovery"`

---

### Task 3: Rising prices and scaling gold

**Files:**
- Modify: `src/economy.js`, `src/world.js` (enemy coins at spawn), `src/combat.js` (killLog), `src/harness.js` (call sites only)
- Test: `tests/economy.test.js`

**Interfaces:**
- Produces:
  - `SHOP_BASE = { common: 60, rare: 95, prismatic: 150, mythic: 260 }`.
  - `PRICE_GROWTH = 1.2`, `COIN_GROWTH = 1.2`.
  - `priceScale(tier) = PRICE_GROWTH^(max(0, tier-1))`, uncapped, so it keeps rising in endless.
  - `coinScale(tier) = COIN_GROWTH^(max(0, tier-1))`.
  - `shopPrice(id, tier) = Math.round(SHOP_BASE[a.tier] * priceScale(tier))`, or `undefined` for an unknown id. It ignores the augment's own `price` field, which stays for the lab only.
  - `rerollCost(tier) = Math.round(10 * priceScale(tier))`.
  - `shopBuy(wallet, owned, id, tier)` and `reroll(wallet, tier)`.
  - `createRunWallet() -> { coins: 0, earned: 0 }`.
  - `earn(wallet, n)` adds `n` to both `coins` and `earned`.
  - Remove `REROLL_COST`, and update its users: `ui/shop.js` and `harness.js`.
- **Price tier:**
  - The shop after tier `t` charges `shopPrice(id, t)`.
  - A pod in tier `t` charges `shopPrice(id, t)`.
- **Enemy coins:** set at spawn as `e.coins = Math.max(1, Math.round(def.coins * coinScale(world.tier)))` (`marked` included).
  - `combat.onKill` keeps using `enemy.coins`.
- **combat.onKill:** also does `world.killLog?.push({ t: world.t, id: enemy.id, near: Math.hypot(enemy.x - player.x, enemy.y - player.y) })`.
  - `world.js` initialises `killLog: []` and trims it to the last 64 entries each update.

- [ ] **Step 1: Update `tests/economy.test.js`.**
  - Keep the lab tests (`priceOf`, `labBuy`, `endLab`).
  - Update the shop tests to the new signatures.
  - Add these tests:
    - `"shopPrice rises every tier and keeps rising past tier 8"`: for every tier `1..20`, `shopPrice(id, t+1) > shopPrice(id, t)` for one id of each rarity.
    - `"shopPrice at tier 1 equals SHOP_BASE for each rarity"`.
    - `"rerollCost(1) is 10 and rises with tier"`.
    - `"earn adds to coins and earned; spending lowers coins only"`.
    - `"shopBuy refuses when coins < shopPrice(id, tier) and changes nothing"`.
    - `"a mythic at tier 4 costs about 3 tiers of expected income"`: `shopPrice(mythicId, 4)` is between 2.5× and 4× `shopPrice(commonId, 4)`. This is a proportion guard; Task 11 checks it against measured income.
- [ ] **Step 2: Add a world test.** `"tier-3 enemies carry coinScale(3) times their base coins"`, plus a combat test `"onKill appends {t,id,near} to world.killLog"` in `tests/combat.test.js`.
- [ ] **Step 3: Run `node --test`.** Expected: the new tests fail.
- [ ] **Step 4: Implement the changes.**
  - Update the harness call sites mechanically: `shopBuy(w, owned, id, tier)` and `reroll(w, tier)`.
  - In `harness.js`, `cost(id)` becomes tier-aware for shop buys. Pass `tier` through `buyLoop`.
- [ ] **Step 5: Run `node --test`.** Expected: all pass, except the skipped balance test.
- [ ] **Step 6: Commit.** `git commit -m "feat(v2): tier-scaled shop prices, rerolls and kill gold"`

---

### Task 4: 15 s timed shop

**Files:**
- Modify: `src/ui/shop.js`
- Test: `tests/ui-text.test.js`

**Interfaces:**
- Consumes: `shopPrice`, `rerollCost`, `shopBuy(..., tier)` and `reroll(wallet, tier)` from Task 3.
- Produces:
  - `export const SHOP_SECONDS = 15`.
  - `export function shopSecondsLeft(startMs, nowMs) -> integer`, which is `max(0, ceil(15 - (now-start)/1000))`.
  - `showShop(root, { offers, tier, key, wallet, owned, mythicPreview }, onDone)` keeps its signature.

**Behaviour:**
- **Header:** shows `Shop ${tier}`, the coins and a countdown `0:15 … 0:00`, formatted with `formatTime`.
- **Clock:** runs from when the screen opens and is checked every 250 ms with `setInterval`.
- **At 0:** it calls the same path as "Next tier".
  - `finished` guards it, so `onDone` fires exactly once.
  - `destroy` clears the interval.
- **Prices and reroll:**
  - Prices use `shopPrice(id, tier)`.
  - The reroll button reads `Reroll (${rerollCost(tier)})`.
  - The "Coming later" mythic preview compares against `shopPrice(mythicPreview, tier)`.
- **Countdown colour:** goes warm red (`#ff5a3c`) at 5 s or less.

- [ ] **Step 1: Add tests.**
  - `"SHOP_SECONDS is 15"`.
  - `"shopSecondsLeft counts down and clamps at 0"`: (0,0)→15, (0,14001)→1, (0,15000)→0, (0,99999)→0.
  - The existing "ui modules import in Node without touching the DOM" must still pass.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `node --test`.** Expected: pass.
- [ ] **Step 5: Manual check.** Serve the folder (the dev server on port 8765 is already serving the session folder; the game is at `/daily-lab/?sim&fresh`).
  - Release, clear tier 1 with `__game.world.tierT = 30`, and watch the shop auto-advance at 0:00.
  - Note the result in the report.
- [ ] **Step 6: Commit.** `git commit -m "feat(v2): 15 s timed shop with tier prices"`

---

### Task 5: Challenges, part 1 (schedule, runtime, state-only types)

**Files:**
- Create: `src/challenges.js`
- Modify: `src/world.js`
- Test: `tests/challenges.test.js` (create)

**Interfaces:**
- Consumes:
  - `coinScale` and `earn` (Task 3).
  - `world.killLog` (Task 3).
  - `TIER_SECONDS` and `FINAL_TIER`.
- Produces:

```
CHALLENGE_TYPES = ["holdZone","noDash","untouched","hunt","frenzy","collector","closeCall","keepAway"]
CHALLENGE_DEFS[type] = { label, detail, minWindow, reward, ...params }
challengeSchedule(seedKey) -> (null | Spec)[FINAL_TIER - 1]   // index i = tier i+1; tiers 1-7 only
  Spec = { tier, type, at, reward, ...seeded params (zone {x,y,r}, canisters [{x,y}], waypoints [{x,y}], edge) }
startChallenge(world, spec)          // sets world.challenge = { ...spec, status: "active", progress: 0, t: 0, ... }
tickChallenge(world, dt)             // advances, may set status "won" (pays) or "failed"
endTierChallenge(world)              // called once when the tier clock hits TIER_SECONDS (before tierClear)
world.events.challenge = null | { type, status: "start" | "won" | "failed", reward }   // last change, drained by main.js
```

**Schedule rules:**
- Uses `rngFor(seedKey, "challenges")` to decide each tier 1-7. Each tier has a challenge with chance 0.7.
- The type is picked uniformly from the 8.
- `at` is uniform in `[3, TIER_SECONDS - minWindow]`, rounded to 0.1 s.
- The parameters of tier `t` come from `rngFor(seedKey, "challenge" + t)`.
- `reward = Math.round(def.reward * coinScale(tier))`.

**Runtime rules:**
- **Start:** `world.js` starts the tier's challenge on the first frame where `!world.challenge && world.tierT >= spec.at`. It sets `world.challenge` and pushes the `start` event.
- **Only one at a time.** It never pauses the tier clock.
- **Won:** `earn(world.wallet, reward)` and `world.challengeGold += reward`. `status` becomes `"won"`, the entities are removed, and the challenge stays as a record until the tier ends.
- **Tier end:** `endTierChallenge` sets an active `noDash` to won (pays). Any other active challenge becomes failed.
- **Cleanup:** `startTier` and `clearField` clear `world.challenge`, plus the challenge entities from Task 6.
- **Signals in `world.js`:**
  - `world.dashCount++` on every dash.
  - `world.lastHurtT = world.t` whenever `hurtPlayer` actually removes hp.

**Types in this task** (`CHALLENGE_DEFS` starting values):

| type | label | detail | minWindow | reward | rule |
|---|---|---|---|---|---|
| holdZone | Hold the zone | Stay in the circle 6s | 14 | 30 | Zone `r = 45`, centre seeded in x∈[60,300], y∈[120,520]. `progress` adds dt while the player is within r. Won at `progress >= 6`. |
| noDash | No dash | Don't dash this tier | 12 | 25 | `at` is drawn in `[3, 12]` instead. Failed when `world.dashCount` rises after the start. Won only by `endTierChallenge`. |
| untouched | Untouched | No damage for 8s | 14 | 30 | `progress = world.t - max(startT, lastHurtT)`. Won at `progress >= 8`. |
| frenzy | Frenzy | 10 kills in 6s | 12 | 30 | Won when killLog has 10 entries with `t >= startT` inside any 6 s span. |
| closeCall | Close call | 5 point-blank kills | 15 | 35 | `progress` counts killLog entries after start with `near <= 50`. Won at 5. |

`hunt`, `collector` and `keepAway` are defined in `CHALLENGE_DEFS` with these values, but their runtime arrives in Task 6. Until then, `startChallenge` for those three types does nothing:

| type | label | detail | minWindow | reward |
|---|---|---|---|---|
| hunt | Hunt the marked | Kill the marked one | 14 | 40 |
| collector | Collector | Grab all 4 canisters | 12 | 35 |
| keepAway | Keep away | Guard the drone 10s | 14 | 40 |

- [ ] **Step 1: Write `tests/challenges.test.js`.**
  - `"schedule is identical for the same seedKey and has 7 entries"`.
  - `"every scheduled challenge fits its window, over 365 days"`: `at >= 3 && at + CHALLENGE_DEFS[type].minWindow <= TIER_SECONDS`, and for `noDash`, `at <= 12`. *(Review Focus 1)*
  - `"across 365 days every type appears and some tiers have none"`.
  - `"reward scales with tier"`: for the same type, `reward(tier 6) > reward(tier 1)`.
  - `"holdZone pays once after 6 s inside and adds to challengeGold"`: a god world with the challenge started by hand, the player teleported into the zone each frame, and coins rising by exactly `reward` once.
  - `"holdZone outside the circle never progresses"`.
  - `"noDash: a dash after start fails it; no dash pays at tier end"`.
  - `"untouched resets when hurt"`: set `lastHurtT` mid-way and check progress restarts.
  - `"frenzy and closeCall count only kills after start"`: push synthetic killLog entries.
  - `"a challenge active at tier end fails, pays nothing and is gone next tier"`. *(Review Focus 3)*
  - `"the world starts the tier's scheduled challenge at its seeded time, never earlier"`.
- [ ] **Step 2: Run `node --test tests/challenges.test.js`.** Expected: FAIL.
- [ ] **Step 3: Implement `src/challenges.js` and the `world.js` hooks.**
  - Call `startChallenge` and `tickChallenge` inside `update`, after `contactDamage`.
  - Call `endTierChallenge` right before setting `tierClear`.
  - Add `world.challenges = challengeSchedule(day.seedKey)` in `createWorld`, and `world.challengeGold = 0`.
- [ ] **Step 4: Run `node --test`.** Expected: pass.
- [ ] **Step 5: Commit.** `git commit -m "feat(v2): seeded mid-fight challenges (zone, no dash, untouched, frenzy, close call)"`

---

### Task 6: Challenges, part 2 (hunt, collector, keep away)

**Files:**
- Modify: `src/challenges.js`, `src/world.js`
- Test: `tests/challenges.test.js`

**Interfaces:**
- Consumes: `spawnEnemy(world, type, hpMult, dmgMult)` (Task 2), `ENEMY_TYPES.marked` (Task 1) and `world.cap`.
- Produces:
  - `world.challenge.markedId`.
  - `world.challenge.canisters [{x, y, taken}]` with `world.challenge.fadeT`.
  - `world.vip = null | { x, y, r: 8, wp: 0 }`.
  - Task 9 draws these.

**Rules:**
- **hunt:**
  - At start, spawn one `marked` from the seeded edge, with the current tier's `hpMult` and `dmgMult`, and record its id.
  - It flees: it moves away from the player at its speed, clamped to the arena with a 12-unit margin.
  - It is shot, hit, dies and pays coins like any enemy.
  - **Won** when the killLog has its id.
  - **Failed** after 12 s alive: remove it without paying, because it escapes.
  - It counts toward `world.cap`. If the field is full, it replaces the oldest grunt.
- **collector:**
  - 4 canisters at seeded positions in the inner box.
  - The player takes one by coming within 20 units.
  - **Won** when all 4 are taken. **Failed** when `fadeT` (10 s) runs out.
- **keepAway:**
  - A VIP drone appears at the first seeded waypoint and moves at 40 u/s through 3 seeded waypoints, looping.
  - Any enemy whose distance to the drone is less than its distance to the player steers toward the drone, the same in chase and in lunger chase.
  - **Failed** on any enemy contact with the drone (`dist <= e.radius + 8`).
  - **Won** after 10 s.
  - The drone counts toward the cap as 1: `enemies.length + (vip ? 1 : 0) < cap`.
- **Cleanup:** win, fail, `endTierChallenge` and `clearField` all remove the marked enemy (if still alive), the canisters and the drone.

- [ ] **Step 1: Add tests.**
  - `"hunt spawns one marked enemy counted in the cap; killing it pays reward plus its coins"`.
  - `"hunt fails after 12 s and the marked enemy vanishes without paying"`.
  - `"collector wins when the player touches all 4 canisters; fails after 10 s otherwise"`.
  - `"keepAway fails when an enemy touches the drone and wins after 10 s untouched"`: place an enemy on the drone, and run a clean case with the enemies cleared.
  - `"an enemy closer to the drone than the player chases the drone"`.
  - `"no hunt, collector or keepAway entity survives into the next tier"`. *(Review Focus 3)*
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `node --test`.** Expected: pass.
- [ ] **Step 5: Commit.** `git commit -m "feat(v2): hunt, collector and keep-away challenges"`

---

### Task 7: Drop pods

**Files:**
- Create: `src/pods.js`
- Modify: `src/daily.js`, `src/world.js`
- Test: `tests/pods.test.js` (create), `tests/daily.test.js`

**Interfaces:**
- Consumes:
  - `shopPrice`, `shopBuy(..., tier)` (Task 3).
  - The challenge zone in `world.challenge.zone` (Task 5).
  - `day.shops`.
- Produces:

```
// daily.js
podOffers(seedKey, tier, exclude = []) -> id[3]       // rngFor(seedKey, "pod" + tier), shop weights of index min(tier-1, SHOP_COUNT-1), never an id in exclude
rewardOffers(seedKey, n, owned) -> id[<=3]            // rngFor(seedKey, "reward" + n), last-shop weights, distinct, never an id owned at level 3
// pods.js
POD = { radius: 26, life: 10, openAfter: 0.4, clearance: 80, chance: 0.6 }
podSchedule(seedKey) -> (null | PodSpec)[FINAL_TIER - 1]       // tiers 1-7
endlessPod(seedKey, tier) -> PodSpec                            // always one per endless tier (Task 8 uses it)
  PodSpec = { tier, at, candidates: [{x,y}] x 6 }               // at uniform in [4, 18]
landPod(world, spec, offers)  // picks the first candidate >= clearance from the player and outside zone.r + 30; else the farthest candidate from the player
tickPod(world, dt)            // life countdown; standT while inside radius; open = standT >= openAfter; despawn at life 0 or when bought
buyFromPod(world, id) -> boolean   // only while open and not bought; shopBuy(world.wallet, world.owned, id, world.tier); one buy consumes the pod
world.pod = null | { x, y, life, standT, open, bought, offers }
```

**Rules:**
- **Offers:**
  - In regular tier `t`, pod offers exclude `day.shops[t-1]`, the shop that follows this tier.
  - `world.js` computes the offers with `podOffers(seedKey, tier, day.shops[tier-1] ?? [])` at landing.
- **Landing:** on the first frame where `world.tierT >= spec.at` and no pod has landed this tier.
- **Unaffordable offers** stay visible (the UI greys them out). Leaving costs nothing, and the fight never pauses.
- **Tier end:** `clearField` removes the pod.

- [ ] **Step 1: Write the tests.**
  - `"podSchedule is seeded, has 7 entries, some null, at within [4,18]"`.
  - `"a landed pod is at least clearance from the player wherever the player stands"`: for 30 days, put the player on each candidate point in turn, land, and assert the distance is at least 80 or the pod is at the farthest candidate. *(Review Focus 2)*
  - `"a pod never lands inside an active challenge zone"`.
  - `"podOffers are 3 distinct real augments and avoid the following shop's offers"`.
  - `"the pod opens only after standing 0.4 s inside it"`.
  - `"buyFromPod charges shopPrice at the current tier and consumes the pod; a second buy is refused"`.
  - `"buying an unaffordable offer is refused and costs nothing"`.
  - `"an unpicked pod despawns after 10 s"`.
  - `"rewardOffers never includes a level-3 augment"`: build `owned` with the whole library except 2 at level 3, and expect length 2.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Call `tickPod` in `update`, after the challenge tick.
- [ ] **Step 4: Run `node --test`.** Expected: pass.
- [ ] **Step 5: Commit.** `git commit -m "feat(v2): seeded drop pods selling augments mid-fight"`

---

### Task 8: Endless replaces overtime

**Files:**
- Modify: `src/waves.js`, `src/world.js`, `src/game.js`, `src/storage.js`
- Test: `tests/waves.test.js`, `tests/world.test.js`, `tests/game.test.js`

**Interfaces:**
- Consumes: `isBossTier`, `bossWave` and `endlessPressure` (shape below), `endlessPod` and `rewardOffers` (Task 7).
- Produces:

```
// waves.js
endlessPressure(endlessT) -> { mult, capBonus }
  before ENDLESS_HARD_AFTER (180 s): { mult: 1, capBonus: 0 }
  after:  mult = 2 ^ ((endlessT - 180) / 45),  capBonus = min(20, floor((endlessT - 180) / 20))
remove overtimePlan, OVERTIME_MAX_SECONDS, OVERTIME_DOUBLE_SECONDS, finalWave alias
// world.js
startEndless(world)    // after finalClear: endless = true, endlessT = 0, tier = FINAL_TIER + 1, tierT = 0, NO heal, NO clearField of the build
                       // (the field is already clear from finalClear), plan = tierPlan(key, tier), pod spec = endlessPod
resumeEndless(world, healFrac)   // after an endless boss: heal player by healFrac * maxHp (capped), tier += 1, tierT = 0, state "fight"
remove startOvertime
// game.js states: "locked" | "lab" | "fight" | "shop" | "finalChoice" | "reward" | "endless" | "result"
game.chooseEndless(go)     // from finalChoice. After the day's boss: go -> startEndless, state "endless".
                           // After an endless boss: go -> state "reward", game.rewardOffers = rewardOffers(seedKey, world.bossesBeaten, owned).
                           // !go -> finish(true).
game.takeReward(id | null) // from "reward": if id is in rewardOffers and owned level < 3, level += 1; then resumeEndless(world, REWARD_HEAL = 0.4); state "endless"
result = { key, build, tierReached, cleared, clearTime?, endless?: { tier, bosses }, reactions }
storage: startAttempt writes { started: true, v: 2 }; saveResult writes { started: true, v: 2, result }
```

**Endless world rules:**
- **The clock:** while `world.endless`, `update` advances `endlessT` and `tierT`.
- **Normal tiers:** when `tierT >= TIER_SECONDS` and the tier is not a boss tier, then `tier += 1` and `tierT = 0`. Enemies stay. The new tier's plan and endless pod apply. No `tierClear` and no shop.
- **Boss tiers** (`isBossTier(tier)`): the boss from `bossWave(key, tier)` spawns at `BOSS_AT`. The tier does not advance past `TIER_SECONDS` until the boss dies. `finalEscalation(tierT)` applies, the same as tier 8.
- **Endless boss dies:** `world.bossesBeaten += 1`, `clearField`, then `state = "bossClear"`. The game maps `"bossClear"` to `finalChoice`.
- **Tier-8 boss dies:** `world.bossesBeaten = 1`, and `"finalClear"` stays as before.
- **Pressure:** every spawn in endless multiplies hp and damage by `endlessPressure(endlessT).mult`, and `world.cap = plan.cap + capBonus`.
- **Challenges** do not run in endless.
- **Result:** `tierReached = world.tier`. When the run entered endless, `result.endless = { tier: world.tier, bosses: world.bossesBeaten }`.

- [ ] **Step 1: Rewrite the overtime tests as endless tests.**
  - In `waves.test.js`, add these and delete the overtime tests:
    - `"endlessPressure is flat before 180 s and doubles every 45 s after"`.
    - `"capBonus rises to at most 20"`.
  - In `world.test.js`:
    - `"endless tiers roll every 30 s without clearing enemies or healing"`.
    - `"tier 13 is a boss tier: the counter holds until the boss dies, then state is bossClear"`.
    - `"endless cap rises after 180 s"`.
    - `"a god build dies in endless before 600 s of endless time"`: no hard cap, so the ramp does it.
  - In `game.test.js`, replace the two overtime tests and add:
    - `"End after the day's boss gives a cleared result without endless"`.
    - `"Continue enters endless; dying gives result.endless {tier, bosses: 1}"`.
    - `"after an endless boss: Continue opens reward with ≤3 offers, takeReward levels the pick and heals 40%"`.
    - `"takeReward(null) still heals and resumes"`, and `"rewardOffers never contains a level-3 augment"`. *(Review Focus 4)*
    - `"shopDone twice advances one tier only"`.
    - `"attempt records carry v: 2"`.
  - Update the `playTo` helper so it handles the new states.
- [ ] **Step 2: Run `node --test`.** Expected: the new tests fail.
- [ ] **Step 3: Implement.**
  - Remove every overtime reference in `src/` that is not UI (`draw.js` and `main.js` are Task 9-10; leave them compiling by importing nothing removed).
  - Check with `grep -rn "vertime" src/`: only `draw.js`, `main.js` and `ui/result.js` may still match, and Tasks 9-10 fix them.
  - **Rule:** if `draw.js` imports `OVERTIME_MAX_SECONDS`, remove that import and its single use in this task, so the browser keeps loading. Replace that HUD text with `ENDLESS` and the `endlessT` clock.
- [ ] **Step 4: Run `node --test`.** Expected: pass, except the skipped balance test.
- [ ] **Step 5: Commit.** `git commit -m "feat(v2): endless mode with bosses every 5 tiers replaces overtime"`

---

### Task 9: Drawing the new things

**Files:**
- Modify: `src/render/draw.js`
- Test: `tests/draw.test.js` (create), with a recording fake 2D context

**Interfaces:**
- Consumes: the world fields from Tasks 2, 5, 6, 7 and 8, and `CHALLENGE_DEFS[type].label` and `.detail`.
- Produces:
  - `challengeHudText(world) -> null | { title, detail, reward, ring, timeLeft }`. `ring` runs 0..1; `timeLeft` is in seconds or null.
  - `ring` is defined per type:
    - holdZone: `progress/6`.
    - untouched: `progress/8`.
    - frenzy: the best 6 s count divided by 10.
    - closeCall: `progress/5`.
    - hunt: `1 - marked.hp/maxHp`.
    - collector: taken/4.
    - keepAway: `t/10`.
    - noDash: `tierT/TIER_SECONDS`.
  - `timeLeft` is:
    - hunt: `12 - t`.
    - collector: `fadeT`.
    - keepAway: `10 - t`.
    - otherwise: the tier time left.

**What to draw** (all in arena coordinates):
- **Lunger windup:** a cyan-white `#e8fffb` ring around the lunger, with radius `e.radius + 4 + 6*(1 - modeT/windup)` and alpha pulsing. During the lunge, a short trail line.
- **Zone:** a gold `#ffcf5a` dashed circle with a 0.15 alpha fill. The fill brightens while the player is inside.
- **Canisters:** cream `#f3ebdd` rounded rectangles, 8×12, which blink in the last 3 s of `fadeT`.
- **Marked enemy:** its own colour, plus a rotating gold dashed ring.
- **VIP drone:** a cream circle of radius 8 with a gold outline.
- **Pod:** an orange `#ffb25a` circle of radius 26, with a ring that fills with `standT/openAfter` and a life bar under it.
- **Challenge HUD:** one line under the hp bar, at y 44 (move the boss bar to y 58), reading `title · +reward`. A 7 px progress ring sits on the left and the time on the right, in 11 px bold, with a text shadow for contrast.
  - For 1.5 s after a `start` event, a larger banner shows the `detail` (18 px) at y 90.
  - `won` flashes "+N" in gold, and `failed` shows the title struck through, for 1 s.
  - Times come from `world.t` (this module stores only `world.hud = { since, kind }`, which is drawn and not part of the simulation).
- **Top-left label:** `ENDLESS · Tier N` while endless, otherwise `Tier N/8`. In endless, the centre clock shows the `endlessT` mm:ss.

- [ ] **Step 1: Write `tests/draw.test.js`.**
  - Use a fake ctx that records `fillText` strings and counts `arc` calls; any other method is a no-op through a Proxy.
  - `"draw runs on a fresh world, a world with each challenge type active, a pod and endless"`: no throw.
  - `"challengeHudText gives the right title and ring for each type"`.
  - `"HUD shows ENDLESS · Tier 10 in endless"`.
  - `"the HUD line fits: the measured title text is under 340 units"`: the fake `measureText` returns `length × 6.5`, and the check runs over every type at reward 99999.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `node --test`.** Expected: pass.
- [ ] **Step 5: Manual check in the browser at 375 px width** (`/daily-lab/?sim&fresh`). Use the `__game` hooks to force each challenge (`startChallenge(__game.world, spec)` via dynamic import) and a pod. Note any readability issues in the report.
- [ ] **Step 6: Commit.** `git commit -m "feat(v2): draw lunger windup, challenges, pods and endless HUD"`

---

### Task 10: Screens and wiring

**Files:**
- Create: `src/ui/pod.js`, `src/ui/reward.js`
- Modify: `src/main.js`, `src/ui/result.js`
- Test: `tests/ui-text.test.js`

**Interfaces:**
- Consumes:
  - `buyFromPod` and `world.pod` (Task 7).
  - `game.chooseEndless`, `game.takeReward`, `game.rewardOffers`, `result.endless` and the `"bossClear"` mapping (Task 8).
  - `world.events.challenge` (Task 5).
- Produces:
  - `showPodBar(root, { offers, tier, wallet, owned }, onBuy) -> { update(), destroy() }`.
    - A fixed bottom bar with three compact buttons, `icon name price`, greyed when unaffordable or at level 3.
    - `pointer-events: auto` on the bar only, so the arena keeps its touch input.
  - `showReward(root, offers, owned, onPick) -> { destroy() }`.
    - Title "Pick one", three cards using the shop row style, and a "Skip" button that calls `onPick(null)`.
  - `shareText(result)`:
    - Cleared, no endless: `Cleared m:ss`.
    - Cleared with endless: `Cleared m:ss · Endless: tier N, bosses beaten B`.
    - Death before clearing: `Tier N`.
    - A v1 result with `overtime` and no `endless`: `Cleared m:ss`, without crashing.

**Wiring in `main.js`:**
- The `"overtime"` state is now `"endless"` everywhere.
- **Input:** enabled in `fight` and `endless`.
- **Final choice:** `showFinalChoice` reads "Boss down!" with the buttons "Continue (endless)" and "End run". They call `game.chooseEndless`.
- **Reward:** the `"reward"` state shows `showReward(ui, game.rewardOffers, game.owned, (id) => { game.takeReward(id); sync(); })`.
- **Pod bar:** each frame, if `world.pod?.open && !world.pod.bought`, keep a pod bar open; otherwise destroy it. The bar's buy calls `buyFromPod(world, id)`.
- **Challenge banner:** each frame, read `world.events.challenge`, set `world.hud` for `draw.js`, and null the event.
- **Dev hook:** `?sim` also exposes `window.__challenges = import("./challenges.js")` for manual testing (local only, as now).

- [ ] **Step 1: Add tests.**
  - The three `shareText` cases, plus `"shareText handles a v1 result with overtime"`.
  - `"a v1 attempt record without v still locks the day"`: storage with a raw `{"started":true,"result":{...overtime: 40}}` backend gives `createGame(...).state === "locked"`. *(Review Focus 5)*
  - The existing DOM-free import test must include `ui/pod.js` and `ui/reward.js`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `node --test`.** Expected: pass.
- [ ] **Step 5: Manual playthrough in the browser at 375 px.** Use `?sim&fresh` with god-mode hooks to reach a pod, the shop, the final choice, endless and an endless boss's reward. Check the console has no errors. Note each in the report.
- [ ] **Step 6: Commit.** `git commit -m "feat(v2): pod bar, endless choice, reward pick and share text"`

---

### Task 11: Harness and balance

**Files:**
- Modify: `src/harness.js`, `tests/balance.test.js` (un-skip and rewrite), and number constants only in `src/waves.js`, `src/economy.js` and `src/challenges.js`
- Test: `tests/balance.test.js`

**Interfaces:**
- Consumes: everything above.
- Produces:
  - `simulateRun(key, strategy, seed, opts) -> { tierReached, cleared, clearTime, endlessTier, bosses, endlessT, kills, augments, earned, challengeGold, challengesWon, build }`.
  - `augments` is the number of distinct owned augments at the end.

**Autopilot goals** (added to the existing kiting):
- Steer toward a target with weight 1.2 against the flee vector. The target is:
  - an active `holdZone` zone centre, until progress is done;
  - the nearest untaken canister;
  - an open-able pod when the strategy wants one of its offers and can afford it, staying until `open`.
- Never dash during an active `noDash`.
- Strategies gain `pod(offers, wallet, owned, tier) -> id | null`.
  - greedyCheap takes the cheapest affordable offer.
  - saveForBig takes a prismatic or mythic only.
  - random takes an affordable offer with chance 0.5.
- `finalChoice`: always Continue.
- `reward`: take the first offer.
- `session` now estimates `clearTime + LAB_SECONDS + 7 × SHOP_SECONDS`, imported from `ui/shop.js` (15).

**Balance tests** (30 days × seeds [1, 2], dt 1/20):
- `"random rarely clears"`: clear rate ≤ 3%.
- `"good strategies sometimes clear"`: greedyCheap and saveForBig clear rate each in [3%, 30%]. The autopilot underestimates a human; Mathew's playtest sets the final ~5%.
- `"good runs end with 6-10 distinct augments"`: median `augments` for greedyCheap and saveForBig runs that reach tier 6 or more is in [6, 10]. This targets 7-9 with bot slack.
- `"challenge gold is a real share of income"`: summed over all greedyCheap and saveForBig runs, `challengeGold / earned` is in [0.25, 0.6]. Humans finish more challenges than the bot.
- `"no augment build is close to maxed"`: in no run is the sum of owned levels ≥ 3 × 12.
- `"a god build clears at least 3 of 10 days and dies in endless before 600 s"`.
- `"the same run twice gives identical results"`, for each strategy.
- `"clear means tierReached ≥ FINAL_TIER and clearTime is set"`.

**Tuning procedure:**
- Change only the number constants listed in Tasks 1, 3 and 5. Record each round in a comment block at the top of `waves.js`, in the same style as v1's BALANCE block: the values, then the measured clear rates, median augments and challenge share.
- If a target cannot be met by numbers alone, stop and report DONE_WITH_CONCERNS with the measurements, rather than changing the rules.

- [ ] **Step 1: Extend the harness, then rewrite `balance.test.js` with the tests above.**
- [ ] **Step 2: Run `node --test tests/balance.test.js`.** Record the measurements.
- [ ] **Step 3: Tune the constants until all balance tests pass.** Re-run `node --test` after each round.
- [ ] **Step 4: Run the whole suite, `node --test`.** Expected: all pass.
- [ ] **Step 5: Commit.** `git commit -m "balance(v2): stage 1 tuning against autopilot targets"`

---

## After the tasks

The controller finishes with these steps:
1. The final whole-branch review.
2. Publish the updated game to the same artifact URL, https://claude.ai/artifact/LNxnNP9wvjqF83ewR1JQwa, which currently shows v1. *(Mathew to confirm whether stage 1 replaces v1 there or gets its own link.)*
3. Push `v2/stage-1` to `origin`, using the personal account only.
4. Hand over to Mathew for the stage 1 playtest.

# Codex handoff: Daily Lab v2, next round of work

Written by Claude on 2026-10-27 for Codex, at Mathew's request. Read all of this before touching code.
Owner and final say: **Mathew**. Art is owned by **Gemini**. Gameplay code is yours for this round.

---

## 0. Ground rules (non-negotiable)

**Repo and environment**
- Repo `daily-lab/` (GitHub `mathewbudnik/off-the-deep-end`, PRIVATE), branch **`v2/stage-1`**, head `ae52a6d` at the time of writing. Work on this branch or on a branch cut from it.
- Plain JS ES modules, Canvas 2D plus DOM overlays, no dependencies. Node v24.14.0:
  `export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"`

**Gates, which must stay green after every change**
- `node --test` (659 tests today).
- `node tools/verify_build.mjs`: the unit suite plus a 10-seed bot benchmark where 10/10 runs reach tier 3+.
- `tests/balance.test.js` holds the balance targets:
  - synergy-strategy clears 15–30%, median clear fight time 180–210 s;
  - random clears 2–15%, random floor-1 deaths under 10%.
  - Retune enemy hp (`hpMult` in `src/waves.js`) or `BOSS_HP_MULT` (`src/world.js`) to stay in range. Never loosen a bound to pass.

**Determinism**
- The sim is seeded and deterministic: `rngFor(seedKey, label)`, `mulberry`, `hash` in `src/rng.js`.
- No `Math.random` or `Date` in sim files. Render randomness is seeded too.
- Everyone plays the same daily seed. Fairness matters.

**Git**
- Stage explicit paths only. Never `git add -A`, `git add .` or `commit -a`, because other agents keep uncommitted files in the tree.
- **Never stage `assets/`** (Gemini's) or **`docs/agent-handoff.md`** (shared log) unless that work is yours.
- Never force-push.
- Push only with Mathew's OK and only as `mathewbudnik` (`gh auth token -u mathewbudnik`). Never use the university account `mBudnikUH`.

**Art, Gemini and emojis**
- Gemini writes `assets/` and never runs git. Coordinate through `docs/agent-handoff.md`: add a dated entry with **Did / Next / Need from Gemini**.
- Commit Gemini's asset drops only after Gemini logs them as final. The current art requests are in `docs/2026-10-27-art-brief-round-2.md`.
- **No emojis anywhere in the game.** Mathew is firm on this. Use sprites, or plain code-drawn shapes until sprites land.

**Working with Mathew**
- Mathew wants **specific questions, not assumptions**.
- Workflow:
  1. Design in conversation.
  2. Write a short design doc under `docs/` and get his approval.
  3. Write a plan.
  4. Build with tests.
  5. Mathew playtests on his phone.
- He reviews by playing, so ship playable increments.

## 1. What the game is (current state)

Daily Lab is a daily-seeded, about 3-minute mobile roguelike ("Into the Deep"):
- **Run shape:** the mint containment-suit diver fights mutants in a flooded station. There are 5 floors of 25 s, then the final boss (floor 6), with optional endless after.
- **Movement:** you steer with a touch stick and dash with a second touch.
- **Shooting:** darts auto-fire straight at the nearest enemy, so the skill is kiting.

**Systems and files**

| Area | Where | Notes |
|---|---|---|
| Run state machine | `src/game.js` | briefing → lab (opening 3-card reel) → fight ⇄ reel / pick → finalChoice → reward → endless → result |
| Sim | `src/world.js` | `update(world, dt, input)`. `world.state` is "fight", "cue", "pick", "tierClear", "dead" and so on. **Cues** (floor card 2 s, event card 0.5 s, clear breather 1.5 s) freeze the fight clock. |
| Floors and waves | `src/waves.js` | phases: open 0–5 s (spawn ×0.6), build 5–19 s (×0.8→1.3), surge 19–25 s (×2.6). `tierPlan`, `ENEMY_TYPES` (swarmer, runner, lunger, marked, boss). |
| Hearts | `world.js` | 5 integer hearts, cap 10. Any hit costs 1 (the boss touch costs 2), followed by `HURT_IFRAMES` 1.0 s. On-kill heals share an 8 s cooldown (`KILL_HEAL_GAP`, `src/combat.js`). |
| Augments | `src/augments.js` | 44 augments. Kinds: stat, cond, kill, hit, dash and others. Rarity: common, rare, prismatic, mythic. Levels 1–3. |
| Reactions | `src/reactions.js` | hand-authored **pairs** of augments that unlock a named effect (e.g. BLOOD OPERA = fountain-fangs + immortal-meat-pact → lifeNova). Reaction hits are capped at 50% of a non-boss's max hp. |
| Elements and boss layers | `src/elements.js`, `src/bosses.js` | elements: plasma, radiation, nanites, gravity, cryo, kinetic. The boss has 3 layers (plating, barrier, flesh, swarm). Owning a strong element gives ×1.5 on a layer, otherwise ×0.5. |
| Offers | `src/offers.js` | seeded by day plus picks, with a hidden synergy lean and a hidden counter guarantee on reels 1–3. |
| Pick UI | `src/ui/lab.js` | 3-card slot reel. Each card shows its effect line and element tag, with a build strip below. **Combo glow and boss-counter marks were removed on purpose** (see §2). |
| Events | `src/challenges.js` | one per floor on floors 2–5, mid-floor only. Card, tracker, then a DONE or MISSED stamp. |
| Render | `src/render/*` | follow camera; depth darkness per floor (`depth.js`); hit flash, knockback, goo bursts and stains; hearts HUD; element-coloured damage numbers. |
| Result | `src/ui/result.js`, `src/ui/web.js` | autopsy, share text, synergy web. |
| Bot harness | `src/harness.js` | `simulateRun` with strategies synergy, firstCard and random. Used by the balance tests. |
| Design history | `docs/` | `2026-10-27-daily-lab-fast-loop-design.md`, `2026-10-27-daily-lab-playtest-fixes-design.md`, `art-spec.md` |

To play locally, serve `daily-lab/` with no caching (the session root has `tools/nocache_server.py` on port 8766) and open `/daily-lab/?sim&fresh`. `?dev` gives the dev kit.

## 2. Mathew's latest playtest: what he wants (his words, condensed)

**What works:** the camera, the floor rhythm, and "it feels a lot better". Damage numbers look cool (they were shrunk this round).

**What's wrong, and the ask:**
1. **The item system should feel like Binding of Isaac.** "Everything kind of has the ability to react with each other. Some things should apply and synergize, some can be really strong, some not that strong, but basically everything should be able to be combined with everything." He wants **no paths that guide the player**: "the game specifically tells you what augments synergize… one option is just clearly better because it says it synergizes, it says it goes against the boss. I don't want to make the path clear." Builds must **amplify the game**: "at the end of the game you're still shooting the same basic boring projectile. The projectile should change."
2. **Healing was too strong.** Blood Opera made him "almost invincible". An 8 s cooldown went in this round, so recheck after the item rework.
3. **Enemies need variety and life.** "Some enemies should shoot and have projectiles… we need more variety in how enemies attack, maybe some bullets to dodge." Take ideas from the **octopus prototype** (branch `prototype/off-the-deep-end`, `deep-end-daily.html`): its enemies shot, and there was a laser attack. Enemies "slide on the floor" and "blend in with the floor". The movement art is Gemini's job; behaviour and readability in code are yours.
4. **The final boss is underwhelming.**
   - "The three health bars are boring grey and don't correspond with the elemental patterns."
   - "Weird geometry objects floating in front of the boss; not obvious it's a shield."
   - "The boss just kind of floats with you."
5. **Weapons.** "The ability to get different weapons might be nice. The pistol doesn't fit the character." The diver must **visibly hold** the weapon (Gemini is drawing the rig; see the art brief §1).
6. **Boss hint (done this round).** Show only on the briefing: a grey "?" box plus "WEAK TO" element circles, and no further guidance during the run.
7. **No emojis anywhere.**
8. **Follow proven genre principles.** "There are consistent principles across these games that are done well… we need to make sure we're incorporating them." §3 collects them with sources.

## 3. Research: principles from games that do this well

These are the patterns that hold across Binding of Isaac, Enter the Gungeon, Hades, Vampire Survivors, Risk of Rain 2 and Brotato. Sources are at the end of this section.

### 3.1 Items and synergy (for work order 1)

1. **Synergy comes from a shared pipeline, not a pair list.** In Isaac, most items don't name a partner. Each one modifies the same tear: its count, shape, path, size, on-hit status or what it is replaced with. Any two modifiers therefore compose automatically. Examples:
   - Tammy's Head fires a ring of tears that keep your range, speed and status effects, and with Brimstone it fires lasers in every direction.
   - Mom's Knife with Brimstone throws a barrage of knives.
   - Lump of Coal (damage grows with distance) plus Tiny Planet (orbiting tears) works because orbiting tears travel far.

   This is the architecture Mathew is asking for: **every item is a modifier on the projectile, or on its hit, kill or movement, and the engine combines them.**
2. **Clear stacking and override rules.** Isaac documents an order of operations. For example, Haemolacria's fire-delay change applies after additive fire-rate modifiers and before multipliers above 1, and Mom's Knife overrides Haemolacria. Write the rules down: which modifiers stack additively, which multiply, and which "tear replacers" override others (laser > knife > burst > normal).
3. **Hand-authored "breakthrough" combos sit on top, rare and hidden.** Hades duo boons, Gungeon's named synergies and Vampire Survivors evolutions are special results for specific pairs.
   - In Hades and Vampire Survivors they're discoverable but not pushed at you during the pick.
   - In Gungeon a pair is only flagged after you own both.
   - For us: keep a few named breakthroughs, but **never label them on the pick card**. Announce the name when it first fires (the existing first-reaction banner), and record it on the result screen and the synergy web.
4. **Items change how a run plays, not just numbers.** Most guides on item design argue this, and Isaac's best items prove it: they change the shot's *verb* (lasers, orbit, boomerang, split, homing, explode).
   - Keep flat stat items, but make them the minority, and let them amplify the verbs.
5. **Every strong thing has a cost** (the "orthogonality" idea):
   - good items carry a drawback, and weak items have niche uses;
   - glass-cannon effects, slower but bigger shots, homing but lower damage.

   This is also how combos can be "really strong or not that strong" without a list: a laser plus a split might be great, while bounce plus a short range might be meh.
6. **Visible power growth.** Isaac's tears change colour, size and shape with your items, and Vampire Survivors evolutions change the weapon's look entirely. Make the projectile's sprite, colour, size, trail and count come from the build, so a late-run shot looks nothing like the first one.
7. **Guard runaway chains with proc coefficients** (Risk of Rain 2). Each source of damage carries a coefficient that scales its chance to trigger on-hit effects, and chained hits trigger at a reduced rate or not at all. This stops "everything dies off-screen in a chain" (Mathew's complaint) without killing the fun. A 50% cap per reaction hit is in place as a stopgap.
8. **Healing is the most dangerous stat in an auto-shooter.** Gate it with a cooldown, a cap, or a cost (Isaac's soul and red heart economy, Hades' rare healing). The 8 s shared cooldown is the current gate.

### 3.2 Enemies (for work order 2)

1. **One verb per enemy type, readable by silhouette.** Gungeon's Bullet Kin family varies one behaviour at a time:
   - Bandana Kin rapid-fire;
   - Veteran Kin leads its shots ahead of you;
   - Cardinal Kin fires a 5-bullet homing cluster;
   - Shroomer fires a V of two bullets;
   - Mutant Kin spits a cone of poison creep;
   - Fallen Kin leaves fire on death.
2. **Telegraph before damage, on several channels.** A wind-up animation, a charge-up glow or particles, and a sound before every shot. A laser shows its line before it fires. The challenge should come from overlapping, clearly shown threats, never from not knowing what an enemy is doing. Our art rule already has danger yellow for wind-ups and enemy shots only.
3. **Enemy bullets must never look like player bullets.** Playtests repeatedly flag this. Use different shapes and colours: player shots in mint and the element colour, enemy shots in danger yellow.
4. **Introduce one new enemy idea at a time.** For example, floor 2 adds the spitter and floor 3 adds the laser eel. Mix them later.
5. **Small hitboxes, fair overlap.** Dodge Roll shrank player and bullet hitboxes so near-misses feel good, using a circle collider at the centre. The dash's 0.3 s invulnerability is our dodge roll.

### 3.3 Bosses (for work order 3)

1. **The boss teaches its own pattern:**
   - a few distinct attacks, each with a wind-up that reads on first viewing;
   - patterns ramp in **density or speed, not randomness**, across phases.
2. **Each phase is visibly different.** In our case each layer gets its own look (Gemini's overlays) and its own **colour tied to the element that breaks it**. The layer HP bar uses that element's colour.
3. **The boss holds its own space.** It should move with intent: positions, dashes, retreats. It shouldn't drift after the player at a constant speed.
4. **Phase breaks are moments.** The existing 0.15 s freeze plus a swarmer burst, then the next layer's look and attack set.
5. **Make AoEs readable.** Hades II gets criticised for telegraphs that sit apart from the boss's body, so keep telegraphs anchored on the boss and on its bullets.

### 3.4 Weapons (for work order 4)

1. **The weapon sets the base verb, and items modify it.** In Gungeon each gun is its own behaviour. In Isaac the tear is the base and items transform it. For us, the weapon defines the base projectile (spear, bubble, rivet, spray), and every item modifier applies on top. That keeps everything combinable.
2. **The weapon reads as held and recoils.** It sits in the hands, rotates to the aim, kicks back and flashes at the muzzle.

**Sources:**
- Isaac wiki:
  - [Tammy's Head](https://bindingofisaacrebirth.wiki.gg/wiki/Tammy's%20Head)
  - [Mom's Knife](https://bindingofisaacrebirth.wiki.gg/wiki/Mom's%20Knife)
  - [Haemolacria](https://bindingofisaacrebirth.wiki.gg/wiki/Haemolacria)
  - [Explosivo](https://bindingofisaacrebirth.fandom.com/wiki/Explosivo)
  - [synergy examples](https://blogofgames.com/?p=146)
- Item design:
  - [Roguelike Item Orthogonality](https://www.gamedeveloper.com/design/roguelike-item-orthogonality)
  - [Roguelike item and monster design revisited](https://www.gamedeveloper.com/design/roguelike-item-and-monster-design-revisited)
  - [How to design a roguelike item and synergy system](https://bugnet.io/blog/how-to-design-a-roguelike-item-and-synergy-system)
- Vampire Survivors evolutions: [PC Gamer](https://pcgamer.com/vampire-survivors-evolve-weapons-evolutions-guide)
- Hades boon iteration: [GamesRadar](https://www.gamesradar.com/games/hades/hades-2-lead-says-the-best-boons-from-early-access-werent-killed-just-reskinned-we-think-its-important-not-to-be-too-precious-about-these-things)
- Gungeon:
  - [Q&A: the guns and dungeons of Enter the Gungeon](https://www.gamedeveloper.com/design/q-a-the-guns-and-dungeons-of-i-enter-the-gungeon-i-)
  - [Exit the Gungeon hitboxes](https://www.gamedeveloper.com/design/building-i-enter-the-gungeon-i-s-dungeon-climbing-spin-off-i-exit-the-gungeon-i-)
  - [Bullet Kin variants](https://enterthegungeon.wiki.gg/wiki/Bullet_Kin)
- Telegraphing: [Enemy attacks and telegraphing](https://gamedeveloper.com/design/enemy-attacks-and-telegraphing)
- Bosses:
  - [Boss phases: readable, learnable, beatable](https://molbv.github.io/blog/2025-07-08-boss-phases.html)
  - [How to design a boss that teaches its own pattern](https://bugnet.io/blog/how-to-design-a-boss-that-teaches-its-own-pattern)
  - [Hades II has a legibility problem](https://nex-3.com/blog/hades-ii-has-a-legibility-problem/)
- Risk of Rain 2 proc coefficients: Claude's genre knowledge, not a source fetched this round. Verify before relying on exact numbers.

## 4. Work orders, in Mathew's preferred order

Each work order goes through the same loop: a short design doc, Mathew's approval, a plan, the build, tests, and a playtest. The decisions listed as **decided** are already Mathew's. The **open questions** are his to answer, so ask him one at a time and don't assume.

### WO1: Isaac-style item system (biggest; do first)

**Goal:** any augment combines with any other through one projectile pipeline. Builds visibly transform the shot. Nothing on the pick screen tells you what's "best".

**Decided:**
- No synergy or counter signposting on pick cards. They keep only the item's own effect line, its element tag and the build strip.
- Builds must change how the projectile looks and behaves by the late game.
- Some combos are strong, some weak, and everything combines.
- Stay a fair daily: same seed, same offers.

**Suggested architecture (Claude's call, so propose it to Mathew):**
- **A `Shot` record** built each fire from the weapon's base plus every owned augment's modifiers, applied in a fixed, documented order (see the sketch below).
- **Modifier families:**

  | Family | Examples |
  |---|---|
  | Count | multishot, spread |
  | Path | straight, wave, orbit, boomerang, homing |
  | Body | dart, laser, beam, bubble, spear |
  | Size and speed | — |
  | Pierce, bounce, split on hit | — |
  | On-hit status | the element |
  | On-kill | explode, heal (gated), spawn helper |
  | Movement and dash | — |
  | Stat | the minority |

- **Combining rules:**
  - Each family has an explicit rule: additive, multiplicative, or override with a priority. Body is an override: laser > spear > bubble > dart.
  - Every pair combines without per-pair code.
- **Visuals come from the record:** colour (the dominant element), size, trail, sprite (the body family) and count. The late-run shot looks transformed.
- **Proc coefficients** on secondary damage (chains, explosions, reactions), so on-hit effects can't chain forever. This replaces the blunt 50% cap.
- **Breakthroughs:** keep a small set of named special results (today's `REACTIONS` list could become these). They're never shown on cards. Announce one when it first fires, and log it on the result screen and web.
- **Rework the 44 augments into modifier data.** Some get reworded to fit a family. The icons for all of them are committed (Gemini drop, commit a4070a0). Keep ids where possible, because icons and sprites are keyed by id.
- **Offers:** remove or reduce the hidden synergy lean? **Ask Mathew** (see below). Keep the hidden counter guarantee, because the boss stays winnable.
- **Balance:** use the harness strategies. Heal gating stays. Hit the targets in §0.

```
weapon base → count → path → body (override) → size/speed → pierce/bounce/split → on-hit status → visuals
```

**Open questions for Mathew:**
1. Should offers still lean (invisibly) toward items that combine with what you own, or be fully random within the daily seed?
2. Are named breakthroughs announced when they first fire (a banner), or kept silent until the result screen?
3. Are there drawbacks on strong items (Isaac-style trade-offs), yes or no?
4. Roughly how many items is the target: keep 44, or cut to a tighter 30 with more verbs?

**Acceptance:**
- Any two augments produce a working combined shot. Add a test that fires every pair through the pipeline with no throws and no NaN, and a deterministic snapshot for a few pairs.
- The late-run projectile differs visibly from the first one.
- No synergy hints in the pick UI.
- Gates green and balance in range.

### WO2: Enemy variety and readability

**Goal:** enemies attack in different ways. Some shoot, there are bullets to dodge, and a laser. They read clearly against the floor.

**Decided:**
- Ranged enemies and a laser, borrowing from the octopus prototype.
- Danger yellow only on wind-ups and enemy shots.
- Enemies must not blend into the floor.

**Suggested set (concepts requested from Gemini; behaviour is yours):**
- **Glob spitter:** a slow aimed shot after a 0.5 s glow.
- **Laser eel:** a thin aim line for 0.8 s, then a beam.
- **Mine-layer:** drops mines that arm, then pop.
- **Burst polyp:** stands still and fires a radial ring of 8 bullets on a timer.

Introduce one per floor from floor 2. Enemy bullets get their own sprite (`shot_enemy` is committed) and their own pool, and are cleared at floor end.

**Readability in code until the art lands:**
- a darker floor-contrast ring or shadow under enemies;
- the existing hit flash and squash;
- a rim outline on deep floors (`depth.js` already outlines when `dark >= 0.45`).

**Open questions for Mathew:**
1. Which 2–4 enemy types first?
2. Should enemy bullets be dashable through (with i-frames) or must they be dodged?
3. How hard should floor 2 feel compared with today?

**Acceptance:**
- Every ranged attack has a wind-up of at least 0.4 s with a visible telegraph.
- No enemy shot looks like a player shot.
- Tests for the patterns and their determinism.
- Balance in range.

### WO3: Boss rework

**Goal:** the final fight is a highlight.

**Decided:**
- The layer bars are coloured by the element that breaks each layer. The palette is `ELEMENT_COLOUR`. Today `draw.js` draws them grey.
- Drop the floating geometry, and use Gemini's layer overlays when they land: plating plates, a barrier bubble, orbiting swarm mites.
- The boss moves with intent instead of drifting after the player.

**Suggested:**
- 2–3 attacks per layer, each telegraphed (a ring burst, an aimed volley, a charge with a floor line), getting denser each layer.
- The layer break is a set piece: a freeze, a shatter animation, then a new attack set.
- The boss is anchored to the arena centre or patrol points.

**Open questions for Mathew:**
1. Should the boss summon adds, or fight alone?
2. How long should the boss fight be? It's about 40–60 s today; confirm the target.

**Acceptance:**
- The layer bars show element colours.
- No unexplained floating shapes.
- Each layer has a distinct look and attack set.
- The bot median clear stays at 180–210 s total.

### WO4: Weapons and the held weapon

**Blocked on Gemini's art** (rig, grip and pivot anchors, weapon concepts). Read art brief §1 and §3.

**Plan:**
- Swap the floating dartgun overlay in `src/render/hero.js` for a weapon layer that rotates around the per-frame `grip` anchor, with hands drawn on the weapon sprite, recoil, and a muzzle flash at `muzzle`.
- Weapon choice: does a weapon come from the opening reel, a rare pod, or the boss reward? **Ask Mathew.**
- Each weapon defines the WO1 base projectile.

### WO5: Remove every emoji

Emoji glyphs remain in:
- `src/augments.js`: the per-augment `icon` field, used as a fallback;
- `src/elements.js`: element glyphs;
- `src/ui/result.js`: the share text (🤿 🏆 🟩 🔬);
- `src/ui/web.js`;
- `src/render/draw.js` `REWARD_ICON` and the event glyphs;
- `src/main.js` (♪ ✕).

**Steps:**
- Replace each one with a sprite where one exists, otherwise a code-drawn shape.
- The share text needs a no-emoji design. Ask Mathew whether plain text and ASCII blocks are fine.
- Add a test that scans `src/` for emoji code points and fails if it finds any.
- Gemini's augment icons are committed (a4070a0). Gemini is still drawing the element, layer, event, reward and UI icons and the unknown-boss crate (art brief §6).

## 4b. Gun of the Day (Gemini's log, needs Mathew's confirmation)

Gemini's 2026-10-27 21:45 entry in `docs/agent-handoff.md` says Mathew approved a **Gun of the Day** system: one issued weapon per daily seed (`day.weapon` in `src/daily.js`). The specs it gives:

| Weapon | Rate | Damage | Speed | Extra |
|---|---|---|---|---|
| Heavy Plasma Pistol | 1.6/s | 24 | 360 u/s | — |
| Rapid Plasma Rifle | 5.5/s | 6 | 560 u/s | — |
| Trench Shotgun | 1.1/s | 7 × 6 pellets | — | 40° cone, falloff past 140 u |

The specs are in `into_the_deep_master_gdd.md`. **Confirm with Mathew before building:** it overlaps WO4's open question about where weapons come from. When the sprites land they will be `hero/hero_weapon_{pistol,rifle,shotgun}` and `hero/shot_{pistol,rifle,shotgun}`. They weren't in the tree at commit a4070a0.

## 5. Known issues and follow-ups (from the reviews)

**Balance**
- Every hit costs a flat heart, so enemy damage scaling (`dmgMult`, endless pressure) no longer matters. Late endless may feel flat; add speed or count pressure instead.
- The boss floor accounts for about half of all bot deaths. Watch it after WO3.
- The balance test's median clear sits near the middle of its range today. Any sim change can move it.

**Render polish**
- The surge pulse also draws when `countdownFrac` is null.
- The hurt thump can be throttled by a hit sound 1–3 frames earlier.
- The stain tint is browser-only and has no test.

**Visual checks still owed on a real phone**
- Darkness on floors 5 and 6.
- The build strip's height on a late-run reel at 360×640.
- The new briefing "WEAK TO" row.

**Harness**
- The bot (`src/harness.js`) kites and dashes. It will need to dodge enemy bullets once WO2 lands, or the balance numbers will collapse. Budget for it.

## 6. Publishing for Mathew's playtests

Claude has been publishing the build as a claude.ai artifact (Mathew's v2 link). If you can't publish there, give Mathew a local run command or a static build folder he can host. Ask him which he prefers.

The artifact host won't serve `.m4a`, so the publish copy renames `audio/theme.m4a` to `.mp4` and patches `src/main.js` and `src/audio.js` in the copy only.

# Daily Lab — Playtest Fixes Design (fast loop, round 2)

Status: draft for Mathew's approval · 2026-10-27 · branch `v2/stage-1`
Builds on: `docs/2026-10-27-daily-lab-fast-loop-design.md` (the fast loop). Everything there stands unless this doc changes it.

## 1. Why

Mathew played the published fast-loop build (artifact version 4) on his phone. What worked: the augments and the coloured damage numbers. What didn't:

1. **No rhythm.** Floors "come out of nowhere". The chaos reads as unorganized, and nothing explains what is going on.
2. **Aiming is hard.** Darts fire along the swim direction, so turning to shoot something behind you means running into it.
3. **Hits feel empty.** Shooting an enemy shows a number and nothing else.
4. **Getting hit feels like nothing.** A 100-point bar loses a sliver per touch. He liked the prototype's pixel hearts.
5. **The reel screen is plain** and doesn't explain the cards.

What success looks like: the game still feels fast, but every floor has a readable shape (start, build, surge, breather). You always know what an event wants from you. Hitting things and being hit both feel physical.

## 2. Goals, non-goals, anti-goals

**Goals:** the six changes in §3–§8.

**Non-goals (not in this round):**
- The hero visibly holding and using items (fast-loop design §15, still parked).
- New augments, new enemy types, or changes to offer seeding or the no-gold economy.
- Any change to run length targets. A clean run stays about 3 to 3½ minutes.
- New art from Gemini as a blocker. Everything here must work with code-drawn effects and the existing assets. Gemini art can upgrade it later.

**Anti-goals (a failure even if it works):**
- Darkness on deep floors that hides enemies or bullets.
- Explanation that turns into walls of text. Goals are 5 words or fewer, and card effects are one line.
- Pauses that kill the pace. Mid-fight pauses (event card, hit freeze) stay at half a second or less. Only picks and the floor card stop the action longer.
- More simultaneous things on screen than the current build has.

## 3. Aiming — back to nearest-enemy (Mathew decided)

- Darts fire automatically at the **nearest living enemy**, in any direction, at the current fire rate. Kiting is the skill.
- Each dart flies **straight** at where its target was when it was fired. There is no homing and no curving, so fast enemies can sidestep.
- With no living enemy, the hero holds fire (same as now).
- The hero sprite faces the current target. The "backpedaling" pose stays as it is today.
- Remove the swim-direction cone (`AIM_CONE_COS`, `coneTarget`, the ±25° magnetism). Helpers and clones keep shooting the nearest enemy, as they do now.
- **Project notes change:** non-negotiable #3, "Directional Skill-Shot Firing (Paradigm 2)", in both `CLAUDE.md` files is replaced by "Darts auto-fire straight at the nearest enemy; skill is movement (Mathew, 2026-10-27 playtest)". The same goes for the matching task in `docs/CLAUDE-GAMEPLAY-REWORK-HANDOFF.md`.

## 4. Floor rhythm (Mathew approved the shape)

Every regular floor (1–5) runs the same readable arc. Floors stay 25 s of fight time.

| Beat | When | What happens |
|---|---|---|
| **Floor card** | before fight time starts | The screen dims. A big "FLOOR N" card shows a 3-2-1 count and today's threat icon (the boss strain's small portrait). No spawns, and the floor timer does not run. About 2 s. The depth colour change (§5) happens behind this card. |
| **Open** | 0–5 s | The opening pack, then a low spawn rate. No events. |
| **Build** | 5–19 s | Spawns ramp up. This is the **only** window where an event may start, and each gets a warning a beat before it (§7). Pods may land here too. |
| **Surge** | last 6 s (19–25 s) | Spawn rate doubles (the existing `SURGE_SECONDS`). A "HOLD ON!" stamp at the start, plus a slow red pulse on the screen edges for the whole surge. No new events or pods. |
| **Breather** | at 25 s | Every enemy left pops in a quick chain of goo bursts. Time slows for about 0.5 s, "FLOOR CLEAR" stamps in, then the reel opens. The whole beat is about 1.5 s. |

- A **countdown bar** at the top of the screen is always visible during a floor. It turns red in the surge.
- **The boss floor (6):** the card reads "BOSS" with the boss portrait large, and there is no surge or breather. The boss fight runs as today.
- **Endless:** keeps today's rolling tiers. Each new tier gets a short "TIER N" stamp, not the full card.
- **This reverses a fast-loop ruling.** "Events may run into the surge" is overturned: an event must start in the build window and end by the surge.
- **Events per floor:** with one 14-second build window, regular floors get **at most one event** (floors 2–5). Floor 1 has none. Event durations are capped so the event fits the window.
- The current "GO" stamp is replaced by the floor card.

## 5. Depth — each floor gets darker (Mathew decided)

- **Floor 1:** bright, lit station water.
- **Floors 2–4:** progressively murkier. A blue-green tint deepens, the ambient light drops, and the station lights flicker.
- **Floor 5:** dark, with a soft light circle around the diver.
- **Boss floor:** near-black. Light comes only from the diver's suit glow and the mutants' own colours.
- **Endless:** stays at boss-floor darkness.
- The change happens behind the floor card, so the darker water itself tells you that you went deeper.
- **Readability guard:** enemies, darts, pods, damage numbers and the HUD are always drawn above the darkness layer, with an outline or glow so they stay clear. Mutants stay vivid and cool-coloured (art spec: never warm).

## 6. Hit feel

### 6a. Hitting enemies (Mathew approved)

- **Every hit:**
  - the enemy flashes white for about 1 frame (~50 ms);
  - it gets knocked back noticeably more than today's 4 units;
  - it squashes and stretches for about 0.1 s.
- **Every kill:**
  - a goo burst in the enemy's own colour;
  - a goo stain on the floor that fades over a few seconds (capped count).
- **Crits and big kills (elites, boss layers):** a tiny freeze and a small screen shake. These stay within the existing freeze budget in `render/feel.js`.
- **Sound:** short punchy sounds for a hit, a kill pop and a crit, with per-frame limits so they never stack into noise.

### 6b. Getting hit — pixel hearts (Mathew decided)

- A **5-heart** health system replaces the 100-point bar. HUD: pixel hearts in the style of the prototype (`prototype/off-the-deep-end:deep-end-daily.html`, the `HEART` cells).
- **Any hit takes exactly one heart.** That covers touch, lunge and enemy shot. The **boss's** touch takes two. Today's continuous touch damage becomes discrete hits.
- **After a hit:**
  - about **1.0 s of invulnerability**, tunable between 0.5 and 1.5 s by balance, shown by the diver blinking;
  - the dash's own 0.3 s invulnerability stays.
- **Each hit is a moment:**
  - the diver flashes red;
  - a short freeze of about 60–80 ms;
  - a thump sound;
  - the lost heart cracks and flies off the HUD;
  - a small push away from the attacker.
  - No screen shake on player hits.
- **On the last heart:** it beats, and the screen edges pulse red like the prototype's heartbeat.
- **Converting the health rules:**
  - every max-health augment gives whole hearts: small ones +1, Ironclad Liver +2;
  - the cap is 10 hearts;
  - every heal restores whole hearts (event heal reward = 1, life-nova and helper heals = 1 each, endless resume = 2);
  - "at full health" conditions mean all hearts full.

## 7. Readable events (Mathew approved)

- **One event at a time, ever,** and only in the build window (§4).
- **Event card:** when an event starts, play pauses for about 0.5 s. A card shows a big icon, the goal in 5 words or fewer, and the reward icon. Examples: "KILL THE MARKED ONE", "STAND IN THE ZONE", "DON'T DASH", "DON'T GET HIT".
- **Goal tracker:** under the countdown bar while the event runs, with progress shown, for example "Zone 3/5s" or "Hunt: 1 left". An edge arrow points to the target when there is one (existing arrows).
- **The ending:** a green "DONE" stamp with the reward icon, or a grey "MISSED" stamp.
- **First-time hints:** the first time a player ever meets each kind of thing (a pod, each event type, an elite, a vent, the boss's layers), a one-line tip shows once. It is remembered on the device and never shown again.

## 8. The reel screen explains itself (Mathew approved)

Today the cards show only icon, name, element dot and level. The description is in a hover tooltip that phones never show. Each card now shows, always visible:

- **The effect** in one plain line with real numbers, for example "+30% fire damage" or "Darts split in 3". It is level-aware ("Lv1→Lv2: +30% → +48%").
- **The element tag:** icon plus name.
- **A combo glow:** if the card completes or advances a reaction with something owned, the card glows and says "⚡ Combos with Jet Heels → Storm Dash".
- **A boss-counter mark:** a small boss portrait on any card that counters today's boss.
- **A build strip** along the bottom of the reel screen with the icons and levels of everything owned so far.

The spinning-reel reveal, the sounds and the 1-tap pick stay as they are. The cards must still fit a phone in portrait.

## 9. Constraints

- The simulation stays deterministic: aiming, hearts, invulnerability, phases, the floor card pause and event caps live in the sim using only seeded randomness. Visuals (flash, goo, darkness, stamps, hints) live in render/UI and use seeded or render-only randomness.
- Gates stay: `node --test` all green, and `node tools/verify_build.mjs` 10/10 reaching tier 3+.
- Hearts change the balance completely. A retune pass is part of this work. Bot targets stay about where they are now: combo-focused around 20% clears, a clean run around 3 to 3½ minutes.
- Push only via `mathewbudnik`, no force-push, stage explicit paths only. Gemini owns `assets/`.

## 10. Builder-check rulings (Claude's calls, for Mathew to check)

**Hearts:**
- Hearts are whole numbers in the sim. `player.hp` becomes an integer heart count, and nothing is ever fractional.
- Max hearts:
  - you start with 5, and the cap is 10;
  - level-ups no longer add health;
  - small health augments (Beefcake Gland, Spare Guts and similar) give +1;
  - Ironclad Liver gives +2;
  - Immortal Meat Pact gives +3.
- **Heal-on-kill items** (Loot Goblin, Gut Snack, Fountain Fangs) and drain heals (Nanites) restore 1 heart every N kills or procs. N is set per item in the retune (roughly: the stronger the item today, the smaller N). A heal never goes above max.
- **Conditions:**
  - "below 50% health" (Desperado Dose) means 2 hearts or fewer;
  - "at full health" (Glass Cannon Heart) means every heart full.
- **What a hit costs:**
  - any touch, lunge or enemy shot costs exactly 1 heart, whatever the enemy, elite or tier;
  - the boss's touch costs 2;
  - enemy damage numbers and tier/elite damage scaling stop mattering for the player, so difficulty comes from enemy count, speed and hp;
  - vents and zones never hurt;
  - nothing does damage over time to the player;
  - every heart lost starts the invulnerability window, so at most one heart is lost per window.

**Event and pod timing:**
- Event durations are capped at 12 s.
- An event starts no earlier than 5 s into the floor and must end by 19 s.
- The 0.5 s event card is a game-level pause, like a pod pick. It does not count as fight time.
- Pods land only in the build window, 5–19 s.

**Where the pauses live:**
- The floor card, event card and breather are presentation-level states in `game.js`/`main.js`, like the reel. The sim's floor clock only counts fight time.
- The headless harness and `verify_build.mjs` skip these pauses.
- The 3 to 3½ minute target is fight time. Real time adds about 20 s of cards and breathers.
- The breather's goo chain is visual, played over the cleared field. Its pops give no kills, xp or heals.

**Aim:**
- "Nearest" means centre-to-centre distance to any living enemy, including the boss and the swarmers its layer breaks spawn. Pods are not enemies.
- Helpers and clones keep their current rules.

**Other screens and floors:**
- **First-time hints:** stored in `localStorage` through `src/storage.js`, wrapped in try/catch. If storage is unavailable, hints just show again. They survive republishes to the same link.
- **Endless:** keeps its rolling tiers with a short "TIER N" stamp, the countdown bar (showing the tier's time), boss-floor darkness and no surge. Events there follow the one-at-a-time and card rules.
- **Boss floor:** no events and no pods, as today.

## 11. Left to the builder

- Exact timings and sizes: floor card length within about 2 s, knockback distance, squash amounts, goo stain cap and fade, breather chain speed.
- How the darkness is drawn (overlay plus light circle is fine) and the exact per-floor tint values, within §5's guard.
- Card layout on the reel (three stacked wide cards in portrait is fine), and the exact wording of each card's one-line effect, generated from augment data.
- Sound design for the new sounds, using the existing WebAudio style in `src/audio.js`.
- Which existing heal sources round to which heart counts, within §6b's rules.

# Art brief: new items, pods, boss movement and challenges (for Gemini)

Status: requested by Mathew 2026-11-08 · Claude writes, Gemini draws, Mathew approves.

The binding rules still apply: `docs/art-spec.md`, `docs/ART-GUARDRAILS.md` and `docs/ART-HOOKS.md`. In short:
- 2 art px per world unit, unless a row says **at 2×**. At 2×, the sheet is authored at 1 art px per unit and drawn twice as large.
- Alpha is exactly 0 or 255.
- Every character and object has a 1 px `#0B0A1F` outline.
- Player effects are mint or warm. Mutants are cool.
- Danger yellow `#F4E04D` is only for enemy wind-ups and enemy shots.
- No emojis and no text in sprites.

Delivery is unchanged: files go in `daily-lab/assets/`, entries in `assets/manifest.json`, a log in `docs/agent-handoff.md`, and no git.

## Why

Mathew and a friend playtested on 2026-11-08. Three art problems came out of it:
- **Pods blend in with enemy tells.** They have a new signal colour: **pod green `#33FF66`** (deep shade `#0E7A34`), which is the one exception to "warm = help".
- **Items mostly added damage.** Four new items now change *how you move to attack*, and none of them has art yet.
- **Challenges look basic.** The guard drone is a pink circle, and the canisters are pink rectangles.

The boss floor also changed. Bosses now fight alone, and between attacks they circle the diver, then hop the other way every 1.2–2.4 s.

**Each row says whether the art plugs in by itself** (the code already looks for that sheet name) **or needs Claude to wire it** (Claude adds the hook after your drop). Either way, missing art never breaks the game.

## Priority order

1. Pods (section 1)
2. The four new items (section 2)
3. The guard drone and canisters (section 4)
4. Boss strafe and hop (section 3)
5. The other challenges and the event icons (section 4)

## 1. Pods: bigger, brighter, green

Today's `hope/pod_closed` and `pod_breached` are 48×48, which is 24 units. That's smaller than the pod's 52-unit pickup circle, so it reads tiny. Redraw them **at 96×96 (48 units)**:
- **Shape:** a rugged supply capsule. Keep cream and peach hull panels.
- **Green:** add **pod green signal lamps** (two to four) and a green light strip or window. Green is the thing the eye catches.
- **Brightness:** the brightest object on the floor. Use a lighter rim on its top edge and a hard contact shadow under it.

| Sheet | Size | Frames | Notes | Hook |
|---|---|---|---|---|
| `hope/pod_fly` | 96×96 | 2 at 12 fps, looping | Crashing in: tilted, motion streaks, sparks off the hull | plugs in |
| `hope/pod_idle` | 96×96 | 4 at 6 fps, looping | Landed: the green lamps pulse, with a little steam | plugs in |
| `hope/pod_open` | 96×96 | 3 at 10 fps, looping | The diver is inside: lid cracked open, green light spilling out | plugs in |

Anchor at the centre. The code still draws:
- the green light column and the floor ripple under the pod;
- the countdown ring;
- the green sirens at the wall.

Keep the sprite's own glow inside the frame.

## 2. The four new items

Each item needs three things:
- an **icon**: 32×32, like the other `icons/icon_*`;
- a **hero piece**: the 64×64 slot sheet per art-spec §4.3, anchored on its slot;
- an **in-world effect**.

Today the cards show two-letter placeholders (SA, SW, BO, DS).

### Scald Aura (common) · slot `aura` · plasma orange `#FF8A1A`
A ring of scalding water around the diver. It damages enemies inside, so the player lets them come close.
- **`icons/icon_scald-aura`:** a boiling ring with steam.
- **`hero/piece_scald-aura`:** heat vents on the shoulders and collar, glowing orange.
- **`fx/scald_aura`:** 96×96 at 2×, 6 frames at 10 fps, looping. A shimmering heat ring about 46 units across the radius, with bubbles boiling up inside. Mostly transparent in the middle, so the diver stays readable. The code keeps a thin dashed edge at the true radius. **Needs wiring.**

### Slip Wake (rare) · slot `legs` · cryo cyan `#7FE6FF`
The path the diver swims stings enemies for 1.6 s, so the player circles packs.
- **`icons/icon_slip-wake`:** a curved cold streak behind a boot.
- **`hero/piece_slip-wake`:** frosted fins on the boots.
- **`fx/slip_wake`:** 64×64, 4 frames played over its 1.6 s life. A patch of icy water with frost crystals: bright at first, then breaking up. One is dropped every 18 units swum, so it must chain into a trail when several overlap. **Needs wiring.**

### Barnacle Orbit (rare) · slot `back` · nanite violet `#C06BFF`
Two barnacles circle the diver at 50 units and hit what they touch, so the player weaves through groups.
- **`icons/icon_barnacle-orbit`:** two barnacles on a circular path.
- **`hero/piece_barnacle-orbit`:** a barnacle cluster on the tank.
- **`fx/barnacle_orbiter`:** 32×32, 4 frames at 12 fps, looping. A spinning barnacle with a bright tip. **Needs wiring** (today: a violet dot).
- **`fx/barnacle_hit`:** 24×24, 4 frames at 20 fps, once. A shell-chip burst on the foe. **Needs wiring.**

### Deadeye Stance (prismatic) · slot `helmet` · mint and white
Standing still for 0.4 s turns every dart into a big piercing round, so the player stops, shoots, then moves.
- **`icons/icon_deadeye-stance`:** a scope reticle over a visor.
- **`hero/piece_deadeye-stance`:** a flip-down targeting monocle on the helmet.
- **`vfx/deadeye_ready`:** 64×64, 4 frames at 12 fps, looping, drawn on the diver while armed. Four reticle corners closing in, plus a white lens glint. **Needs wiring** (today: a pulsing white ring).
- **`hero/shot_heavy`:** 24×10, 2 frames at 16 fps, looping. A fat mint-white slug with a hard tracer. **Needs wiring** (today: the normal dart at 1.6×).

## 3. Boss strafe and hop

Every boss now moves sideways around the diver between attacks, then hops the other way. Two sheets per boss, at **the same frame size and anchor as that boss's `_idle`**:
- **`_move`:** 6 frames at 8 fps, looping. A sideways swim or crawl. Missing today for Dread Maw, Lens, Pyroclast, Vector and Rime Stalker (Warden and Amalgam have one).
- **`_hop`:** 3 frames at 12 fps, played once. A short burst sideways: a smear frame, bubbles kicked back, and the body leaning into the hop. New for all seven. **Needs wiring.**

| Boss | Frame | Hop feel |
|---|---|---|
| Warden (`boss_warden`) | 64×64 | Shield-first sidestep, boots skidding |
| Amalgam (`boss_amalgam`) | 160×160 | Tentacles slap the floor and fling the body |
| Lens (`boss_lens`) | 160×160 | Blinks sideways; facets streak |
| Dread Maw (`boss_dread_maw`) | 64×64 | Tail flick, the lure whipping behind |
| Pyroclast (`boss_pyroclast`) | 64×64 | Steam jet from one side pushes it |
| Vector (`boss_vector`) | 64×64 | Spider skitter, legs blurred |
| Rime Stalker (`boss_rime_stalker`) | 64×64 | Glides on a frost streak, cloak trailing |

No attack art changes. The attack tells (lanes, rings, cones) stay code-drawn in danger yellow, so they always match the real hit.

**Nice to have:** `fx/boss_call`, 96×96, 6 frames once. The boss summoning its pack when you break a layer, now the only time grunts join a boss fight. **Needs wiring.**

## 4. Challenges: make them feel like events

The 10 timed events run during floors 2–5. Several have no real art.

| Event | What happens | Today | Draw | Hook |
|---|---|---|---|---|
| **GUARD DRONE** (keepAway) | A station drone flies between 3 waypoints for 10 s; enemies go for it; it survives 3 hits | A pink circle with a gold rim. `hope/drone_vip` (32×32, 1 frame) exists but **isn't drawn** | A cute maintenance drone with a work light and a tool arm, in cream and peach with a green status lamp. **`hope/drone_vip`** 32×32, 4-frame hover at 8 fps · **`hope/drone_vip_hit`** 3 frames, sparks and a red lamp · **`hope/drone_vip_saved`** 6 frames once, a happy light flash as it zips off · **`hope/drone_vip_lost`** 6 frames once, sparks and falling parts | needs wiring |
| **GRAB ALL** (collector) | 4 canisters scattered; grab all within 10 s | Pink rectangles. `hope/canister` (24×32, 1 frame) exists but **isn't drawn** | **`hope/canister`** 24×32, 4-frame glow at 6 fps (a sample canister with a green fill light) · **`hope/canister_grab`** 32×32, 6 frames once (pops into a ring of light) | needs wiring |
| **HOLD ZONE** | Stand inside a 45-unit circle for 6 s | A peach dashed circle | **`hope/zone_emitter`** 48×48, 6 frames at 8 fps: a floor emitter or pressure plate at the centre, pulsing faster as the hold fills. The ring stays code-drawn so it matches the real size | needs wiring |
| **HUNT IT** | Kill the marked fleeing scientist | `mutants/marked_target_*` exists, with a code-drawn mark | **`fx/hunt_reticle`** 48×48, 4 frames at 8 fps: a peach target bracket that locks onto it | needs wiring |
| **ELITE!** | A big buffed swarmer or runner to kill | Three code-drawn triangles over its head | **`fx/elite_crown`** 24×16, 4 frames: a jagged bone crest in cool violet; a second variant **`fx/elite_crown_windup`** in danger yellow for its wind-up · **`fx/elite_aura`** 64×64, 6 frames, looping, under it: a cold violet haze | needs wiring |
| **VENT!** | A vent shoves and slows you for 8 s | `world/fx_vent_surge` (in art) | Fine as is | n/a |
| **NO DASH**, **UNTOUCHED**, **FRENZY**, **CLOSE CALL** | Rules with no object on the floor | Text only | Covered by the event icons below | needs wiring |

**Event icons for all 10:** `ui/event_<type>` at 32×32 (`holdZone`, `noDash`, `untouched`, `hunt`, `frenzy`, `collector`, `closeCall`, `keepAway`, `elite`, `vent`). They're shown big on the event card and small on the corner tag. Make them bold, readable at 16 px, warm or mint, no text. Ideas:
- `noDash`: a crossed-out boot jet
- `untouched`: an intact heart in a bubble
- `frenzy`: a skull with speed lines
- `closeCall`: two arrows nearly touching

**Reward icons:** `ui/reward_pick`, `ui/reward_heal` and `ui/reward_levelUp`, at 24×24, for the same card. **Needs wiring.**

## Checks before you log the drop

- `python3 tools/verify_art_guardrails.py` passes.
- Frame sizes match the manifest.
- Mark which files are final in your handoff entry. Claude then commits them, wires every "needs wiring" hook in one pass, and republishes for Mathew.

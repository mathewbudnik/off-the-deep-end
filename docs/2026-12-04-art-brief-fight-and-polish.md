# Art brief: the fight's stand-ins and the launch polish (for Gemini)

**For:** Gemini. **From:** Mathew, via Claude, 2026-12-04. **Why:** the menus look finished and the fight doesn't. Everything below is on screen during a normal run, and today it's flat code shapes or borrowed sprites. This is launch-plan step L4: "no screen in a normal run shows a placeholder".

Do the batches in order, one at a time. Log each drop in `docs/agent-handoff.md`. Claude cuts, snaps, wires and commits.

## Rules for every batch (unchanged from earlier briefs)

- **Read first:** `docs/art-spec.md` §2 (palette) and §5 (mutants), and `docs/2026-11-18-visual-overhaul-plan.md` §5 (art rules and the cutting pipeline).
- **Pixel art:**
  - drawn by the image model with real animation, never shapes drawn in code;
  - hard pixel edges, near-black outlines, 3 to 4 tones per colour;
  - no blur, no gradients inside a sprite, alpha exactly 0 or 255.
- **Delivery:** raw images on flat magenta `#FF00FF` with wide gaps, into the `_review` folder named in each batch, plus one showcase PNG. Don't cut or snap; Claude's tool does that and maps the colours onto the locked palette.
- **Review:** every animated set as a GIF on the floor colour `#15133A`, at phone size.
- **No emoji and no text** in any sprite.
- **Colour:**
  - Mutants: vivid cool colours (blue, indigo, violet, purple), bone and pale violet for hard parts, deep crimson chitin allowed. No warm pastels, no orange, yellow, peach or pink.
  - Mint `#7CF5D0` is only for the diver.
  - Bright green is only for pods and toxin.
  - Danger telegraphs are danger yellow.

## Batch 1: the walls and the bulkhead door (`assets/world_review/walls_raw/`)

**Today:** solid purple rectangles. The worst-looking thing on floors 2, 4 and 5.

**What the code needs:** solid blocks of any size, seen from the top-down three-quarter view the room already uses. Wall thickness is 24 game units. Blocks run from a 30×30 pillar to a full-width bar (450 wide). So draw **tileable pieces**, not whole walls. Claude assembles them at any size.

- **Wall block parts,** matching the Depth 1 room parts in `assets/world/room/` (same metal, rust and lights):
  - a top face that tiles both ways (16×16 or 24×24);
  - a front face, the side you see below the top, that tiles sideways (24 wide, about 16 tall);
  - four outer corner caps for the top face;
  - two end caps for the front face (left and right).
  - **One rule:** the top must read as solid and higher than the floor at a glance, lighter than the floor with a dark front face below it.
- **Pillar:** one 30×30 freestanding pillar (top plus front face) with a small light or pipe detail. Floor 5's pillar room uses six of them.
- **The bulkhead door,** a sliding blast door that seals the room in half for 6 seconds:
  - a door segment that tiles sideways (24 tall), hazard-striped in danger yellow on dark metal;
  - **closing** animation, 4 frames: the door slides out of the side wall;
  - **shut** idle, 2 frames: warning lights blink;
  - **opening** animation, 4 frames.
  - **Warning strip:** a floor strip that flashes during the 1.5 s warning before the door shuts, tiling sideways, 2 frames.

## Batch 2: the three new mutants (`assets/enemy_review/`)

**Today:** each borrows another enemy's sprite with a tint, so they don't read as their own creatures.

**Format:** like `mutants/runner_*`, 48×48 frames, 4 frames per animation, one horizontal strip per animation. Each has one exaggerated feature that says what it does.

**Bloater** (`bloater_idle`, `_move`, `_windup`, `_flinch`):
- **What it does:** walks at you. When it dies, it swells for half a second, then bursts and knocks you back.
- **Its feature:** a swollen, translucent belly or sac that looks ready to pop.
- **`_windup`** is the half-second swell after death: the belly bulges and glows, then the last frame is the burst.
- **Colour:** the code uses a pinkish `#B08F8A` today, which breaks the no-warm-pastel rule. Draw it sickly violet or pale violet and bone instead; Claude will match the code to the art.

**Shield-bearer** (`shieldbearer_idle`, `_move`, `_block`, `_flinch`):
- **What it does:** a slow brute holding a big shield or plate in front. Darts into its front are blocked; its back is soft.
- **Its feature:** a huge bony or metal plate that covers about a third of its body, clearly facing one way, plus a soft, exposed back.
- **Directions:** it turns slowly, so we need its **front and back to read from any angle**. Give a facing-down and a facing-up strip for idle and move.
- **`_block`** is 2 frames: the shield flashes when a dart hits it.
- **Colour:** slate blue `#5E6B8A` with a bone shield.

**Brood** (`brood_idle`, `_hatch`, `_flinch`, `_death`):
- **What it does:** a stationary nest far from you. Every 4 seconds it hatches 2 swarmers until you swim over and kill it.
- **Its feature:** a pulsing egg sac or mound rooted to the floor, with eggs visibly moving inside. It should look like the reason the room keeps filling.
- **Size:** bigger than the others, 64×64 frames.
- **`_hatch`** is 4 frames: a sac splits and something wriggles out.
- **Colour:** bone `#CDBFAE` with crimson or violet veins.
- **Also draw** a 32×32 icon of it for the edge-of-screen arrow (`fx/brood_marker`).

## Batch 3: the event pieces (`assets/world_review/events_raw/`)

**Gas leak** (`fx/gas_cloud`):
- **What it is:** a toxic cloud that rises where you stand and grows to a 120-unit radius.
- **Today:** it's nearly invisible.
- **Draw:** a loop of 4 frames for a 128×128 cloud edge or blob that tiles round a circle. Toxin green is allowed here: it's toxin.
- **Also:** a 2-frame "about to turn" version with brighter edges, used during the 1.2 s before it hurts.

**Event icons,** 32×32, matching `ui/event_vent.png` and its siblings:
- `ui/event_gas.png`: a cracked pipe venting gas;
- `ui/event_bulkhead.png`: a striped blast door;
- `ui/event_station.png`: the dose station.

**Dose station** (floor 5, `world/station_cabinet`): one of DOSE's machines standing on the floor. You stand next to it to earn an item pick.
- **Draw:** 48×64, the same brass and teal as the DOSE dispenser on the menu.
- **Animation:** an idle with 2 frames of blinking light, and an "active" glow with 2 frames while you're inside its zone.

## Batch 4: today's-rule icons (`assets/ui_review/rules/`)

**Today:** the rule icons, like `ui/rules/thin_air.png`, are faint grey line drawings that read as missing images at phone size.

**Redraw** all of them at 48×48 as bold, filled pixel badges with a dark plate behind:
- thin_air, overclock, swarm, long_chain, no_rerolls, fragile_chain;
- the parked ones too: heavy, volatile, contaminated, dry.

Each should be one clear symbol (a lung, a gauge, a crowd...), readable at 24 px.

## Batch 5: the old bosses at the new size (`assets/boss_review/`)

**Today:** the Amalgam and the Lens have 160×160 sheets. The Pyroclast, Dread Maw, Rime Stalker, Vector and Warden are 64×64 sheets scaled up, so they look blocky and smeared, on the floor and on the death screen photo.

**Redraw** each at 160×160 with the same animation names its 64-pixel sheet has today (for the Pyroclast: idle, move, hop, vent, overheated). Keep each boss's silhouette and colours so it's recognisably the same creature, with Amalgam-level detail.

**Order:** start with the Pyroclast, then the rest. This batch is the biggest, so do one boss per drop.

## Not in this brief

- **Rooms for Depths 2–6** (V1 for the other depths). It's the next big art piece after this, but it needs its own brief and Mathew's sign-off on Depth 1 first.
- **The DOSE dispenser's remaining code-drawn parts** (neck, arm, tubes, gauge, controls, label; `src/ui/dispensary.js`). Worth a separate small brief.
- **The diver cleanup pass** (`docs/2026-11-22-diver-cleanup-pass.md`). Already briefed.

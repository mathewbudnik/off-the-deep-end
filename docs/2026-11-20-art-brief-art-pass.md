# Art brief: art pass (for Gemini)

**For:** Gemini. **From:** Mathew, via Claude, 2026-11-20. **Status:** next art task.
Build in the main checkout's `assets/` as usual. Claude commits each drop and wires the new hooks.

## What the audit found

Claude checked every sheet name the code asks for against `assets/manifest.json` on 2026-11-20:

- **Nothing the code asks for is missing.** Every item has an icon, and every event, reward, shield, shot and boss hook has a sheet.
- **The gaps are the parts of the visual overhaul that have no art yet** (`docs/2026-11-18-visual-overhaul-plan.md`):
  - V1 is blocked on the room-parts sheet.
  - V3 shots still use code-drawn element trails.
  - V5 splatter is code-drawn dots.
- **The new endless hunt has no visual of its own.** At 25:00 of endless, the suit starts leaking hearts.

The batches below are in priority order. Do them one at a time and log each drop in `docs/agent-handoff.md`.

**Read first:**
- `docs/2026-11-18-visual-overhaul-plan.md` §5 (art rules and the cutting pipeline);
- `docs/2026-11-02-art-brief-sprite-quality.md`.

**Mathew's bar:**
- Pixel art from the image model with real animation. Never shapes drawn in Python or code.
- Review every set as a GIF on the floor colour `#15133A`.
- No emoji and no text in any sprite.
- Bright green is only for pods and toxin. Mint `#7CF5D0` is only for the diver.

## Batch 1: the room-parts sheet for Depth 1 (unblocks V1)

Use the prompt in the overhaul plan §5, "Prompt for the V0 room-parts sheet", word for word. Attach the vertical scene image as the colour reference. It gives:
- 3 wall panels;
- 3 terminals;
- 1 blank warning sign;
- 1 blast door;
- 2 pipe sections;
- 2 cyan mushroom clusters;
- 2 broken crates.

All of it goes on flat magenta `#FF00FF` with wide gaps.

- **Deliver** the raw images to `assets/world_review/room_raw/`, plus one showcase PNG.
- **Don't cut or snap them.** Claude's tool cuts each part, snaps it to the grid and maps it onto the locked palette. Then Claude assembles the vertical mockup for Mathew to approve (V0).
- **Rules:** chunky pixels, near-black outlines, 3 to 4 tones per colour, no glow or blur. No mint, no bright green, no lemon yellow.

## Batch 2: element shots (V3)

The shot's shape comes from the gun and already exists (`hero/shot_*`). The trail and the impact come from the element. That makes 6 trails and 6 impacts.

| Element | Trail `fx/trail_<element>` | Impact `fx/impact_<element>` |
|---|---|---|
| `plasma` | fireball smoke, orange to grey | orange-white blast |
| `radiation` | dripping streak in the element's lime `#A8FF3E` (not pod green) | toxic splash |
| `cryo` | ice-blue thrust trail | frost shards |
| `nanites` | forked violet lightning | crackling node |
| `gravity` | a dark core with a bending blue ring | an inward pull: debris sucked to a point |
| `kinetic` | a hot brass streak | sparks |

- **Trails:** 32×16 frames, 4 frames looping at 12 fps. They point right (+x). The anchor is the right edge, centre (32, 8), where the dart is.
- **Impacts:** 32×32 frames, 6 frames played once at 14 fps, with the anchor at the centre.
- **Scale:** 2 art px = 1 world unit (`SPRITE_K`). A dart is about 6 units long.
- **Readability:** each element must be recognisable from a single still frame.

## Batch 3: lasting gore (V5)

- **`world/splat_0` to `world/splat_5`:** 6 floor splatters, 32×32, 1 frame each, anchor at the centre. Dark mutant ichor (deep violet to near-black, with a wet highlight). They stay on the floor, so keep them darker than any prop. Never red-heart red or toxin green.
- **`world/gib_0` to `world/gib_3`:** 4 chunks of mutant, 12×12, 1 frame each. They tumble in code, so draw them seen from above, unrotated.
- "Reduce effects" turns them off in code. Nothing else is needed for that.

## Batch 4: the endless hunt

- **`fx/suit_leak`** (one-shot): plays on the diver each time the hunt drains a heart.
  - 32×32 frames, 5 frames at 12 fps, anchor at the centre (16, 16).
  - A seam in the suit splits, a jet of heart-red fluid sprays out with bubbles, and the seam seals.
  - It must read as the suit failing, not an enemy hit.

## Not in this pass

Suit pieces (`hero/piece_<id>`) exist for 21 of 65 items. Visible items on the diver are no longer a priority, as the 2026-11-09 quality design decided, so the other 44 can wait.

## Checks before each handover

- `python3 tools/verify_art_guardrails.py` passes.
- Each new sheet is in `assets/manifest.json` with its frame size, frame count, anchor and fps.
- A review GIF for each set is on `#15133A`.

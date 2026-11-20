# Art brief: 11 new items (for Gemini)

**For:** Gemini. **From:** Mathew, via Claude, 2026-11-19. **Status:** next art task.
**Branch:** `feat/items-port` (worktree `~/daily-lab-worktrees/items-port`). Build the art in the main checkout's `assets/` as usual.
Claude commits it and wires any names that differ.

These 11 items are in the game now with code-drawn placeholders: a tile in the tier colour with a two-letter code for the icon,
and simple shapes in the world. As soon as a sheet with the hook name below is in `assets/manifest.json`, the game draws it in
place of the placeholder, with no code change.

**Read first:** `docs/art-spec.md` §4 (icons and hero pieces), `docs/2026-11-07-art-brief-mythics.md` (2 art px per world unit),
`docs/2026-11-02-art-brief-sprite-quality.md`.

**Mathew's bar:** image-model pixel art with real animation, never shapes drawn in Python or code; every set looks unique;
review each set as a GIF on the floor colour `#15133A`; no emoji anywhere; allies read warm or mint, never the mutants' cool violet.

## Icons (32x32, `icons/icon_<id>`) and suit pieces (`hero/piece_<id>`, slot in brackets)

| Item (id) | Tier | What it does | Icon idea | Piece (slot) |
|---|---|---|---|---|
| Callus Patch (`callus-patch`) | common | a chance to shrug off hits; harder to hurt mid-brawl | a thick, cracked callus plaster | knuckle callus (armR) |
| Thick Hide (`thick-hide`) | rare | +1 heart, +1 more every 2 floors | a fold of leathery hide with stitch scars | hide mantle (back) |
| Slick Mucus (`slick-mucus`) | rare | dodge, then a speed burst | a dripping slime gland, motion lines | slime-slick boots (legs) |
| Heavy Heart (`heavy-heart`) | rare | damage per max heart | an oversized iron-banded heart | heavy heart glow (aura) |
| Retaliation Gland (`retaliation-gland`) | rare | losing a heart blasts foes back | a spiked gland mid-burst | spiked arm sac (armL) |
| Plant and Charge (`plant-and-charge`) | rare | stand still to charge damage | a boot nailed to the deck, glowing | anchor boots (legs) |
| Sentry Spawn (`sentry-spawn`) | rare | stand still to grow a turret | a barnacle with a gun barrel | barnacle cluster (back) |
| Possession Spores (`possession-spores`) | rare | kills may rise as ghost allies | a spore pod leaking pale wisps | spore crown (helmet) |
| Drone Dock (`drone-dock`) | rare | a drone that shoots and blocks shots | a docking cradle with a little drone | dock on the tank (back) |
| Body Slam (`body-slam`) | prismatic | dashes ram foes, harder per max heart | a dented ram helmet | ram helmet (helmet) |
| Colossus Gland (`colossus-gland`) | mythic | huge; hits cost at most 1 heart | a gland swollen to bursting under a strap, violet mythic glints | swollen muscle (aura) |

## In-world art

- **`hero/drone_dock`** (loop): a stubby gun drone with a mint visor that tilts toward its target. The code shows it at 35% while it's downed.
- **`hero/sentry`** (loop) and **`fx/sentry_grow`** (one-shot): a barnacle turret erupting from the deck.
- **`hero/spore_ghost`** (loop) and **`fx/spore_rise`** (one-shot): a pale, spore-made ghost of the dead foe. Warm or mint, so it reads as an ally.
- **`vfx/colossus_aura`** (loop): a crushing heat shimmer around the diver. The code scales the diver to 1.35x, so don't draw it bigger.
- **`vfx/plant_charge`**: 8 frames, picked by charge. The last frame is "full" and should pop.
- **One-shots:**
  - `fx/shrug`: the dodge moment, a grey callus flash with "SHRUG" readable;
  - `fx/drone_block`: a spark as the drone eats a shot;
  - `fx/slam_hit`: Body Slam's impact;
  - `fx/retaliate`: a spiky burst, whose ring stays code-drawn.
- **`ui/pact_pip`** (exists): Immortal Meat Pact now recharges. Frame 0 = ready, frame 1 = recharging. The fill is code-drawn.

## Order of work

1. **Key art first:** the Colossus Gland icon and `vfx/colossus_aura`, `hero/sentry`, `hero/spore_ghost`, `hero/drone_dock`. Deliver them as one GIF sheet.
2. **Then the other icons and pieces, item by item.**
3. **Then the one-shots.**

Each batch must pass `python3 tools/verify_art_guardrails.py`. Log each drop in `docs/agent-handoff.md` as usual.

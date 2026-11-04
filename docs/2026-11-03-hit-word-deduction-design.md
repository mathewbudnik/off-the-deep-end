# Hit-word deduction: Wordle's puzzle inside Hades' fight (design, provisional)

Status: decided with Mathew on 2026-11-03. Numbers are provisional until a sim run and a phone playtest settle them.

## Why
Mathew wants Hades action with a Wordle-like daily puzzle: a low floor, a high ceiling, and something worth sharing. Today the briefing shows the answer up front (the WEAK TO row), so there's nothing to deduce. This design makes the player learn the day's boss on the way down, the way Wordle grades each letter. The feedback is a word on the hit, borrowed from Pokémon's "super effective" and the damage words Mathew cited from Borderlands.

## Decisions (Mathew, 2026-11-03)
- Today's boss layers are **deduced, not shown**. The briefing names the strain and shows three hidden tiles.
- The feedback is **words on hits**: **VULNERABLE** or **RESISTED**.
- **Specimens take the layer's damage multiplier**, so a wrong build visibly struggles before the boss, not only on it.
- The score is **Lab depth** (built: `src/depth.js`).

## How it works
1. **Hidden tiles.**
   - The briefing and HUD show three tiles for the strain's layers, starting as "?".
   - The strain name stays on the briefing. The WEAK TO row goes.
2. **Specimens.**
   - On depths 1–5, a few ordinary enemies per depth wear one of today's layers. They're drawn with a ring in the layer's colour on the placeholder art, and Gemini can make the art later.
   - Depths 1–2 carry layer 1, depths 3–4 layer 2, and depth 5 layer 3, so the order you meet them is the boss's order.
   - Which enemies become specimens comes from `rngFor(seedKey, "specimen" + tier)`, so the day stays deterministic.
   - Provisional count: 3 per depth.
3. **The first hit flips the tile** to the layer's name (PLATING, BARRIER, FLESH, SWARM), and it stays revealed for the run.
4. **The word grades your build, not the single dart.**
   - The boss multiplier already works on what you own: `bossLayerMultiplier(buildElements(owned), layer)`. Owning a counter item makes every hit count, plain darts included.
   - So the word says where *your build* stands against that layer: **VULNERABLE** if you own its counter, **RESISTED** if not.
   - It shows on the first hit against each layer, and again after any pick changes the answer, so the screen stays clear.
   - This corrects the earlier sketch, which graded each element separately.
5. **The multiplier on specimens.** Specimens take `bossLayerMultiplier` exactly as boss layers do: 1.5x when your build counters the layer, 0.5x when it doesn't. When the commitment curve lands (`docs/2026-11-03-element-families-design.md`), specimens follow it automatically.
6. **The boss** uses the same words and tiles. By then you know, or you find out.
7. **The share strip.** One line per run gives the depth where each layer first read VULNERABLE. For example, "layers ▲2 ▲3 ▲5" means you had the counter for layer 1 by depth 2, and so on. It uses geometric blocks only and spoils nothing.

## Low floor, high ceiling
- **The chart never changes:** Plating is weak to Radiation, Barrier to Nanites, Flesh to Plasma, Swarm to Gravity, and Cryo gets a layer in the families design. First-timers learn it from the words, and experts know it by heart, as with Pokémon types.
- **For experts**, the daily puzzle is which layers come in what order, plus when to commit and when to pivot. Later, the weekly curve adds twists: a decoy specimen, a mutating layer, a double weakness.

## Rules this keeps
- **No hints on cards.** Cards don't change; the words appear in the fight, not on cards.
- **No emoji.** The words are canvas text, and the tiles and rings are code-drawn shapes.
- **Determinism.** Which enemies become specimens is seeded per day.
- **Balance bounds.** The specimen multiplier changes difficulty, so it must hold the bounds (median items in deep runs 6–10, synergy clear 7–30%, random 2–15%, clear time 170–210 s). Headroom is thin right now (synergy 28.1%, items 10). If a bound breaks, tune the specimen count or how many hits a specimen takes. Never loosen a bound.

## Slices
1. **D1, specimens and words:**
   - seeded specimens with layer rings;
   - the multiplier on specimens;
   - the VULNERABLE and RESISTED words;
   - tests and the balance gate.
2. **D2, hidden tiles:** tiles on the HUD and briefing that flip on the first hit, and the briefing loses its WEAK TO row.
3. **D3, share strip:** the depth where each layer was cracked, added to the share line and the result screen.
4. After that, the weekly-curve twists, once the curve itself exists.

## Phone playtest target
- Does a new player understand VULNERABLE and RESISTED without being told?
- Does a wrong build *feel* the resistance on depths 1–5 before the boss?
- Do players start drafting toward the layer they just found?

## Progress
- **D1 built (2026-11-03).** `src/specimens.js` seeds 3 specimens per depth on depths 1–5, each wearing today's layer for that depth. They take `bossLayerMultiplier`, and `readLayer` in `src/combat.js` emits VULNERABLE or RESISTED on the first hit per layer, and again when a pick changes the answer. The boss reads the same way. In the drawing, specimens get a ring in their layer's colour and the word rises over the foe in `src/render/fx.js`.
  - At normal grunt health, specimens made runs *easier* (synergy clear 31.5%, deep-run items median 11), because counter builds took 1.5x off them. With `SPECIMEN_HP = 2` the bounds hold: random 9.6%, synergy 29.6%, items 10, clear time 205 s. Benchmark kills went from 10816 to 9485.
- **D2 built (2026-11-03).** The briefing shows the strain name and three "?" tiles with "three layers · find them on the way down". The layer list and the WEAK TO row are gone, along with their helpers (`weakElements`, `elementMark`). A test checks that the briefing names no layer and no element. The HUD draws today's three tiles to the right of the hearts (`layerTiles` in `src/render/draw.js`). Each flips to its layer's name when a hit first reads it: green text for VULNERABLE, grey for RESISTED, framed in the layer's colour. They're hidden in endless. Drawing only, so benchmark kills are unchanged.
  - Item cards still state each element's fixed matchup ("Radiation: x1.5 damage to Plating layers"). That's the chart, which never changes, not today's answer.
- **D3 built (2026-11-03).** `readLayer` records `world.crackedAt[layer]`, the depth of the first VULNERABLE read for each layer, and the result saves `cracked` as one entry per layer in boss order. The share text adds `layers  ▲2 ▲3 ▲5`, with a dot for a layer never cracked. It names no layer, so the line spoils nothing for people who haven't played yet. The result screen adds a "Layers cracked" row. Old results without `cracked` show neither.

# L4 art briefs (Claude, 2026-12-07)

How to run one: `~/.local/bin/agy --add-dir <every folder named below> -p "<brief>" --print-timeout 900s`. Its `image-generator` subagent takes reference images as absolute paths listed in the prompt.

Limits we hit on 2026-12-07:
- At most **3 reference images per call**. Two or more extra references get dropped.
- **The image quota runs out.** After two calls we got 429 "exhausted your capacity" (resets about 4 h 46 min later, so about 03:45 on 2026-12-08) and 503 "no capacity".

Every brief asks for a flat magenta `#FF00FF` background. Raw files go to `assets/l4_review/raw/`. Then:
`python3 tools/l4_process.py raw.png assets/l4_review/drafts/<name>.png --frames N --size WxH [--cells] --colors K`
The script keys the background out, crops, scales nearest-neighbour, snaps to the draft's own K colours and forces alpha to 0/255. It never draws. Add each draft to `assets/l4_review/drafts.json` so it shows on `l4-review.html`.

All briefs share these rules: pixel art with big chunky pixels, hard edges, no blur, no gradients, no anti-aliasing, a 1 px `#0B0A1F` outline, no text, no emoji. Mint belongs to the diver only. Warm colours mean help. Yellow means danger.

## Done
- `fx/gunbot_hit`, v1 (2026-12-07): draft on the review page.
- 2026-12-08: `fx/rush_cut`, `fx/gild_on`, `fx/gild_shard`, the four HUD pieces and the app icon. All are drafts on the review page.
- The link preview hit the quota again at 09:37 on 2026-12-08 (429, resets about 4 h 42 min later).
- The HUD calls first failed with 503 ("no capacity"). One piece per call, with a retry, worked.

## Waiting on the quota

1. **HUD pieces (4 calls).**
   - Refs: `assets/ui/hud/panel_left_vitals.png`, `assets/ui/hud/panel_right_telemetry.png`, `assets/ui/hud/score_nixie.png`. For the plaque, swap the third ref for `plaque_multiplier.png`.
   - The pieces are blank parts; the code draws every number on top:
     - `hud_plate`: a riveted gunmetal plate that can be 9-sliced, with an empty middle;
     - `hud_well`: a 5:1 dark glass window with the nixie tubes removed;
     - `hud_plaque`: a 2:1 blank brass plaque;
     - `hud_depth_plate`: a blank square steel badge.
   - The full wording is the first attempt in `assets/l4_review/raw/hud_v1.log`'s command (this file's history).
   - Wiring them means editing `src/render/hud-panels.js`. Tell the phone-basics session first, because it may change the HUD layout.
2. **`fx/rush_cut`.**
   - Refs: `assets/fx/rush_slash.png`, `assets/fx/rush_refresh.png`, `assets/icons/icon_bloodrush.png`.
   - What to draw: a big X-shaped double cut, crimson edge and white-hot core, snapping open then fading. 5 frames, 64×64, plays at 2×. It must read at phone size; the old slash was "hard to see".
3. **`fx/gild_on` and `fx/gild_shard`.**
   - Refs: `assets/fx/midas_burst.png`, `assets/fx/midas_coin.png`, `assets/icons/icon_midas-apocalypse.png`.
   - `gild_on`: a gold ring snapping shut on a foe with a pale-gold flash. 5 frames, 48×48.
   - `gild_shard`: a short gold streak with a bright head, flying right. 4 frames, 32×16. The code turns it to its target.
4. **App icon.**
   - Refs: `assets/hero/diver_s_idle.png`, `assets/ui/app-icon-512.png` (its porthole framing only), `assets/world/floor_d1_plate.png`.
   - What to draw: the mint diver's helmet and shoulders, front-on, filling a square seen through a riveted porthole in the deep indigo station. One faint violet silhouette behind it. No yellow, no red visor. It must read at 48 px.
   - Process at 1024, then scale nearest-neighbour to 512, 192 and 180 (`app.webmanifest`, `index.html`).
5. **Link preview, 1200×630.**
   - Refs: `assets/hero/diver_e_idle.png`, `assets/mutants/boss_dread_maw_idle.png`, `assets/ui/app-icon-512.png`.
   - What to draw: the mint diver small and bright on the left, a huge dim violet boss shape looming on the right, and the dark flooded station between them. Leave the top-left third quiet for the title; the title is not drawn by Gemini.
   - The `og:image` tag waits on the domain (L6).

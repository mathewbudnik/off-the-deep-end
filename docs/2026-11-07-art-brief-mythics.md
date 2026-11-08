# Art brief: mythic animations and sprites

**For:** the art agent (Gemini). **From:** Mathew, via Claude. **Status:** provisional; Mathew judges by playtest.

**Read first:**
- `docs/2026-11-02-art-brief-sprite-quality.md`. All its rules apply:
  - draw at the final pixel size;
  - every action frame is a new pose;
  - keep the colour roles;
  - effects never redraw a hit shape the code already draws;
  - frame count × (1 / fps) equals the phase length.
- `docs/2026-11-02-item-art-revamp.md`, for icons.
- `docs/2026-11-07-mythic-abilities-design.md`, for what each item does.

## 1. The ask

Mathew: "all of the mythics should have unique animations and sprites."

A mythic should look like a moment, not a stat. Today most mythic effects reuse something generic:
- the black hole uses one 64 px loop;
- the clones are the hero's own idle sprite, tinted;
- Midas uses the shared fire explosion;
- Echo of Violence and the new items have no sprite at all.

Each mythic gets its own set below, as one family per item:
- an **icon**;
- a **hero piece** (the paper-doll part on the diver, `docs/art-spec.md` §4);
- the **in-play effects**.

The art-spec rule still holds: mythic pieces are the most dramatic, and read as "you're becoming the boss".

**Rewind Rift** is a prismatic, not a mythic, but it was built in the same pass and needs the same kind of effects. It is included at the end.

## 2. Rules for this brief

1. **Scale.** 2 art px = 1 world unit (`SPRITE_K` = 0.5). Every size below comes from the item's real numbers in the code.
   - **Big area effects** would need frames over 160 px at that scale. Those are authored at **1 art px per world unit**, and the code draws them at 2×.
   - Each one is marked **"at 2×"**. Draw those with chunkier detail, so they stay crisp when doubled.
2. **The code keeps drawing the truth.**
   - The rings, lines, the vortex core ring, the rewind path and the chain pips are code-drawn, so they always match the real hit.
   - Your sprites add form, motion and texture over them.
   - Each item lists what stays code-drawn.
3. **Mythic signature.**
   - Every mythic effect carries 1–3 tiny 4-point star glints in mythic violet `#C084FC`, which appear and fade across the frames.
   - Purple is reserved for mythic and abyssal visuals, so this is the shared mark that "this is a mythic".
   - Everything else about each set is its own.
4. **Colour roles.**
   - Player effects are warm (orange, red, pink, cream) or mint, plus the item's element accent.
   - Never danger yellow `#F4E04D`. For gold, use `#FFC233` or warmer.
5. **Silhouette test.**
   - At in-game size, fill each effect solid black.
   - The seven mythic families (plus Rewind Rift) must still be told apart.
   - No two may share a shape language. For example, only the vortex spirals, and only Rewind Rift uses clock and dial shapes.
6. **Delivery.**
   - Manifest entries go in `assets/manifest.json`: `{ file, frameW, frameH, frames, fps, anchor, loop }`.
   - Run `python3 tools/verify_art_guardrails.py` for each batch.
   - Don't change any code. Claude wires each hook and adds it to `docs/ART-HOOKS.md` and the `/preview.html` review board (§5).

## 3. The sets

### 3.1 Black Hole Burps: the Gut Vortex (Gravity, `#4D7BFF` accent)

**What it does:**
- 50% of kills open a hole.
- The hole grows from radius 35 to radius 110 over 3.5 s.
- It drags foes in, and **holds** the ones in its inner third.
- At most 2 holes are open at once.

**The look:** a swallowing gut-void, not a space nebula. The rim is wet and fleshy, with ribbed folds turning inward. The middle is the abyss, with a faint blue gravity sheen.

| Sheet | What | Frame | Anchor | Frames @ fps | Plays |
|---|---|---|---|---|---|
| `fx/gut_vortex_s` | the hole while small: drawn for radius 45, shown at radius 35–60 | 96×96, at 2× | centre | 8 @ 12 | loop |
| `fx/gut_vortex_m` | mid size: drawn for radius 75, shown at radius 60–90 | 160×160, at 2× | centre | 8 @ 10 | loop |
| `fx/gut_vortex_l` | full size: drawn for radius 110, shown at radius 90–110 | 224×224, at 2× | centre | 8 @ 8 | loop |
| `fx/gut_vortex_open` | the gulp as it opens on the kill (radius 35) | 80×80, at 2× | centre | 5 @ 15 (0.33 s) | once |
| `fx/gut_vortex_close` | the collapse: it swallows, then burps a puff | 224×224, at 2× | centre | 6 @ 12 (0.5 s) | once |
| `fx/vortex_held` | over each held foe: a few spaghetti-streak lines pulled toward the centre | 32×32 | centre | 4 @ 12 | loop |

**Notes:**
- The code swaps the s, m and l sheets by the live radius, so each size is drawn at its own pixel size and none is scaled.
- Each stage's outer edge sits at its drawn radius, so the sprite's edge is within about 15 units of the real one. The code-drawn edge shows the exact reach.
- The swirl turns faster as the hole gets smaller: l slowest, s fastest.
- **Stays code-drawn:** the dashed core ring (radius × 0.35), which shows where foes are held.
- **The old `world/fx_black_hole` stays for the reaction holes** (Absolute Zero, Event Horizon), so the item and the combos look different.
- **Code fix to make when wiring:** today the code draws the old sheet at half the hole's real radius. The new sheets must span the real radius.
- **Piece** `hero/piece_black-hole-burps` (back): a jar on the tank holding a tiny swirling void, 2 frames swirling. It looks "full" while a hole is open, which the code shows with brightness.
- **Icon:** keep the current one (a mouth swallowing stars).

### 3.2 Immortal Meat Pact: Fight For Your Life (Kinetic; flesh and heart-red `#FF3D6E`)

**What it does:**
- A hit that would kill you starts 5 s at 1 heart.
- During it you can't be hurt, deal +200% damage, and get back 1 heart a second.
- You get one save per run per item level.

| Sheet | What | Frame | Anchor | Frames @ fps | Plays |
|---|---|---|---|---|---|
| `fx/frenzy_trigger` | the denied death: the diver's heart bursts out as raw meat and sinews, then snaps back in | 160×160 | centre | 8 @ 16 (0.5 s) | once, on the trigger |
| `vfx/meat_frenzy` | the aura during the 5 s: sinew tendrils whipping round the diver, a heartbeat pulse every 1 s (on the regen beat) | 104×104 | 52, 52 | 12 @ 12 (1 s) | loop |
| `fx/frenzy_heal` | a heart knitting back together, once per heart regained | 32×32 | centre | 5 @ 15 | once, 14 world units over the head |
| `fx/frenzy_end` | the tendrils pull back into the diver | 104×104 | 52, 52 | 6 @ 12 (0.5 s) | once |
| `ui/pact_pip` | a save on the HUD: frame 0 is a full wax seal, frame 1 a broken seal | 12×12 | centre | 2 | static |

**Notes:**
- **Stays code-drawn:** the countdown arc, and the words "FIGHT FOR YOUR LIFE".
- The heartbeat in `vfx/meat_frenzy` must land on frame 0, so the code can sync it to the regen tick.
- **Piece** `hero/piece_immortal-meat-pact` (armL): a massive, overgrown mutant arm, 2 frames pulsing.
- **Icon:** keep the current one (a meat slab with a wax seal and three heart pips). Its pips match the saves, one per level.

### 3.3 Echo of Violence (Nanites, `#C06BFF`)

**What it does:** every dart hit lands a second time, at once.

**The look:** a delayed ghost impact. The second hit looks like a violet after-image of the first, offset and slightly late, like a smeared double exposure.

| Sheet | What | Frame | Anchor | Frames @ fps | Plays |
|---|---|---|---|---|---|
| `fx/echo_hit` | the echo strike on the target: a ghost dart-tip slams in 3 px offset, then a violet double ring ripples out | 32×32 | centre | 5 @ 20 (0.25 s) | once per echo hit |
| `fx/echo_trail` | a faint ghost of the dart, one frame behind the real one | 16×8 | 12, 4 (the tip) | 3 @ 20 | loop, along the shot |

**Notes:**
- The code will play `fx/echo_hit` at most once per target every 0.15 s, so a fast gun doesn't turn into confetti.
- **Piece** `hero/piece_echo-of-violence` (armL): a second, ghostly launcher arm, offset by a frame. 2 frames, flickering.
- **Icon:** keep the current one (two fists, the second an after-image).

### 3.4 Midas Apocalypse (Kinetic; gold `#FFC233`)

**What it does:** every kill bursts in a blast of radius 52, plus +15% damage.

**The look:** greed, not fire. The dying foe turns to gold for a split second, then cracks into coins and gold flakes.

| Sheet | What | Frame | Anchor | Frames @ fps | Plays |
|---|---|---|---|---|---|
| `fx/midas_burst` | the kill blast: a gold flash, then the gold body shattering into coins and flakes that fly to the edge of the blast | 112×112, at 2× | centre | 7 @ 14 (0.5 s) | once |
| `fx/midas_coin` | a single spinning coin, which the code scatters a few of from each burst | 8×8 | centre | 4 @ 16 | loop, for 0.6 s |

**Notes:**
- **Stays code-drawn:** the blast ring (its real radius), and the gold tint on the dying foe for its last 0.1 s.
- This replaces the shared fire explosion for this item only. Pocket Boom, Revenge Pinata and Volcano Burp keep the fire.
- **Piece** `hero/piece_midas-apocalypse` (aura): the suit's trim gilded, 2 frames, with a glint travelling along it.
- **Icon:** keep the current one.

### 3.5 Shadow Legion (Kinetic; void black with a cyan laser `#7FE6FF`)

**What it does:**
- Every dash leaves three clones for 6 s.
- The clones shoot laser tracers at the nearest foe.
- Grunts are drawn toward them.

**The look:** the clones are their own creature. Today they are a tinted copy of the hero; they should be a shadow version of the diver:
- an ink-black body;
- cyan visor slits;
- smoke wisps rising off the outline.

| Sheet | What | Frame | Anchor | Frames @ fps | Plays |
|---|---|---|---|---|---|
| `hero/shadow_clone_idle` | the clone standing and aiming: smoke rises, the visor flickers | 64×64 | 32, 60 (feet, matching the hero) | 6 @ 8 | loop |
| `hero/shadow_clone_fire` | a shot: recoil, and a cyan flash at the visor | 64×64 | 32, 60 | 3 @ 18 | once per shot |
| `fx/clone_rise` | the clone rising out of a black puddle on the floor | 64×64 | 32, 60 | 6 @ 15 (0.4 s) | once, on the dash |
| `fx/clone_fade` | the clone unravelling into smoke | 64×64 | 32, 60 | 6 @ 12 (0.5 s) | once, at the end of its 6 s |

**Notes:**
- **Stays code-drawn:** the cyan laser tracer line and its muzzle ring.
- **Piece** `hero/piece_shadow-legion` (aura): dark tendrils of shadow trailing from the feet, 2 frames.
- **Icon:** keep the current one.

### 3.6 Bloodrush (new mythic; Kinetic, blood red `#FF2D55`)

**What it does:**
- A dash cuts every foe it passes for 3x damage.
- A dash kill refreshes the dash, up to 5 times in a row, and the refreshed dash must be used within 1 s.
- A dash aimed near a foe bends toward it.

**The look:** a predator's lunge. Red speed streaks, slash marks that hang in the water for a moment, and a pulse when the dash comes back.

| Sheet | What | Frame | Anchor | Frames @ fps | Plays |
|---|---|---|---|---|---|
| `fx/rush_slash` | the cut on each foe passed: a red crescent slash that hangs, then tears apart | 64×24 | 32, 12 | 4 @ 20 (0.2 s) | once; the code turns it to the dash direction |
| `fx/rush_refresh` | the dash coming back on a kill: a red burst ring round the diver, with a "snap" spark | 64×64 | 32, 32 | 5 @ 20 (0.25 s) | once |
| `vfx/rush_ready` | the waiting refreshed dash: a red pulse round the diver, building tension | 104×104 | 52, 52 | 6 @ 12 (0.5 s) | loop, for up to 1 s |
| `fx/rush_trail` | a red afterimage streak behind the dashing diver | 48×48 | 24, 24 | 4 @ 20 | loop, during the dash |

**Notes:**
- **Stays code-drawn:** the chain pips (one per refresh, up to 5), and the hit ring on each kill.
- `vfx/rush_ready` replaces today's code ring.
- **Piece** `hero/piece_bloodrush` (aura): red streaks off the shoulders, 2 frames.
- **Icon** `icons/icon_bloodrush`, **new**, 32×32:
  - a hooked flensing blade mid-swipe, three blood droplets in a chain behind it;
  - the joke: it keeps going.
  - Today the card shows the placeholder initials "BR".

### 3.7 Rewind Rift (prismatic; amber `#FFB36B`)

**What it does:**
- A dash leaves a rift where it began.
- Dashing again within 3 s rewinds the diver backwards along the path it swam, over 0.35 s with an ease in and out, cutting foes on the way.

**The look:** a clock and a tear in the water. This is the only family that uses dial and clock-hand shapes.

| Sheet | What | Frame | Anchor | Frames @ fps | Plays |
|---|---|---|---|---|---|
| `fx/rift_open` | the rift tearing open where the dash began | 48×48 | 24, 24 | 5 @ 15 (0.33 s) | once |
| `fx/rift_portal` | the open rift: a turning dial ring with ticking hands, the water warped inside | 48×48 | 24, 24 | 8 @ 10 | loop |
| `fx/recall_ghost` | a ghost of the diver along the rewound path, three fade steps | 64×64 | 32, 60 (matching the hero) | 3 | static per ghost; the code picks the frame by age |
| `fx/recall_arrive` | the diver landing back in the rift as it snaps shut | 64×64 | 32, 32 | 6 @ 17 (0.35 s) | once, timed to the recall |
| `fx/recall_cut` | a foe on the path being cut: an amber tick-mark slash | 32×32 | centre | 4 @ 20 | once |

**Notes:**
- **Stays code-drawn:**
  - the rift's countdown arc;
  - the dashed preview of the path;
  - the bright line along the path still to rewind.
- **Piece** `hero/piece_rewind-rift` (legs): a cracked clock dial strapped to a boot, 2 frames (the hand ticking).
- **Icon** `icons/icon_rewind-rift`, **new**, 32×32:
  - a cracked pocket watch with its hands spinning backward, amber sand leaking out;
  - today the card shows "RR".

## 4. Order of work

1. **Key art first.** One review sheet on the floor colour `#15133A`, each shown at in-game size and at 3×, with its black-fill silhouette:
   - `fx/gut_vortex_l`;
   - `fx/frenzy_trigger`;
   - `fx/rush_slash` and `vfx/rush_ready`;
   - `hero/shadow_clone_idle`;
   - the two new icons.
2. **Mathew approves the style** or redirects it.
3. **Then each family in full,** in this order:
   - Black Hole Burps, Meat Pact and Bloodrush, the three newest mechanics;
   - then Shadow Legion, Rewind Rift, Echo and Midas.
4. **Pieces last,** with the hero-piece batch (`art-spec.md` Batch 4).

## 5. What Claude does (code)

**Placeholders and wiring:**
- Wire every sheet name above as a hook before the art lands, with today's code shapes as the placeholder.
- Add each hook to `docs/ART-HOOKS.md` and the `/preview.html` board in every state, so each sprite can be checked live the moment it is added.

**New events the code needs** (these don't fire today):
- the echo hit, so `fx/echo_hit` can play;
- the hole opening and collapsing;
- the clone rising and fading;
- the rush cut, refresh and trail;
- the rift opening and the recall arriving;
- the frenzy trigger, heal and end.

**Fixes:**
- Draw the vortex at its real radius; today it is half size.
- Swap the vortex stage sheets by radius.
- Sync the frenzy heartbeat to the regen tick.
- Throttle the echo hits to once per target every 0.15 s.

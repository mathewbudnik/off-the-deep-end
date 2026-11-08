# Art brief: the bolt sniper

**For:** the art agent (Gemini). **From:** Mathew, via Claude. **Status:** provisional (2026-11-08). Mathew judges by playtest and by the review GIFs.

The fourth Gun of the Day (`src/shots.js` `WEAPONS.sniper`, "BOLT SNIPER"): one slow, very heavy round per bolt cycle that goes through the first foe into the next. The code plays a bolt-cycle beat between shots (`boltWindow`): 0.30 s after the shot the bolt lifts and pulls back, and by 0.62 s it is pushed home and locked. The next round leaves at about 1.43 s at base fire rate (faster with fire-rate items; the code squeezes the bolt to fit).

## 0. The quality bar

Read `docs/2026-11-07-art-brief-diver.md` §0 before starting. It restates the DOSE bible §10.0, and all of it applies here:

1. **Pixel art from the image model, never shapes from code.** No `ImageDraw`/PIL shapes, procedural fills or pasted-on pieces. Scripts only cut frames, key the background and snap to the palette.
2. **Every frame is a new drawn pose.** The bolt cycle is drawn frame by frame, not a handle sprite slid along the gun.
3. **Animation principles:** anticipation, easing, overshoot and settle, one light direction (top left).
4. **No boiling**, 1 px unbroken `#0B0A1F` outline, binary alpha.
5. **Readable at 1x on a phone** against the deck floor (`#15133A`).
6. **Unique.** See §1.
7. **Review:** every frame at 1x and 4x, plus a GIF of fire + bolt cycle at 1x and 2x, in `assets/hero_review/`. Mathew approves before the next batch.

The code placeholder today (a dark bar, a scope block and a peach bolt handle in `src/render/hero.js` `drawSniperPlaceholder`) shows **size and layout only, not the look.**

## 1. The look

Mathew's direction: a scoped, military-grade bolt-action rifle, a pixel-art take on Black Ops 2's DSR-50, without copying it.

Take from that family of rifles (the bullpup bolt-action sniper):
- **Bullpup layout:** the magazine sits *behind* the pistol grip, so the gun is long in the barrel and short behind the hand.
- **A long, heavy barrel** ending in a big, chunky muzzle brake with side vents.
- **A large scope** on a top rail, longer than the receiver, with one bright lens glint.
- **A tall, squared-off stock** with an adjustable cheek riser and butt pad.
- **A folded bipod** under the fore-end.
- **A bolt handle** on the side near the back, the one part that moves.

Make it ours, so nobody could name it as the DSR-50:
- It belongs in the flooded lab. Gunmetal navy body like the plasma rifle (`#1E293B` / `#0F172A` / `#334155` / `#475569`, lit edges `#94A3B8`), with a rim light so it reads on the dark floor.
- Mint (`#7CF5D0` / `#D9FFF3`) accent lines on the scope ring and the barrel shroud, the diver's colour, so it reads as the diver's gear.
- Warm accents only where the guns already use them (the bolt handle may be brass `#FFB59A`-ish).
- No real-world markings, logos, stamps or text. No danger yellow `#F4E04D` anywhere on it.
- Change the proportions: a fatter, rounder muzzle brake and a boxier scope than the real rifle.

## 2. Sheets

Two sets: the one the code draws **today**, and the one for the new diver model (diver brief §4, code task K-02), so the sniper lands with the other three guns.

### 2a. Today's hooks (drawn as soon as they are in `assets/manifest.json`)

| Sheet | What | Frame | Anchor | Frames |
|---|---|---|---|---|
| `hero/hero_weapon_bolt_sniper` | The held gun, facing right; the code rotates it to the aim | 64 × 24 | the grip | 5: rest, bolt lifted, bolt back (casing out), bolt forward, bolt locked (≈ rest). The code shows frame 0 at rest and plays 1–4 across the bolt window |
| `hero/shot_bolt_sniper` | The round in flight; the code draws a pale tracer streak behind it | 16 × 6 | centre | 2 at 16 fps, looping |
| `fx/sniper_impact` | The round landing on a foe (every foe it goes through) | 32 × 32 | centre | 5 at 20 fps, once |
| `hero/hero_menu_pose_sniper` | The diver holding it, for the briefing and home screens | 160 × 160 | as the other menu poses | 1 |
| `hero/hero_s0_stand_sniper` (optional) | Standing with it in hand, like `hero_s0_stand_rifle` | 80 × 80 (or wider if the gun needs it) | as the other stands | 4 |

- The code bounds the held gun to 36 world units long (the other guns: 28), so it reads longer than the rifle. Drawn length: 56–62 px of the 64 px frame.
- **Muzzle pixel:** the code uses `[60, 10]` (`shots.js` `WEAPONS.sniper.gun.tip`). If the drawn muzzle lands elsewhere, note the pixel and Claude moves it. For the optional stand sheet, give its muzzle pixel too (`STAND_MUZZLE` in `hero.js`).
- **The impact** is white-hot (`#F2F7F0`) with a short ring and a few chips flying off. It must stay smaller than a kill burst, because a round can land on two foes at once.

### 2b. The new diver model (same as the other guns, diver brief §4)

- `hero/gun_sniper`, 48 × 48 frames, drawn at final size: **36–40 px long** (the rifle and shotgun: 28–34). Gloved mint hands on the grip and the fore-end.
- **Five aim angles** (up, up-right 45°, right, down-right 45°, down), each `[rest, fire1, fire2, bolt1, bolt2, bolt3]`:
  - **fire1:** a big shove back and up, the brake venting;
  - **fire2:** settling back down, overshooting a pixel;
  - **bolt1:** the hand lifts the handle (anticipation);
  - **bolt2:** pulled fully back, the casing leaving;
  - **bolt3:** pushed home and locked, with a one-pixel settle.
  - 30 frames. Each frame's muzzle pixel goes in the manifest as `muzzle`.
- `hero/flash_sniper`, 3 frames: a long, narrow flash forward with two side puffs out of the brake vents. The biggest flash of the four guns.
- `hero/eject_sniper`, 4 frames: a long brass casing tumbling (spat out on bolt2).

That's 30 gun frames, 3 flash frames and 4 eject frames, plus §2a.

## 3. Order

1. `hero/hero_weapon_bolt_sniper` (5 frames) and its GIF: shot, kick, bolt cycle, at the real timing (0.30 s to the lift, 0.32 s of cycle).
2. `fx/sniper_impact`, `hero/shot_bolt_sniper`, `hero/hero_menu_pose_sniper`.
3. §2b with the other guns' K-02 batch.

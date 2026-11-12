# Diver skins: patterned suits over the same diver

**Status:** PROVISIONAL design, 2026-11-10. Nothing is built. Mathew picks which skins go ahead, and he judges them by playing.
**Roadmap:** Phase 1.3 Skins, second set (`docs/ROADMAP.md`). The first set (colourways) is built: C4 and C5 in `docs/2026-11-09-lab-career-design.md` §4.
**Mock-up:** `docs/art-ref/2026-11-10-skins-mockup.png`, script-repainted over the approved menu pose and `diver_side_idle` to show the concepts. It is not shippable art (§5 still applies).
**Mood reference:** a lineup of chibi fantasy pixel heroes (a scarfed swordsman, a gold paladin, a flame gunslinger, a vampire noble, a crystal knight, an elf archer, an ice mage). We use it for mood and variety only. None of those characters is recreated here: each skin below is a lab-issue containment suit that borrows a feeling from the lineup.

## The final wardrobe (locked by Mathew, 2026-11-10)

**Built (2026-11-10): K1 and K2.**
- `src/suits.js` has the eight wardrobe suits (`skin: true`, a flat fallback `ramp`, a two-colour `chip`, Dr. V's `line`), plus `SKIN_SHEETS`, `skinSheet` and `skinReady`. The six flat level colourways are retired: a career wearing one falls back to mint.
- `assets.js` `applySuit(suit)` keeps `hero/skins/*` out of the start-up load. Once a worn suit's 20 sheets and their bases are approved, it downloads that suit's art only and swaps it into the base diver sheets (same frames, anchor and slots). Otherwise it recolours with the ramp.
- The personnel file shows the wardrobe row (big diagonal swatches), the strain colours below it, and the worn suit's line. The board row uses the two-colour swatch, and the receipt says "SUIT ISSUED · …".
- Tests: `tests/suits.test.js`, `tests/skins.test.js`, plus updates to the result, career-screen, board and server tests.
- **Not built:** the turntable photo, which needs the approved 8-direction sheets.
- **Next:** K3, BURN TEAM's art. It waits for roadmap 0.6.

**This is the set to build. Everything below it (rounds 1–4, the tier ladder) is history.** Mathew picked eight suits and ranked them from coolest to least cool. The rank is the unlock order: the coolest suit is the hardest to earn. Dropped: COSMIC and KINTSUGI (too many white suits; Kintsugi read like Field Medic and Pit Crew). Mock-up, in rank order: `docs/art-ref/2026-11-10-wardrobe-final-mockup.png`. It's a script sketch over the approved art; the real sheets go through the pipeline in §5.

| Rank | Suit | Idea | Look | Visor | Unlock |
| --- | --- | --- | --- | --- | --- |
| 1 | GLITCH | a broken signal | pale grey suit with scanlines, body slices shoved sideways, a cyan and magenta RGB split round the outline, dead-pixel blocks. Animated: the slices jump every few frames. | terminal green | Clearance 50 |
| 2 | CHROME | material | mirror plates: a sky band, a white horizon line and a dark ground on every plate | violet mirror | Clearance 40 |
| 3 | BONE WHITE | glow, inverted | near-black plates with bone-white seams and rim light, white tank gauge | red | Clearance 30 |
| 4 | PIT CREW | livery | white with a red racing stripe and blue pinstripes over the helmet, number 07 on the shoulder, checkered shins, a red tank and rebreather | navy | Clearance 25 |
| 5 | CIRCUIT | a board | PCB-green plates, copper traces turning at right angles into silver solder pads, a black chip for a tank with silver pins | amber LED | Clearance 20 |
| 6 | FIELD MEDIC | logo | white plates, a red cross on the shoulder pad, a red helmet band and cuffs, a white tank with a red stripe | cyan | Clearance 15 |
| 7 | TAGGED | paint | matte black, splashed and dripping with neon pink, cyan and yellow | neon pink | Clearance 10 |
| 8 | BURN TEAM | glow | soot-black plates, ember seams, a scorched ring round the visor | gold-yellow | Clearance 5 |

- **All eight are on the visible Clearance track, in rank order** (Hades' Fated List and the Vampire Survivors unlock list: a goal you can see, paid for by playing). So the visible path always shows the next suit. They replace the six flat level colourways (HAZARD ORANGE … GOLD LEAF) on the track. The seven strain colourways stay, issued by their strain feats. The themed feats proposed in earlier rounds go back to giving titles only.
- **Levels:** 5, 10, 15, 20, 25, 30, 40, 50. Clearance 30 is new; the others are levels that already issued a suit. Level 50 is about seven months of daily play (roadmap 1.1), so GLITCH is a long-term mark.
- **The visor** changes colour per suit, but its shape and place stay the same.
- **GLITCH alone draws outside the outline.** Its RGB ghost and slices need their own alpha masks, so the checker's silhouette test is waived for it alone. Its slice jumps are tied to the frame number, never to the sim: it's render-only, so determinism is unaffected.
- **Art order:**
  - BURN TEAM is drawn first (K3): it's the first suit a player earns, and the simplest test of the pipeline.
  - GLITCH is drawn last, as the top prize with the extra animation work.
- **Readability to check in the floor-5 surge playtest:**
  - TAGGED and BURN TEAM are dark on a dark floor (their paint and glow carry them);
  - GLITCH's magenta sits next to enemy tells;
  - CHROME, PIT CREW and FIELD MEDIC are near-white, close to the hit flashes.

## The wardrobe, round 4 (superseded by the final wardrobe)

**This replaced round 3's list below.** Mathew kept six suits from round 3 and asked for four more on new ideas. Hazmat, Recon, Abyssal and Koi are dropped. Mock-up: `docs/art-ref/2026-11-10-wardrobe-round4-mockup.png`. It's a script sketch over the approved art; the real sheets go through the pipeline in §5.

| Suit | Idea | Look | Visor | Unlock (provisional) |
| --- | --- | --- | --- | --- |
| CHROME (Mathew's favourite) | material | mirror plates: a sky band, a white horizon line and a dark ground on every plate | violet mirror | Clearance 50 |
| BURN TEAM | glow | soot black, ember seams, scorched visor ring | gold-yellow | feat: a plasma-only clear |
| TAGGED | paint | matte black splashed and dripping with neon pink, cyan and yellow | neon pink | feat CATALYST (9 reactions in a run) |
| FIELD MEDIC | logo | white plates, a red cross on the shoulder pad, a red helmet band and cuffs, a red-striped tank | cyan | feat UNTOUCHED (clear without losing a heart) |
| PIT CREW | livery | white with a red and blue racing stripe, number 07 on the shoulder, checkered shins, a red tank | navy | feat RUSH ORDER (fast clear) |
| BONE WHITE | glow, inverted | near-black with bone-white seams and rim light | red | Clearance 20 |
| **COSMIC** (new) | a print | a galaxy inside the plates: indigo space, magenta and teal nebula, scattered stars, four-point bright stars | pale gold | Clearance 40 |
| **KINTSUGI** (new) | a repair | white porcelain plates with a fine blue pinstripe, broken and mended with gold-filled cracks | lapis blue | feat (new) LAST BREATH: clear the day on one heart |
| **GLITCH** (new) | a broken signal | pale grey suit with scanlines, slices of the body shoved sideways, a cyan and magenta RGB split round the outline, dead-pixel blocks | terminal green | Clearance 25 |
| **CIRCUIT** (new) | a board | PCB-green plates, copper traces that turn at right angles and end in silver solder pads, a black chip for a tank with silver pins | amber LED | feat BY THE BOOK (break all three boss layers with their counters) |

- **Why these unlocks:** KINTSUGI is beauty in breakage, so it's for surviving on one heart. CIRCUIT is the engineer's suit, so it's for solving the boss by the book. COSMIC and GLITCH fill the gaps on the level track. Clearance 5 and 10 keep their flat colourways, so early players still get something.
- **GLITCH breaks the silhouette rule on purpose:** its slices and RGB ghost draw outside the outline. Mathew dropped the "same rules" constraint for this round. The cost is that its frames need their own alpha masks, and the checker's silhouette test is waived for this one suit. It should animate too: the slices jump every few frames, as in Katana Zero's and Hyper Light Drifter's glitch effects.
- **Readability to check in the floor-5 surge playtest:**
  - COSMIC is dark on a dark floor (its nebula and stars carry it);
  - GLITCH's magenta ghost sits next to enemy tells;
  - CHROME, FIELD MEDIC, PIT CREW and KINTSUGI are near-white, close to the hit flashes.

## The wardrobe, round 3 (superseded by round 4)

**This section replaced the tier ladder (§1.3) and the five skins (§2).** Mathew's feedback after two rounds:
- the ladder suits all felt the same;
- keep BURN TEAM (round 1) and BONE WHITE (round 2);
- redesign the rest freely, with no shared formula: colourways, armour patterns, logos, a white medic with a cross on the arm.

So each suit below is built on a **different idea** (a logo, a pattern, a material, a livery, light, paint), and no two use the same trick. Mock-up: `docs/art-ref/2026-11-10-wardrobe-mockup.png`. It's script-repainted over the approved menu pose and `diver_side_idle`, so treat it as a sketch: the real sheets go through the pipeline in §5.

| Suit | Idea | Look | Visor | Unlock (provisional) |
| --- | --- | --- | --- | --- |
| BURN TEAM | glow | soot-black plates, ember seams, scorched visor ring | gold-yellow | feat: a plasma-only clear |
| BONE WHITE | glow, inverted | near-black plates, bone-white seams and rim light, white tank gauge | red | Clearance 20 |
| HAZMAT | pattern | gunmetal suit; yellow-and-black warning stripes on the shoulder, limbs and helmet crown; yellow tank | orange | Clearance 5 |
| RECON | pattern | digital camo blocks in olive, tan, brown and dark green | lime | Clearance 10 |
| FIELD MEDIC | logo | white plates, a red cross on the shoulder pad, a red band round the helmet, red cuffs, a white tank with a red stripe | cyan | feat UNTOUCHED (clear without losing a heart) |
| PIT CREW | livery | white suit, red racing stripe over the helmet with blue pinstripes, number 07 on the shoulder, checkered shins, a red tank and rebreather | navy | feat RUSH ORDER (fast clear) |
| KOI | organic pattern | cream plates with orange koi blotches and a few ink spots | gold | Clearance 35 |
| TAGGED | paint | matte black, splashed and dripping with neon pink, cyan and yellow paint | neon pink | feat CATALYST (9 reactions in a run) |
| ABYSSAL | light | deep-sea navy, rows of glowing cyan photophores along the plate edges, an angler lure off the helmet | teal | feat DEEP END (endless tier 20) |
| CHROME | material | mirror plates: a sky band, a white horizon line and a dark ground on every plate | violet mirror | Clearance 50 |

- **Why these unlocks:** each feat matches its suit's idea. The medic is for not getting hurt, the pit crew for speed, the abyssal for going deep, and the splatter for the most reactions. That's Brotato's and Vampire Survivors' habit of unlocks that fit what you did. The plainer patterns sit early on the level track, and CHROME, the rarest finish, is the C50 prize (Halo and Destiny put chrome and gold finishes at the top for the same reason).
- **The visor** may change colour per suit, but its shape and place never do.
- **The pieces that stick out** (the angler lure, the scarf) are slot pieces, so they need slice K5. Without one, ABYSSAL still reads from its lights.
- **The 14 flat colourways in the game today** stay as the fallback, worn until a wardrobe suit's sheets are approved. The strain colourways are untouched.
- **Readability to check in the floor-5 surge playtest:**
  - TAGGED and ABYSSAL are dark suits on a dark floor;
  - HAZMAT's stripes use a danger-tell yellow;
  - CHROME and FIELD MEDIC are near-white, next to white hit flashes.

## 0. What exists today (read before building)

- **14 colourway suits** (`src/suits.js`): STANDARD ISSUE (mint), seven on the Clearance track (levels 5–50) and seven issued by the strain feats. Each one is a five-colour ramp. At load, `assets.js` `applySuit` recolours every sheet matching `SUIT_SHEETS` (`hero/hero_s0_*`, `hero/diver_*`, `hero/hero_menu_pose*`).
- **Picking:** the personnel file (`src/ui/career.js`) has a SUIT ISSUE row of chips. A tap wears the suit (`storage.setSuit`, then `client.wear({ suit })`, then `applySuit`). Locked suits show their level ("C15"), or "?" if a feat issues them.
- **Server:** `server/src/career.js` stores one `suit` text id per account. `/me/wear` refuses a suit that `unlocksFor` (from `feats.js`) has not unlocked, and board rows carry the worn suit.
- **The 8-direction diver** (`docs/2026-11-08-art-brief-diver-8dir.md`): 5 drawn directions (`s se e ne n`, with `sw w nw` mirrored), 4 animations each (idle 6, run 8, dash 4, hit 3 frames). That makes 20 sheets and 105 frames, at 80 × 80 with the feet on `[40, 72]`. Every sheet has a `_slots` twin: one key-coloured pixel per slot per frame (helmet, armL, armR, back, legs, aura, grip).
- **None of the 20 `diver_<dir>_<anim>` sheets is marked `"approved"` in the manifest yet** (roadmap 0.6), so `hero.js` `diverSheet` still falls back to the older sheets in play. This decides the order of everything below: **a skin is a repaint of an approved base frame, so skin art can't start until 0.6 is approved.** A repaint of an unapproved base is thrown away when the base changes.

## 1. What a skin is

**A skin is a suit with its own drawn sheets: the same diver, the same silhouette and the same frames, repainted with a theme.** A colourway changes five colours. A skin changes the surface: plates, trim, wear, frost, soot, crystal. It's still one worn `suit` id. The picker, `storage.setSuit`, `/me/wear` and the board row all work unchanged.

Identity anchors, which every skin keeps exactly:
- the **silhouette**: the same alpha mask per frame, within a 3% tolerance for edge pixels;
- the **visor's shape and place**: the same pixels in every frame, with its one-pixel `#FFFFFF` glint. Its colour may change per suit (Mathew 2026-11-10: a gold-yellow visor on the Burn Team look). Mint keeps `#FF4500` / `#C42B00`;
- the **outline darks**: `#0B0A1F`, `#151324`, `#2A253E`;
- the **tank on the back** and the **helmet shape**.

This is Dead Cells' rule for outfits: the Beheaded's body, cape and colours change completely, but the flame head never does, so you always know who you are. Our flame head is the visor's shape: the same slit of colour in the same place, whatever its colour. Hades does the same with weapon Aspects: a different look on the same silhouette and moveset.

What a skin may change: the four suit colours (mint, mint shade, undersuit teal, rebreather lavender trio), up to 3 accent colours of its own, and the painted detail inside the silhouette. Each skin has at most 15 colours.

### 1.1 Repaint, not palette swap

A palette swap is what colourways already are, so a fourth "orange suit" adds nothing. A theme needs detail in places the mint ramp doesn't have: frost on the shoulders, ember seams, a stencilled crest. So each skin is a **repaint over the same silhouette**, made from the approved base frames (§4). Three things make that cheap to integrate:
- **Same frames, same timing.** Frame counts, `frameW`, `anchor`, `fps` and contact frames are copied from the base sheet's manifest entry. The animation code doesn't change.
- **Same slots.** A skin's sheets don't get new `_slots` files. They use the base sheet's slots, which stay correct because the silhouette is locked. So the gun grip, the item pieces on the paper doll and the dash and hit effects land where they do today.
- **Same mirroring.** `sw w nw` mirror `se e ne` as now. The brief's mirror-safe rule applies to the paint as well: no lopsided crest or one-shoulder emblem that would read wrong when flipped. The scarf in §2 is painted as a symmetric knot for that reason.

### 1.2 Silhouette additions (later, optional)

A trailing scarf, a crest plume or a frost spike sticks out of the silhouette, and that would break the slots and the checker. If a skin needs one, it's drawn as a **piece on an existing slot** (`back` or `helmet`), on the paper doll that `hero.js` already uses for item pieces: one small sheet per drawn direction, anchored with `pieceAnchor`, and drawn under any item pieces. This is slice K5, and none of the first five skins needs it to read.

### 1.3 The Clearance ladder: the Burn Team look, more detail per tier (Mathew, 2026-11-10)

*Superseded by round 3 (top of this doc): the ladder suits felt too alike. Only BONE WHITE is kept.*

Mathew liked BURN TEAM best: dark plates, glowing orange seams, and a gold-yellow visor. So **the Clearance-track suits become versions of that look**, with more detail at each tier. The first suit you earn is a clean version of it; GOLD LEAF at C50 is the one with the most thought and craft in it. This is how Destiny's armour ornaments and Halo Infinite's tiered coatings show seniority: the same base armour, with more emissive detail and finish the rarer it gets. It's also Hades' Aspects again: each step is more of the same idea, not a different character. Mock-up: `docs/art-ref/2026-11-10-suit-ladder-mockup.png` (script-repainted, so only a sketch of each tier).

| Tier | Adds (and keeps everything below it) | Suits |
| --- | --- | --- |
| 0 | today's flat suit | STANDARD ISSUE (mint, orange visor) |
| 1 | dark plates; seams glowing in the suit's colour; a recoloured visor | HAZARD (C5): orange glow, gold visor. DEEP NAVY (C10): blue glow, ice-cyan visor |
| 2 | + a rim light on the lit outer plate edges; glowing gauge lines on the tank | QUARANTINE (C15): lemon glow, lime visor. BONE WHITE (C20): white glow, red visor |
| 3 | + two-tone seams (bright core in the glow); an etched pattern on the plates | DECOMMISSIONED (C35): rust plates, red-orange glow, hazard chevrons on the limbs, amber visor |
| 4 | + gold-brown plates with engraved scrollwork; molten cracks with a bright core; an emissive tank core; a helmet crest fin; sparks drifting off the shoulders. In game, the cracks and tank core pulse slowly | GOLD LEAF (C50): gold glow and gold visor |

- **Every tier step is visible on a phone at 1×**, so a player can tell a C35 diver from a C20 diver on the board's photo and in a shared clip. Each tier adds one new kind of detail, never just more of the last one.
- **The strain suits (7)** sit at tier 3, each with its boss's own motif in place of the chevrons. For example: SENTINEL STEEL gets circuit traces, HIVE ROSE honeycomb, PRISM VIOLET crystal facets, MAW CRIMSON rib lines, PYRO EMBER magma cracks, VECTOR LIME arrow chevrons, and RIME BLUE frost. They're earned by a hard feat, so they get as much detail as a high level does.
- **The five themed skins in §2** are held to the same bar: at least tier-3 detail, each with a motif of its own (BURN TEAM's ember seams, CRYO TECH's frost, and so on).
- **Readability risk:** dark plates on a dark floor. The glow seams carry the diver at tiers 1–2. If the floor-5 surge playtest loses the diver, tier 1 gets the tier-2 rim light too.
- **What this means for the code:** tiers 1–2 could be made in code, as an extension of `recolourPixels`. But the repaint pipeline (§5) is what gives each tier its hand-drawn detail, and Mathew asked for more uniqueness, not more recolouring. So every ladder suit becomes a skin with its own sheets. The flat colourways stay as the fallback until a suit's sheets are approved.

## 2. Five skins (pick any)

*Superseded by round 3 (top of this doc). Only BURN TEAM is kept.*

Each skin is a themed suit with a lab requisition name, in the lab's voice. Every one is still recognisably the diver: same helmet, same visor shape, same tank. The "mood" column says which part of the reference image it borrows a feeling from. Nothing else is borrowed.

| id | Name | The suit | Mood | Colours (main / shade / deep, + accents) | Unlock |
| --- | --- | --- | --- | --- | --- |
| `veteran` | FIELD VETERAN | A long-serving suit: chipped bone-white plates, scratched paint, patched knees, and red hazard tape knotted at the collar like a scarf (painted, symmetric). | the scarfed swordsman | `#D8D2C2` / `#A89F8A` / `#3A3630`, + tape red `#C8323C`, tape shade `#8A1E28` | Clearance 25 (visible) |
| `warden` | RIOT WARDEN | A heavy containment-response suit: gunmetal plates with brass trim, a riveted breastplate with the lab's stencilled crest, thicker painted shoulder plates. It reads armoured. | the gold paladin | `#6E7A8A` / `#4A5462` / `#1E232B`, + brass `#C9A24A`, brass shade `#8C6E2C` | Clearance 40 (visible) |
| `incinerator` | BURN TEAM | A fire-suppression suit that has done its job: soot-black plates, ember-orange glow along the seams, a scorched heat ring around the visor. | the flame gunslinger | `#3A3438` / `#26222A` / `#151324`, + ember `#FF7A2E`, ember shade `#B8461A` | feat BURN TEAM: clear with a plasma-only build |
| `frostbite` | CRYO TECH | A cold-storage suit crusted with frost: pale ice plates, white rime on the shoulders and helmet crown, and small ice ridges painted along the arm plates. | the ice mage | `#BFE6F5` / `#86BCD6` / `#1F3A4D`, + frost `#F2FBFF`, ice shade `#5E93B0` | feat COLD STORAGE: clear with a cryo-only build |
| `specimen` | SAMPLE 0 | A suit the nanites have started to claim: violet-black plates with faceted crystal growing through the seams at the shoulders and shins. The lab files the suit, not the diver. | the crystal knight | `#3C2E5A` / `#271E3E` / `#151324`, + crystal `#B98CFF`, crystal light `#E2D2FF` | feat SWARM HOST: clear with a nanites-only build |

Reserves, if Mathew wants more later: NIGHT SHIFT (oxblood and black formal suit, high painted collar seal; mood: the vampire noble; unlock: a radiation-only clear), OVERGROWN (moss-grown field-botany suit with leaf patches; mood: the elf archer; unlock: a gravity-only clear).

Readability rules, checked per skin in the review gallery and the floor-5 surge playtest:
- **Off the danger tells.** No large area of the danger yellow. BURN TEAM's ember is kept to thin seams, because Pyroclast's fire hazards are orange.
- **Off the enemies.** No skin may share its main colour with an enemy body. SAMPLE 0 must read apart from the Prism Core's violet layer: its large areas are near-black, with violet only on the crystals.
- **Contrast.** Contrast against every floor is at least as high as mint's. This is the colourway test, run on the skin's main colour.
- **Apart from the colourways.** Each skin's main colour is at least 45 RGB from the closest colourway (the existing pairwise test). CRYO TECH against RIME BLUE is the close one, and its frost texture is what tells them apart.

### 2.1 "Characters" without changing the run

Mathew asked for skins *and characters*. Brotato and Vampire Survivors characters change stats and starting weapons, and that is exactly what principle 1 forbids in a shared ranked daily: everyone dives the same run. So **a character here is a personnel file, not a stat block.** Each skin comes with a diver number and one dry line from Dr. V, shown under the photo in the personnel file:
- FIELD VETERAN, "Diver 07. Requested the old suit back. Request granted."
- RIOT WARDEN, "Diver 12. Issued plating rated for a breach. Has not needed it. Yet."
- BURN TEAM, "Diver 03. Scorching is cosmetic. The suit insists."
- CRYO TECH, "Diver 21. Do not leave in cold storage."
- SAMPLE 0, "Diver ??. The suit came back. Filed as a specimen."

The voice is the lab's (principle 8): clinical, dry, no exclamation marks. The lines are cheap, they make each skin feel like someone, and they change nothing in the sim.

## 3. Unlock rules (borrowed)

| Rule | Borrowed from | Here |
| --- | --- | --- |
| A visible long track, so there's always a next goal | Hades' Fated List of Minor Prophecies: a list you can read, paid out for playing the game you already play. Vampire Survivors' unlock list. | FIELD VETERAN at Clearance 25 and RIOT WARDEN at 40 sit on the level track, between DEEP NAVY (10)…BONE WHITE (20) and DECOMMISSIONED (35)…GOLD LEAF (50). Shown locked with the level ("C25"). |
| An unlock for winning a run a particular way | Brotato: each character's challenge is to win a run with that character, and several characters unlock by winning with another one. Vampire Survivors: characters unlock for in-run feats. | Three element-purist feats (new in `feats.js`): clear the day with at least 3 items of that one element and no other element (kinetic items are neutral, as the existing PURIST feat does). Each feat issues its themed skin. |
| What it takes stays hidden until you have it | Dead Cells: outfit blueprints drop from things you haven't met yet. Our principle 5. | A feat-issued skin shows "?" in the picker, with a dark silhouette of the diver and no name, until its feat is earned. The existing colourway rule. |
| Pay out at the moment it happens | Hades' end-of-run tally, Vampire Survivors' results screen | The level-up stamp and receipt already name new suits ("SUIT ISSUED · BURN TEAM"). No new screen. |
| Never a stat | principle 1, and the Slay the Spire daily | Skins are render-only. A test proves the sim result is byte-identical whichever suit is worn. |

Why element-purist and not "kill X 5 times": the strain feats already issue the seven strain colourways, and an element clear asks for a *build decision* (principle 3). It changes how you pick from the reel, so the skin is proof you played a certain way, as Brotato's per-character wins are. It's also slow on purpose: a given day's pool may not offer enough of one element, so these are weeks-long goals. If playtests show one element almost never assembles, the threshold drops from 3 items to 2 for that element, never for the others' sake.

No currency. The roadmap says no spendable currency until playtests ask for one, so there's no Collector and no shop (Dead Cells and Brotato have one; we don't need one for five skins).

## 4. Choosing and showing it in the lab

**The personnel file (`src/ui/career.js`).** The SUIT ISSUE section gets two rows:
- **COLOURWAYS:** the existing chips, unchanged.
- **PATTERNS:** five larger tiles (48 × 56), each showing frame 0 of the skin's `s` idle at 0.6× scale. A locked tile on the level track shows the base diver as a dark silhouette with "C25". A feat-issued one shows the silhouette with "?".

A tap on an unlocked tile wears it, the same one-tap behaviour as the chips (one thumb, principle 7). The worn skin and a worn colourway are the same `suit` field, so wearing a skin takes off the colourway and the reverse. You never combine them, as with a Hades Aspect: you pick one look, not a mix.

**The photo at the top of the file** shows the worn suit turning: the idle in `s`, `se`, `e`, `ne`, `n`, one second each. That's the turntable shown in Dead Cells' outfit menu, and here it's also a free check that all five directions loaded. The diver number and Dr. V's line sit under it.

**Elsewhere:**
- The home tank and in-run diver wear it.
- The board row's chip uses the skin's main and first accent colour, split diagonally, so a skin reads apart from a flat colourway chip.
- The share card keeps its silhouette, as today.

## 5. Art pipeline (per skin, per sheet)

This builds on the 8-direction brief's procedure, §2.3–§2.4. The same rules apply: no code-drawn bodies, no dither, provenance kept, Mathew approves.

1. **Skin brief (Claude):** the paragraph from §2, the skin's palette table (fixed anchors + remapped roles + accents), and three "do not" lines: no new silhouette pixels, the visor keeps its shape (its colour comes from the palette), nothing lopsided.
2. **S-0 skin model sheet (Gemini):** inputs are the approved diver model sheet (`docs/art-ref/diver-model-sheet.png`), the 160 px detail reference and the skin brief. Output is the 5 idle poses repainted in one image. **Mathew approves S-0** before any animation. Its hash is written to `docs/art-ref/skins/<id>.approved`.
3. **Per sheet (Gemini), 20 sheets:** inputs are the approved *base* strip (`hero/diver_<dir>_<anim>.png`), the S-0 pose for that direction and the palette. Output is the whole strip in one image ("repaint this strip, keep every outline pixel where it is"). This works better than drawing from scratch: the model only paints inside lines that already exist.
4. **Mechanical clean-up (scripts allowed, as in the brief):**
   - slice;
   - key out the background;
   - snap to the skin palette;
   - shift whole frames so the feet sit on `[40, 72]`;
   - then **alpha-lock**: clear any opaque pixel outside the base frame's mask, but only if the checker's tolerance would pass anyway. It never paints pixels in.
5. **Checker, `tools/check_skin.py` (new, built on `check_diver.py`):** every frame against the *base* frame:
   - alpha IoU ≥ 0.97;
   - same anchor;
   - visor mask overlap ≥ 0.9 (identity);
   - palette within the skin's ≤ 15 colours;
   - outline share within 0.05 of the base;
   - detail ≥ 0.45 and dither ≤ 0.05 (the brief's limits);
   - `raw.png` provenance present;
   - base sheet approved, and S-0 hash matches.
6. **Register unapproved** as `hero/skins/<id>/diver_<dir>_<anim>.png` in `assets/manifest.json`, with no `_slots` file (slots are taken from the base). Review pack in `assets/hero_review/skins/<id>/<sheet>/`: 1× and 4× frames, GIFs, and an onion skin over the base frame.
7. **Menu poses:** the four `hero_menu_pose_*` (160 px) are repainted the same way in one extra batch. Until then the menu shows the base pose recoloured with the skin's main and accent colours through the existing `recolourPixels`.

The cost is 105 frames + 5 S-0 poses + 4 menu poses per skin, in about 25 image generations. Make one skin end to end first (K3) and measure the real rejection rate before committing to all five.

## 6. Code shape (for when it's built)

- `src/suits.js`: a suit gains `sheets: "skins/<id>"` (a skin) in place of `ramp`, plus `chip: [main, accent]`, `diver: "07"` and `line`. `suitRamp` keeps returning a ramp for colourways. A skin's ramp is mint, so the base sheets it doesn't cover (the legacy `hero_s0_*` pieces) are left as they are.
- `src/render/assets.js`: `applySuit(suit)` restores the base sheets for a skin and **lazily loads only that skin's 20 sheets**, so you never download all five on a phone.
- `src/render/hero.js` `diverSheet`: prefers `hero/skins/<worn>/diver_<d>_<a>` when it's approved, else the base sheet.
- **A skin is drawn only when all 20 of its sheets are approved.** No half-dressed diver. Until then the suit is still issued and worn, in its flat fallback colours (its `ramp`). *(As built in K1, 2026-11-10: this replaced "not offered until approved", so that reaching C5 still issues something.)*
- `src/feats.js`: three purist-element feats. `unlocksFor` gains the skins, so the server's `/me/wear` and board checks pick them up with no schema change: `suit` is already a text id.
- Not touched: `src/combat.js`, `src/world.js`, `src/offers.js`, `src/render/draw.js`. No sim file imports `suits.js` (the existing determinism rule).

## 7. Build slices

| Slice | What | Tests | Phone playtest target |
| --- | --- | --- | --- |
| K1 Skin plumbing | `suits.js` skin entries, lazy skin load in `assets.js`, `diverSheet` swap, PATTERNS row and turntable in the personnel file, review view in `tools/review-views.mjs` | <ul><li>a skin with any missing or unapproved sheet is not offered and `setSuit` refuses it</li><li>a skin's manifest entries copy the base's frames, `frameW` and anchor</li><li>no skin ships a `_slots` file</li><li>the run result is identical under mint, a colourway and a fixture skin (determinism)</li><li>a locked feat skin renders "?" with no id or name in the DOM</li></ul> | open the file, see the PATTERNS row with locked tiles |
| K2 Unlocks | the final wardrobe's eight suits on the Clearance track (C5…C50) in place of the six flat level colourways; Clearance 30 added; Dr. V lines | <ul><li>a bot history reaching C50 issues all eight suits in rank order</li><li>the strain colourways still come from their feats</li><li>the server refuses to wear a locked suit</li><li>the receipt names "SUIT ISSUED · …"</li><li>a player who already wears a retired colourway falls back to mint</li></ul> | reach C5 in a dev history and see BURN TEAM issued |
| K3 First skin art | `check_skin.py`, S-0 then 20 sheets for one skin (BURN TEAM: the first suit a player earns and the simplest test of the pipeline; GLITCH, with its animated slices, is drawn last) | checker PASS on all 20; Mathew approves | wear it through a floor-5 surge: is the diver still the easiest thing to find on screen? |
| K4 Remaining skins | One skin per slice, in Mathew's order | the same checker and approval | the same surge check, plus the BURN TEAM on Pyroclast and SAMPLE 0 on Prism Core days |
| K5 (optional) Silhouette pieces | the scarf tail or crest as `back` / `helmet` slot pieces | the piece sits on the slot in all 8 octants (render test) | only if a skin reads flat without it |

**Order and dependency:** K1 and K2 are code only, and can be built now against fixture sheets. K3 waits for roadmap 0.6 (the 20 base diver sheets approved), because every skin frame is a repaint of an approved base frame.

## 8. Calls made here for Mathew to playtest or overrule

- A skin is a repaint inside the locked silhouette; the visor keeps its shape but may change colour (Mathew's call, 2026-11-10).
- Final wardrobe: eight suits on the Clearance track in Mathew's rank order: GLITCH (C50), CHROME (C40), BONE WHITE (C30), PIT CREW (C25), CIRCUIT (C20), FIELD MEDIC (C15), TAGGED (C10), BURN TEAM (C5). They replace the flat level colourways; the strain colourways stay.
- Skins and colourways are one worn choice, not combined.
- "Characters" are personnel files with a line of flavour, never stats, because the daily is shared.
- Two skins are on the visible level track, and three come from hidden element-purist feats.
- The first skin to draw is FIELD VETERAN, as the cheapest test of the pipeline.

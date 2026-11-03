# Art brief: item icon revamp (all 45 items)

**For:** the art agent (Gemini). **From:** Mathew, via Claude. **Status:** provisional; Mathew judges by playtest.

**Read first:** `docs/2026-11-02-art-brief-sprite-quality.md`. Its rules all apply here:
- draw by hand at the final pixel size, never shrink a picture down;
- keep the colour roles;
- show key art first, before full batches;
- stay in your lane.

## 1. What we want and why

Mathew: the items "lack detail"; they should be "a bit more flashy, feel cool".

Today's icons are 24×24. Each is a single object with flat shading, and at that size an icon has room for an idea but not for detail. The games we compare against give every item one strong, readable object with real form and light:
- Hades' boon icons;
- Slay the Spire's relics;
- The Binding of Isaac's items, where each sprite is a joke you get at a glance.

Two parts of "flashy" are **not** in the icon, and Claude is building them in code:
- **Rarity treatment, as in Balatro.** Balatro gives the same card art Foil, Holographic and Polychrome shine. Ours will be:
  - rare: a slow light sweep;
  - prismatic: a rainbow sheen;
  - mythic: an animated foil with sparkles.

  So do **not** paint rarity frames, glows or rainbow borders into the icon.
- **Card motion:** tilt on press, a pop when a card locks in the reel, and level pips.

## 2. The standard for every icon

1. **Size.** 32×32, one frame, anchored at the centre.
   - Cards show it at 3× (96 px), the inventory strip at 1×. The tiles already size themselves from the art, so no code change is needed when they land.
   - Set `"frameW": 32, "frameH": 32` in the manifest.
2. **One object.** A tangible thing you could pick up, filling about 80% of the frame, never a symbol or a diagram (as your own art rules say).
3. **Form and light.**
   - Light from the top left.
   - A 3–4 step value ramp on each material.
   - A 1 px rim light on the top edges.
   - A 1 px ink outline (`#07060F`) all round.
   - No anti-aliased fringe; alpha is 0 or 255.
4. **Element accent.** An element item carries its element colour as an accent, about 15–25% of the pixels, never the whole thing:

   | Element | Colour |
   |---|---|
   | Plasma | `#FF8A1A` |
   | Radiation | `#A8FF3E` |
   | Nanites | `#C06BFF` |
   | Cryo | `#7FE6FF` |
   | Gravity | `#4D7BFF` |

   Kinetic items use metal, bone and flesh tones.
5. **Never danger yellow.** No `#F4E04D`; it is reserved for attack warnings. Use a warmer gold if you need gold.
6. **It reads at 32 px.**
   - Fill it solid black: the silhouette alone should tell it apart from every other icon.
   - Two items that do similar things should still look clearly different.
7. **A little humour.** The names are gross lab jokes (Rage Juice, Beefcake Gland). The icon should land the joke, as Isaac's do.

## 3. Concepts, one per item

These are starting points. If a stronger image lands the same joke and reads at 32 px, propose it on the review sheet.

**Common**
| Item | Concept |
|---|---|
| Rage Juice | A crushed juice box, its bent straw venting red steam; the liquid boils at the cap |
| Beefcake Gland | A raw steak-pink gland inside a clear bubble, with two pearls orbiting |
| Fizzy Legs | A shaken soda can with frog legs, foam bursting from the tab |
| Daisy Zapper | A wilted metal daisy whose petals are coiled wire, a Nanite-violet spark jumping between two of them |
| Needle Nose | A long syringe nose-cone, the tip glinting, a thread trailing out the back |
| Boing Bullets | A dart compressed on a fat steel spring, about to launch |
| Smoldering Spit | A spittoon with a blob of molten orange spit on its lip, smoke curling up |
| Pocket Boom | A grenade poking out of a lab-coat pocket, pin half pulled |
| Skid Marks | A worn boot sole with a smouldering orange tread print behind it |
| Bloodlust Meter | A cracked pressure gauge with a red needle past the last mark |
| Desperado Dose | An auto-injector with two heart-shaped windows, one empty |
| Rusty Hook (new) | A barbed hook of corroded steel on a frayed cable, rust flaking, one bead of red on the barb |
| Toxic Drool (new) | A specimen jar with its lid cracked, Radiation-green drool spilling over the rim, bubbles inside |

**Rare**
| Item | Concept |
|---|---|
| Prism Splitter | A cut crystal prism splitting one dart into two Cryo-blue shards |
| Frostbite Fang | A single fang of ice, frost creeping along it, a cold vapour wisp |
| Chain Gang Grin | A set of dentures linked by a chain, a violet arc running along the links |
| Pilot Light | A gas burner nozzle with a tall, steady Plasma-orange flame, white at its core |
| Overcharged Spleen | A spleen with jumper cables clamped to it, sparking |
| Cheetah Glands | A spotted gland with tiny sneakers, motion lines behind |
| Lucky Tooth | A gold-capped molar on a string, a four-point glint |
| Revenge Pinata | A cracked lab-rat pinata spilling candy and shrapnel |
| Fountain Fangs | Vampire fangs set into a small drinking fountain, red water arcing |
| Mini-Me Maker | A tiny helmeted diver figure half out of a gumball machine |
| Quake Boots | A heavy hydraulic boot stomping, cracks spreading under the sole |
| Veteran's Itch | A battered medal pinned to a patch of scratched-raw skin |
| Glass Cannon Heart | A glass heart with a cannon barrel through it, one crack |
| Barnacle Boots (new) | A diving boot crusted with barnacles, the sharp edges scored red where they cut |
| Plague Pustule (new) | A swollen green-violet boil in a petri dish, about to burst, spore dots drifting off |
| Popped Rivets (new) | A buckled hull plate with three rivets flying out of it, sparks behind each |

**Prismatic**
| Item | Concept |
|---|---|
| Bullet Hose Gland | A gland wired to a rotary barrel, spent casings tumbling |
| Crit Cathedral | A tiny gothic cathedral with a crosshair rose window |
| Wrecking Skull | A skull with a wrecking-ball chain through its eye sockets |
| Ricochet Rapture | A dart bouncing in a zig-zag between three small mirror plates |
| Skewer Storm | Three darts skewering a row of tiny barrels |
| Volcano Burp | A belching stomach shaped like a volcano, lava at the mouth |
| Phase Stomp | A boot stamping through a ring that warps space, the ring a translucent ghost |
| Level-Up Lunacy | A brain in a jar with a rising bar graph on the glass |
| Kill Spree Fever | A thermometer bursting at the top, the mercury blood-red |
| Last Gasp Glory | A cracked oxygen mask, the last bubble rising, gold light inside it |
| Meltdown Core (new) | A cracked reactor rod glowing Radiation green from inside, white-hot seams, steam venting; no yellow warning stripes |

**Mythic**
| Item | Concept |
|---|---|
| Echo of Violence | Two overlapping fists, the second a delayed after-image |
| Black Hole Burps | A gaping mouth swallowing a tiny swirl of stars |
| Midas Apocalypse | A gold-dipped skull with gold dripping off its jaw |
| Shadow Legion | A diver silhouette with three shadow copies fanning out behind |
| Immortal Meat Pact | A slab of meat sealed with a wax seal, three heart pips on the seal |

## 4. How to deliver

1. **Key art first.** Deliver the six new items plus three existing ones (Rage Juice, Pilot Light, Black Hole Burps) as a review sheet.
   - Show each at 1× and 3×, next to today's icon, on the card background `#0B0A1F`.
   - Add the black-fill silhouette for each.
2. **Wait for approval.** Mathew approves or redirects the style before the rest are drawn.
3. **Then the rest, in rarity batches.** Commons first, then rares, prismatics and mythics. Each batch passes `python3 tools/verify_art_guardrails.py`.
4. **Scope.** Icons go in `assets/icons/icon_<id>.png`, with their manifest entries. Don't change any card or UI code. The rarity shine and card motion are Claude's.

## 5. Later: item effects in play

Once the icons are approved, the most visible items will get decorative effect sprites. The code-drawn rings and lines stay underneath, so the art never misrepresents a hit. Claude will list these hooks in `docs/ART-HOOKS.md` when the code for each is ready:
- a rupture burst;
- a toxin puff;
- rivet shards;
- a barnacle scrape on dash.

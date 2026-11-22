// Augment library and stat aggregation.
//
// Health is whole hearts: base 5, capped at MAX_HEARTS; each maxHp mod rounds to whole hearts after its level factor.
// Mods (additive): damagePct, fireRatePct, crit, critMult, maxHp, speedPct, dashCdPct.
// Owned level factor: L1 x1, L2 x2, L3 x2.6 (applies to all of an augment's mods;
// combat.js (Task 6) should apply the same factor to hook numbers via levelFactor()).
//
// kinds: stat {stats} | onHit/onKill/onDash {hooks, optional stats}
//   | conditional {when:"heartsAtMost"|"hpFull"|"missing", value?, half?, mods}   (missing: mods x missingShare, Desperado Dose)
//                                                                                          (heartsAtMost: ctx.hearts <= value, or <= half of ctx.maxHearts when
//       half and that is higher; hpFull: every heart full)
//   | scaling {per:"kill"|"tier"|"level", mods (per unit), cap (max units)}
//   | shield (no stats: world.js gives the diver a bubble that absorbs one hit and regrows; Beefcake Gland)
//   | rage {dur, modLevels[L]} (for dur s after a heart is lost; ctx.hurtAgo)   scaling per "hurt": hearts lost this run (ctx.heartsLost)
// Defence and helpers (docs/2026-11-07-defense-utility-items-design.md, ported 2026-11-19; world.js runs them). Hook numbers use factorFor:
//   | dodge {dodge, callus?{per,dur}, slick?{speed,dur}}  (a chance to shrug a hit off, capped at world.js DODGE_CAP; Callus Patch, Slick Mucus)
//   | perHeart {mods}  (mods per max heart; Heavy Heart)    | drones {drone{dmgMult,down}} (level = drones; Drone Dock)
//   | colossus {colossus{scale,dps,push}} (bigger, every hit costs at most 1 heart, touch hurts grunts; Colossus Gland)
//   | plant {mods,time,decay} (standing still fills a charge over `time` s, ctx.plant 0-1; moving drains it in `decay` s)
//   | sentry {sentry{still,n,life,dmgMult,range,gap}} (standing still `still` s grows a turret, up to n)
//   onKill: spores{chance,dur,cap,dmgMult} (the foe rises as a ghost ally that drifts to foes and shoots)
//   onHurt: retaliate{radius,dmgMult,push} (a hit that costs a heart blasts back; Retaliation Gland)
//   onDash: bodySlam{perHeart} (each foe the dash passes takes perHeart x damage per max heart; Body Slam)
//   scaling every: units count in steps of `every` (Thick Hide: +1 heart per 2 floors survived)
//   | lastStand {frenzy:{dur, regenEvery, mods}} (world.js: a killing blow starts Fight For Your Life instead; ctx.frenzy adds mods)
//
// Hook effect vocabulary (for combat.js):
//   onHit : chain{n,dmgMult} pierce{n} lance{reach,width,dmgMult} bounce{n} split{n,dmgMult} burn{dps,dur} slow{pct,dur} doubleHit{dmgMult}
//   onKill: explode{radius,dmgMult,shove?} gild{n,radius,dur,mult,shards,shardMult} heal{every} (+1 heart every N kills) helper{every,max,dur,dmgMult} (a gunbot every N kills) blackHole{radius,dur,dps,r0?,coreMult?,pull?} (r0: grows to radius; coreMult: holds the core)
//   onDash: shockwave{radius,dmgMult} clones{n,dur} trail{dps,dur} dashRupture{amount} (each foe the dash passes through)
//           rift{window,dmgMult} (the next dash rewinds along your path) bloodrush{dmgMult,chain,snap} (dash kills refresh the dash)
//   burn, trail and blackHole dps are written at base damage (10); combat.js scales them with the build's damage
//   onHit : build{status,amount} (status buildup)   onKill: spread{share}   onStatus: spray{radius,amount} expose{mult,dur}
//   passive (every frame, combat.js tickPassives): aura{radius,dps} wake{radius,dps,dur,step} orbit{n,r,spin,dmgMult,gap} steady{still,dmgMult,beam,reach,width}
// requires: [ids]: only offered once one of them is owned (offers.js offerable; Hades-style prerequisites).
// One card per mechanic (docs/2026-11-09-item-rework-plan.md, slice R1): a hook may carry levels: [L1, L2, L3] overrides (counts, radii,
// base damage) and a stat card statLevels: [L1, L2, L3]; the level factor still multiplies damage-like numbers on top (hookAt, statsAt).
// A retired card (retired: true, mergedInto: id) stays readable for history, saves and the archive, but is never offered.
import { levelStats } from "./progression.js";
import { pow } from "./dmath.js";

export const TIERS = ["common", "rare", "prismatic", "mythic"];
// Stand-still items brace you (tuning pass 2026-11-19, Mathew: standing still gets you shot for nothing): after `still` s without moving or
// dashing, the next hit is blocked, at most once every `cd` s (world.js hurtPlayer). After Brotato's and Risk of Rain 2's stand-still payoffs.
export const BRACE = Object.freeze({ still: 0.6, cd: 4, ids: Object.freeze(["plant-and-charge", "sentry-spawn", "deadeye-stance"]) });
export const MAX_HEARTS = 10;
// Each level must be felt (Mathew 2026-11-18): was 1 / 1.6 / 2.2.
export const LEVEL_FACTOR = [0, 1, 2, 2.6];
export const levelFactor = (lvl) => LEVEL_FACTOR[Math.min(3, Math.max(1, lvl | 0))];
// Mythics, run-long scaling cards and low-heart cards keep the gentler curve: their base numbers already carry a run, and at the full curve bosses melted.
export const GENTLE_LEVEL_FACTOR = [0, 1, 1.6, 2.2];
const gentle = (card) => card?.tier === "mythic" || card?.kind === "scaling" || card?.kind === "conditional";
// A merged card (R1) states every number it uses at every level, so the level factor never applies to it (factorFor): its L3 is
// exactly the absorbed card's base numbers. Stacking the factor on top made merged cards outgrow what they replaced (2026-11-09).
export const factorFor = (card, lvl) => (card?.statLevels || card?.hooks?.some((h) => h.levels) ? 1
  : gentle(card) ? GENTLE_LEVEL_FACTOR[Math.min(3, Math.max(1, lvl | 0))] : levelFactor(lvl));

export function baseStats() {
  return { damage: 10, fireRate: 3, crit: 0.05, critMult: 2, maxHp: 5, speed: 140, dashCd: 1.6 };
}

const A = (id, name, tier, icon, line, kind, extra) => ({ id, name, tier, icon, line, kind, ...extra });
const stat = (id, n, t, i, l, stats) => A(id, n, t, i, l, "stat", { stats });
const hit = (id, n, t, i, l, hook, stats) => A(id, n, t, i, l, "onHit", { hooks: [{ hook: "onHit", ...hook }], ...(stats ? { stats } : {}) });
const kill = (id, n, t, i, l, hook, stats) => A(id, n, t, i, l, "onKill", { hooks: [{ hook: "onKill", ...hook }], ...(stats ? { stats } : {}) });
const dash = (id, n, t, i, l, hook) => A(id, n, t, i, l, "onDash", { hooks: [{ hook: "onDash", ...hook }] });
const cond = (id, n, t, i, l, when, value, mods, extra = {}) => A(id, n, t, i, l, "conditional", { when, value, mods, ...extra });
// cap = max counted units, keeps growth sane (kill 150, tier 6, level 30 by default).
const scale = (id, n, t, i, l, per, mods, cap) => A(id, n, t, i, l, "scaling", { per, mods, cap });
// onStatus: fires when a status (rupture, toxin) triggers on an enemy (status.js; design 2026-11-02 V2).
const onStatus = (id, n, t, i, l, hook) => A(id, n, t, i, l, "onStatus", { hooks: [{ hook: "onStatus", ...hook }] });
// Movement items (Mathew 2026-11-08: items should change how you attack, not add percentages). The one held gun stays; each asks for a
// different way to swim, after Vampire Survivors' Garlic, Santa Water and King Bible and Brotato's stand-still builds.
const passive = (id, n, t, i, l, hook) => A(id, n, t, i, l, "passive", { hooks: [{ hook: "passive", ...hook }] });

// Item pass I2 (docs/2026-11-11-item-pass-design.md §5): every dash card's L2 also cuts the dash recharge (the rework plan's R2), so stacking
// dash cards means dashing more. dashCdLevels[L-1] adds to dashCdPct in buildStats, outside the level factor.
const DASH_CD_LEVELS = [0, 0.12, 0.12];

export const AUGMENTS = [
  // ---- common ----
  // Item pass I2b (Mathew 2026-11-11: "a flat 20% feels like a non-item"): getting hit enrages you for dur s, +20/30/40% damage, fire rate
  // and speed by level (rage: modLevels, outside the level factor). After Risk of Rain 2's Red Whip turned around and Hades' Privileged Status:
  // a risk card, not a percentage. It was +20/35/50% damage, absorbing Overcharged Spleen and Wrecking Skull.
  // Uptime pass 2026-11-21: a skilled diver spends 0-5% of a floor within 3 s of a hit (Zane's 28:46 run, the gamer bot 11%), so the window is
  // 5 s and the rage hits about twice as hard. Was 3 s at +20/45/80% damage.
  A("rage-juice", "Rage Juice", "common", "🧃", "Getting hit enrages you for 5s", "rage", { dur: 5,
    modLevels: [{ damagePct: 0.5, fireRatePct: 0.4, speedPct: 0.2 }, { damagePct: 0.9, fireRatePct: 0.7, speedPct: 0.3 }, { damagePct: 1.5, fireRatePct: 1.1, speedPct: 0.4 }] }),
  A("beefcake-gland", "Beefcake Gland", "common", "🥩", "A bubble blocks one hit, then regrows", "shield"), // world.js SHIELD_REGROW: §12.4
  // Dash split (Mathew 2026-11-12): Fizzy Legs is the plain dash-cooldown card again, -15/24/35% by level; the held dashes it carried
  // since item pass I2 moved to Bubble Bladder (rare).
  { ...stat("fizzy-legs", "Fizzy Legs", "common", "🫧", "Shorter dash cooldown", { dashCdPct: 0.15 }),
    statLevels: [{ dashCdPct: 0.15 }, { dashCdPct: 0.3 }, { dashCdPct: 0.45 }] },
  hit("daisy-zapper", "Daisy Zapper", "common", "⚡", "Hits arc to one nearby foe", { effect: "chain", n: 1, dmgMult: 0.6, levels: [{ n: 1, dmgMult: 0.6 }, { n: 3, dmgMult: 1 }, { n: 5, dmgMult: 1.6 }] }), // absorbs Chain Gang Grin. L2/L3 0.55/0.6 -> 0.6/0.75 (Mathew 2026-11-09)
  hit("needle-nose", "Needle Nose", "common", "NN", "Shots become plasma lasers", { effect: "lance", reach: 200, width: 6, dmgMult: 1.25, targetMult: 0.5,
    levels: [{ reach: 200, width: 6, dmgMult: 1.25, targetMult: 0.5 }, { reach: 260, width: 8, dmgMult: 1.9, targetMult: 0.9 }, { reach: 340, width: 10, dmgMult: 2.6, targetMult: 1.25 }] }), // playtest 2026-11-12 ("really weak"): the lance also sears the dart's own target, after Nuclear Throne's laser pistol // absorbs Skewer Storm. Was pierce 1/2/3 (docs/2026-11-10-beam-items-design.md)
  hit("boing-bullets", "Boing Bullets", "common", "🏀", "Shots bounce off walls once", { effect: "bounce", n: 1, levels: [{ n: 1 }, { n: 3 }, { n: 5 }] }), // absorbs Ricochet Rapture
  hit("smoldering-spit", "Smoldering Spit", "common", "🔥", "Hits set foes on fire", { effect: "burn", dps: 5, dur: 3, levels: [{ dps: 5, dur: 3 }, { dps: 12, dur: 3.5 }, { dps: 22, dur: 4 }] }), // tuning pass 2026-11-19: was 3 / 8 / 15 // absorbs Pilot Light: L3 is its base burn
  // Item pass I1 (docs/2026-11-11-item-pass-design.md §4): the plain on-kill burst (Risk of Rain 2's Gasoline) that also shoves survivors
  // outward (Enter the Gungeon's explosive knockback), so a crowd breaks apart. Numbers raised to a common's worth (it measured 4.6 vs 5.0).
  kill("pocket-boom", "Pocket Boom", "common", "💣", "Kills burst and shove foes back", { effect: "explode", radius: 60, dmgMult: 1.4, shove: 18,
    levels: [{ radius: 60, dmgMult: 1.4, shove: 18 }, { radius: 90, dmgMult: 2.6, shove: 26 }, { radius: 130, dmgMult: 4.5, shove: 36 }] }), // absorbs Revenge Pinata, Volcano Burp. Tuning pass 2026-11-19: was 50/80/120, x0.9/1.8/3.5
  { ...dash("skid-marks", "Skid Marks", "common", "🛞", "Dashing leaves a burning streak", { effect: "trail", dps: 22, dur: 2 }), dashCdLevels: DASH_CD_LEVELS }, // dps 15 -> 22 (item pass I2)
  scale("bloodlust-meter", "Bloodlust Meter", "common", "🩸", "+0.6% damage per kill", "kill", { damagePct: 0.006 }, 100), // 1% -> 0.6%, cap 150 -> 100 (2026-11-20): in 159 of 187 bot clears, median 164 s with it vs 177 s without
  // Low-heart payoffs are big on purpose (Mathew, 2026-11-01): at 1-2 hearts one heavy hit ends the run.
  // Low-heart payoffs, high risk high reward (Mathew 2026-11-12: "borderline game-breaking"): Desperado from 3 hearts (half your max once
  // that is more), Last Gasp on the last heart only. Slay the Spire's Red Skull (a big payoff at half HP), Isaac's Whore of Babylon.
  // Tuning pass 2026-11-19 (Mathew: "at full health it's nothing ... at 1 heart it's quite powerful"): grows with every missing heart, after League
  // of Legends' Olaf (attack speed per missing health). The share is ((max - hearts) / (max - 1))^1.5: a minor boost one heart down, the full
  // numbers on your last heart. Was +200% / +60% / +15% at 3 hearts or less.
  cond("desperado-dose", "Desperado Dose", "common", "💉", "Stronger with every missing heart", "missing", null, { damagePct: 2, fireRatePct: 0.8, speedPct: 0.2 }), // 2026-11-20: 2.5 cleared too fast

  // Status buildup (design 2026-11-02 V2, after Elden Ring). Icons are two-letter placeholders until the art lands.
  hit("rusty-hook", "Rusty Hook", "common", "RH", "Hits build rupture", { effect: "build", status: "rupture", amount: 50 }), // 60 in the 2026-11-19 tuning pass, back to 50 on 2026-11-20: it sped up bosses too; the lower grunt meter (status.js gruntFirst) keeps the grunt buff
  hit("toxic-drool", "Toxic Drool", "common", "TD", "Hits build toxin", { effect: "build", status: "toxin", amount: 50 }), // 60 in the 2026-11-19 tuning pass, back to 50 on 2026-11-20: it sped up bosses too; the lower grunt meter (status.js gruntFirst) keeps the grunt buff
  passive("scald-aura", "Scald Aura", "common", "SA", "Foes near you catch fire", { effect: "aura", radius: 80, dps: 30, linger: 1 }), // tuning pass 2026-11-19: was 70 / 24 // swim close, let them come to you. Buffed 2026-11-09 (Mathew: weak): 46 only reached foes already touching you

  // Defence (2026-11-07 design, ported 2026-11-19): a dodge chance that grows for a while after each hit that lands.
  A("callus-patch", "Callus Patch", "common", "CP", "Shrug off hits; harder to hurt mid-brawl", "dodge", { dodge: 0.1, callus: { per: 0.06, dur: 5 } }),

  // ---- rare ----
  hit("prism-splitter", "Prism Splitter", "rare", "🔱", "Hits release two weak shards", { effect: "split", n: 2, dmgMult: 0.4 }),
  hit("frostbite-fang", "Frostbite Fang", "rare", "🧊", "Hits slow foes; slowed foes take more damage", { effect: "slow", pct: 0.35, dur: 2, chill: 0.15 }), // tuning pass 2026-11-19 (Mathew: falls off once foes get fast): chill, after Path of Exile's shatter-and-chill
  hit("chain-gang-grin", "Chain Gang Grin", "rare", "⛓️", "Hits arc to three foes", { effect: "chain", n: 3, dmgMult: 0.6 }),
  hit("pilot-light", "Pilot Light", "rare", "🕯️", "Hits ignite foes for heavy damage", { effect: "burn", dps: 8, dur: 4 }),
  stat("overcharged-spleen", "Overcharged Spleen", "rare", "🧪", "+30% damage, +10% fire rate", { damagePct: 0.3, fireRatePct: 0.1 }),
  stat("cheetah-glands", "Cheetah Glands", "rare", "🐆", "+20% speed, +25% fire rate", { speedPct: 0.2, fireRatePct: 0.25 }), // tuning pass 2026-11-19: was +10% fire rate
  // Item pass I2c (Mathew 2026-11-11: "taking damage lets you scale crit... play risky and get a reward"): each heart lost this run adds
  // crit and crit damage for good, up to cap hearts. After Slay the Spire's Rupture (lose HP, gain Strength) and Isaac's Bloody Lust.
  scale("battle-scars", "Battle Scars", "rare", "BS", "+crit and crit damage per heart lost", "hurt", { crit: 0.03, critMult: 0.1 }, 10),
  { ...stat("lucky-tooth", "Lucky Tooth", "rare", "🍀", "+12% crit, crits hit harder", { crit: 0.12, critMult: 0.3 }),
    statLevels: [{ crit: 0.12, critMult: 0.3 }, { crit: 0.2, critMult: 0.8 }, { crit: 0.26, critMult: 1.2 }] }, // absorbs Crit Cathedral: L3 is its base
  kill("revenge-pinata", "Revenge Pinata", "rare", "🪅", "Kills burst in a big blast", { effect: "explode", radius: 70, dmgMult: 1 }),
  kill("fountain-fangs", "Fountain Fangs", "rare", "🧛", "Every 8 kills: +1 heart", { effect: "heal", every: 8 }),
  // Healer Drone (Mathew 2026-11-11; provisional, after Risk of Rain 2's Healing Drone and Isaac's support familiars): a drone circles you and
  // every `every` s (by level) hands out the next boon in world.js DRONE_BOONS: a shield (one hit), +boost fire rate for boostDur s, +1 heart,
  // +boost damage for boostDur s. A fixed rotation, never random. Playtest 2026-11-12 ("underwhelming"): every 8/7/6 -> 6/5/4 s,
  // boosts 30/40/50% -> 35/50/70% and 4 s -> 4/5/6 s by level, so each level adds two or three boons a minute and a stronger, longer boost.
  // Playtest 2026-11-15 ("can't tell when it's placing abilities", "upgrades should feel more important"): each level now changes what a
  // boost does, not only its size. cross: a boost also raises the other stat by this much (L2+), so fire rate and damage can be up together.
  // heart: hearts the heart boon restores (L3: 2). With Beefcake Gland owned the shield slot regrows the gland's bubble instead (world.js).
  A("healer-drone", "Healer Drone", "rare", "HD", "A drone shields, heals and boosts you", "drone", { every: [6, 5, 4], boost: [0.35, 0.55, 0.85], boostDur: [4, 5, 6],
    cross: [0, 0.3, 0.45], heart: [1, 1, 2] }),
  // Gunbot Brood (was Mini-Me Maker, Mathew 2026-11-12: "barely shoots", retire "helper"; after Risk of Rain 2's Gunner Drones and
  // Brotato's turrets): every `every` dart kills hatch a gunbot that orbits you for `dur` s and fires at your fire rate for dmgMult of your
  // damage, up to `max` at once (a hatch at max refreshes the oldest). A fixed count, never a roll. Provisional numbers.
  kill("mini-me-maker", "Gunbot Brood", "rare", "GB", "Kills hatch gunbots that shoot with you", { effect: "helper", every: 8, max: 2, dur: 10, dmgMult: 0.6,
    levels: [{ every: 8, max: 2, dmgMult: 0.6 }, { every: 6, max: 3, dmgMult: 1 }, { every: 4, max: 4, dmgMult: 1.2 }] }),
  // Item pass I2: the slam lands where the dash ENDS (Hades' Dash-Strike landing, Dead Cells' Ground Smash), so you aim it by where you stop.
  { ...dash("quake-boots", "Quake Boots", "rare", "🥾", "Your dash ends in a slam", { effect: "shockwave", radius: 80, dmgMult: 3.5,
    levels: [{ radius: 80, dmgMult: 3.5 }, { radius: 120, dmgMult: 6 }, { radius: 170, dmgMult: 10 }] }), dashCdLevels: DASH_CD_LEVELS }, // absorbs Phase Stomp (both x3; x3.5-4.5 since I2)
  // Dash split (Mathew 2026-11-12): extra dashes held at once (Hades' Greatest Reflex, Hollow Knight's dash charms), 2/3/3 by level; its L3
  // also cuts the dash cooldown by 50%. Charges come back one at a time, a full cooldown each (world.js), so it is a burst, not more dashes.
  // 2026-11-22: the one dash card, with Fizzy Legs' -15/30/45% cooldown folded in.
  { ...stat("bubble-bladder", "Bubble Bladder", "rare", "BL", "Hold extra dashes, shorter dash cooldown", { dashCdPct: 0 }),
    statLevels: [{ dashCdPct: 0.15 }, { dashCdPct: 0.3 }, { dashCdPct: 0.45 }], charges: [2, 3, 3] }, // absorbs Fizzy Legs (2026-11-22 cut): L3 is its numbers, at the dash floor
  scale("veterans-itch", "Veteran's Itch", "rare", "🎖️", "+10% damage per tier survived", "tier", { damagePct: 0.1 }, 6),
  // Uptime pass 2026-11-21 (ROADMAP principle 11): +40% / +15% was barely over Overcharged Spleen's always-on +30% / +10%, and one hit turns it
  // off. Doubled toward Risk of Rain 2's Shaped Glass (+100% damage). Was +25% damage before the 2026-11-19 tuning pass.
  cond("glass-cannon-heart", "Glass Cannon Heart", "rare", "🔮", "+50% damage, +15% fire rate at full health", "hpFull", 1, { damagePct: 0.5, fireRatePct: 0.15 }),

  // Item pass I2: rupture by level, and the dash also cuts each foe it passes for cut x damage (it measured 4.30, about no item).
  { ...dash("barnacle-boots", "Barnacle Boots", "rare", "BB", "Dashing through foes cuts and builds rupture", { effect: "dashRupture", amount: 60, cut: 1.5,
    levels: [{ amount: 60, cut: 2.5 }, { amount: 110, cut: 5 }, { amount: 180, cut: 9 }] }), dashCdLevels: DASH_CD_LEVELS }, // cut 1.5/2/2.5 measured 4.58 at L2
  { ...kill("plague-pustule", "Plague Pustule", "rare", "PP", "Kills pass their buildup on", { effect: "spread", share: 0.6 }), requires: ["rusty-hook", "toxic-drool"] },
  passive("slip-wake", "Slip Wake", "rare", "SW", "Your swim path bleeds and poisons foes", {
    effect: "wake", radius: 34, dps: 24, dur: 2.6, step: 14, rupture: 80, toxin: 80,
    levels: [
      { radius: 34, dps: 24, dur: 2.6, rupture: 80, toxin: 80 },
      { radius: 44, dps: 50, dur: 3.2, rupture: 130, toxin: 130 },
      { radius: 56, dps: 95, dur: 3.8, rupture: 210, toxin: 210 },
    ],
  }),
  passive("barnacle-orbit", "Barnacle Orbit", "rare", "BO", "Barnacles circle you, build rupture", { effect: "orbit", n: 4, r: 62, spin: 3.4, dmgMult: 2.2, gap: 0.3, rupture: 25 }), // tuning pass 2026-11-19: was 3 / 56 / x1.4 // weave through packs. Buffed 2026-11-09 (Mathew: weak): was 2 small barnacles, x1, every 0.45 s
  { ...onStatus("popped-rivets", "Popped Rivets", "rare", "PR", "Ruptures fling rivets into nearby foes", { effect: "spray", radius: 60, amount: 40 }), requires: ["rusty-hook"] },

  // Defence, stand-still and ally items (docs/2026-11-07-defense-utility-items-design.md rounds 1-5, ported 2026-11-19; world.js tickStill,
  // tickDrones, stepAllies). Thick Hide: +1 heart, and +1 more every 2 floors survived (up to 3 more).
  { ...scale("thick-hide", "Thick Hide", "rare", "TH", "+1 heart, +1 more every 2 floors survived", "tier", { maxHp: 1 }, 3), every: 2, stats: { maxHp: 1 } },
  A("slick-mucus", "Slick Mucus", "rare", "SM", "Dodge hits, and dart away after each", "dodge", { dodge: 0.12, slick: { speed: 0.5, dur: 0.5 } }),
  A("heavy-heart", "Heavy Heart", "rare", "HH", "+8% damage per max heart", "perHeart", { mods: { damagePct: 0.08 } }), // tuning pass 2026-11-19: was +5%
  A("retaliation-gland", "Retaliation Gland", "rare", "RG", "Losing a heart blasts foes and enrages you", "onHurt", { hooks: [{ hook: "onHurt", effect: "retaliate", radius: 130, dmgMult: 5, push: 90 }],
    boost: { dur: 3, mods: { damagePct: 0.3, fireRatePct: 0.3 } } }), // tuning pass 2026-11-19 (boost 0.4 -> 0.3 on 2026-11-20: clears too fast) (Mathew: push everything back, a solid boost): was 90 / x3 / 40, no boost
  A("plant-and-charge", "Plant and Charge", "rare", "PC", "Stand still to charge up your damage", "plant", { mods: { damagePct: 1.5, fireRatePct: 0.5 }, time: 0.6, decay: 0.3 }), // tuning pass 2026-11-19: was +100% damage over 1.5 s
  A("sentry-spawn", "Sentry Spawn", "rare", "SS", "Stand still to grow a turret", "sentry", { sentry: { still: 0.6, n: 2, life: 15, dmgMult: 1.3, range: 220, gap: 40 } }), // tuning pass 2026-11-19: was 1 s, 12 s, x0.8
  kill("possession-spores", "Possession Spores", "rare", "PS", "Kills may rise as ghost allies", { effect: "spores", chance: 0.25, dur: 6, cap: 4, dmgMult: 0.5 }),
  A("drone-dock", "Drone Dock", "rare", "DD", "A drone that shoots and blocks shots", "drones", { drone: { dmgMult: 0.6, down: 3 } }),

  // ---- prismatic ----
  stat("bullet-hose-gland", "Bullet Hose Gland", "prismatic", "🚿", "+40% fire rate", { fireRatePct: 0.4 }),
  stat("crit-cathedral", "Crit Cathedral", "prismatic", "⛪", "+20% crit, +0.8 crit damage", { crit: 0.2, critMult: 0.8 }),
  stat("wrecking-skull", "Wrecking Skull", "prismatic", "💀", "+50% damage", { damagePct: 0.5 }),
  hit("ricochet-rapture", "Ricochet Rapture", "prismatic", "🎱", "Shots bounce three times", { effect: "bounce", n: 3 }),
  hit("skewer-storm", "Skewer Storm", "prismatic", "🍢", "Shots pass through three enemies", { effect: "pierce", n: 3 }),
  kill("volcano-burp", "Volcano Burp", "prismatic", "🌋", "Kills erupt in a huge blast", { effect: "explode", radius: 110, dmgMult: 2 }),
  dash("phase-stomp", "Phase Stomp", "prismatic", "💥", "Dashing unleashes a giant shockwave", { effect: "shockwave", radius: 140, dmgMult: 3 }),
  scale("level-up-lunacy", "Level-Up Lunacy", "prismatic", "📈", "+3% damage per level", "level", { damagePct: 0.03 }, 30),
  scale("kill-spree-fever", "Kill Spree Fever", "prismatic", "🌪️", "+0.5% fire rate per kill", "kill", { fireRatePct: 0.005 }, 200),
  cond("last-gasp-glory", "Last Gasp Glory", "prismatic", "☠️", "Monstrous damage, crit and speed on last heart", "heartsAtMost", 1, { damagePct: 5, fireRatePct: 1, crit: 0.5, critMult: 1, speedPct: 0.4, dashCdPct: 0.3 }),

  // Tracer's Recall (Mathew 2026-11-07): a dash leaves a rift; a second dash within window s rewinds the diver back along the path it swam,
  // over RECALL_TIME (world.js), cutting each foe it passes for dmgMult x your damage.
  { ...dash("rewind-rift", "Rewind Rift", "prismatic", "RR", "Dash again to rewind along your path", { effect: "rift", window: 4, dmgMult: 8 }), dashCdLevels: DASH_CD_LEVELS }, // window 3 -> 4 (item pass I2)

  // Stop to aim: standing still for `still` s turns every dart into a heavy round (Brotato/VS stand-still builds; Hunt: Showdown's steady aim).
  passive("deadeye-stance", "Deadeye Stance", "prismatic", "DS", "Stand still for heavy shots and a beam", { effect: "steady", still: 0.25, dmgMult: 3, beam: 1.2, reach: 360, width: 10 }), // tuning pass 2026-11-19: was 0.4 s, x2.2, beam 0.8 // was pierce 3 (docs/2026-11-10-beam-items-design.md)
  { ...onStatus("meltdown-core", "Meltdown Core", "prismatic", "MC", "Status triggers leave foes exposed", { effect: "expose", mult: 0.6, dur: 4, levels: [{ mult: 0.6 }, { mult: 0.75 }, { mult: 0.9 }] }), requires: ["rusty-hook", "toxic-drool"] }, // +60/75/90% (was 60/120/156%, 2026-11-22 board audit): statuses trigger nonstop, so it is always on; the top carry in all four depth-56+ runs

  // Slay the Spire's Body Slam: the dash rams each foe it passes for perHeart x damage per max heart (2026-11-07 design, ported 2026-11-19).
  { ...dash("body-slam", "Body Slam", "prismatic", "SL", "Dashes ram foes for more per max heart", { effect: "bodySlam", perHeart: 0.5 }), dashCdLevels: DASH_CD_LEVELS },

  // ---- mythic ----
  hit("echo-of-violence", "Echo of Violence", "mythic", "🔁", "Every hit lands again at 200%", { effect: "doubleHit", dmgMult: 2 }),
  // A Clash Royale tornado (Mathew 2026-11-07): mostly movement control. It grows from r0 to radius, drags foes in at pull and holds the inner
  // core share still (no move, bite or shot), grinding the core at coreMult x the rim. Bosses are never pulled or held.
  kill("black-hole-burps", "Black Hole Burps", "mythic", "🕳️", "Kills open growing black holes, +40% damage", { effect: "blackHole", radius: 150, r0: 50, dur: 4.5, dps: 40, coreMult: 8, pull: 230, chance: 0.8 }, { damagePct: 0.4 }),
  // Gild (item pass I1, §4; The Binding of Isaac's Midas' Touch, Hades' Doom): a kill turns up to n foes within radius to gold for dur s.
  // A gilded foe is held and takes mult x damage; when it dies it shatters into `shards` gold shards (shardMult x damage each) at the
  // nearest foes. It was a bigger Pocket Boom (the same ring) and measured below a common damage card (4.94 vs 5.04).
  kill("midas-apocalypse", "Midas Apocalypse", "mythic", "👑", "Kills gild nearby foes, +50% damage", { effect: "gild", n: 6, radius: 140, dur: 2.2, mult: 3, shards: 8, shardMult: 2.5 }, { damagePct: 0.5 }),
  { ...dash("shadow-legion", "Shadow Legion", "mythic", "🌑", "Dashing summons five shadow clones", { effect: "clones", n: 5, dur: 9, dmgMult: 1.5 }), dashCdLevels: DASH_CD_LEVELS },
  // Katana Zero / Hyper Light Drifter chain dash (Mathew 2026-11-07): the dash cuts each foe it passes for dmgMult x damage; a dash kill
  // refreshes the dash (chain in a row, then the normal cooldown); a dash aimed near a foe within snap bends toward it. A boss ends the chain.
  // Item pass I3 (Mathew 2026-11-11: "still quite weak... make the dash pop"): the chain runs 4/6/8 links by level (was 5 at every level),
  // the snap reaches 130 (was 90), the cut keeps the level factor's 3/4.8/6.6 (x4/6/8 let the all-mythic god build outlast endless),
  // and each link already in the chain adds RUSH_RAMP to the cut (Katana Zero's momentum: the run of kills is the payoff).
  { ...dash("bloodrush", "Bloodrush", "mythic", "BR", "Dash kills refresh your dash", { effect: "bloodrush", dmgMult: 6, chain: 6, snap: 170, rupture: 50,
    levels: [{ dmgMult: 6, chain: 6, rupture: 50 }, { dmgMult: 10, chain: 9, rupture: 80 }, { dmgMult: 15, chain: 12, rupture: 120 }] }), dashCdLevels: DASH_CD_LEVELS }, // rupture: Mathew 2026-11-20, "it should apply rupture as well"
  // Isaac's Leo and Magic Mushroom (2026-11-07, ported 2026-11-19): "you're becoming the boss". Bigger (the cost), no hit costs more than
  // 1 heart, and grunts touching you take dps x your damage a second and are shoved. The cap and shove lapse in hard endless and against a
  // fully enraged boss (world.js colossusHolds).
  A("colossus-gland", "Colossus Gland", "mythic", "CG", "Grow huge; hits cost at most 1 heart", "colossus", { stats: { maxHp: 2 }, colossus: { scale: 1.35, dps: 3, push: 60 } }), // tuning pass 2026-11-19: was +1 heart, x2
  // Fight For Your Life (Borderlands; Mathew 2026-11-07): a save card. world.js turns a killing blow into frenzy.dur s at 1 heart, unhurt,
  // with frenzy.mods and +1 heart every frenzy.regenEvery s. regenEvery 1 -> 2 (item pass I2b): it refilled the whole bar and measured
  // 8.14 mean tier, far above every other card (next 6.6). A 45/30/20 s recharge (2026-11-09) was taken out again on 2026-11-21: the day's top
  // run (28:46) was saved 16 times at L3, since sustain items carried it through each 20 s wait. Mathew: one charge per level, "it saves you once
  // per life", and the moment itself should "basically clear the map": a short, huge frenzy (Hades' Death Defiance for the charges, Borderlands'
  // Second Wind for the moment). The save also goes off like Enter the Gungeon's blank: every foe within burst.radius takes burst.dmgMult x your
  // damage and is thrown burst.push, and enemy shots in it are wiped (a boss takes the damage and is never thrown).
  A("immortal-meat-pact", "Immortal Meat Pact", "mythic", "🧬", "A killing blow starts Fight For Your Life", "lastStand",
    { stats: { maxHp: 3 }, frenzy: { dur: 5, regenEvery: 1, mods: { damagePct: 9, fireRatePct: 2 } }, burst: { radius: 170, dmgMult: 12, push: 150 } }),
];

// Retired by slice R1: each folded into the card that now grows through its numbers (null: retired outright, as split shots go
// against the one-gun direction). Skid Marks and Last Gasp Glory retire in R2 and R4, once their replacements exist.
export const MERGED_INTO = {
  "chain-gang-grin": "daisy-zapper", "skewer-storm": "needle-nose", "ricochet-rapture": "boing-bullets", "pilot-light": "smoldering-spit",
  "revenge-pinata": "pocket-boom", "volcano-burp": "pocket-boom", "phase-stomp": "quake-boots",
  "overcharged-spleen": "rage-juice", "wrecking-skull": "rage-juice", "crit-cathedral": "lucky-tooth",
  "kill-spree-fever": "bloodlust-meter", "level-up-lunacy": "bloodlust-meter", "veterans-itch": "bloodlust-meter", "prism-splitter": null,
  // The 2026-11-22 cut (Mathew: "a brutal cut and clean everything"; docs/2026-11-22-endless-outlier-audit.md, pass 3). By offered-vs-taken
  // in the board replays and overlap with a kept card: seven dash-triggered cards became four, one ally per job, one aura, one stand-still.
  "fizzy-legs": "bubble-bladder", // 3/23 taken: its dash cooldown now rides Bubble Bladder, the one dash card
  "barnacle-orbit": null, // 0/28: Scald Aura is the hurt-what's-near-you card
  "drone-dock": null, // 1/26: Gunbot Brood, Healer Drone and Possession Spores already give allies
  "quake-boots": null, // 1/22: Body Slam is the dash-damage card; its reactions moved there
  "barnacle-boots": null, // 1/14: Bloodrush already cuts and ruptures on a dash
  "slip-wake": null, // 2/30: Skid Marks is the trail card
  "plant-and-charge": null, // 2/20: Deadeye Stance and Sentry Spawn are the stand-still cards
  "retaliation-gland": null, // 2/10: Rage Juice is the when-you-lose-a-heart card
  "rewind-rift": null, // 6/42: the most complex dash card, rarely taken; Last Stand moved to Skid Marks
};
for (const a of AUGMENTS) if (a.id in MERGED_INTO) Object.assign(a, { retired: true, mergedInto: MERGED_INTO[a.id] });

const BY_ID = new Map(AUGMENTS.map((a) => [a.id, a]));
const lvlIndex = (lvl) => Math.min(3, Math.max(1, lvl | 0)) - 1;
// A hook's numbers at a level: its levels[] override (counts, radii, base damage), else the hook as written.
export const hookAt = (h, lvl) => (h.levels ? { ...h, ...h.levels[lvlIndex(lvl)] } : h);
// A card's stat mods at a level, before the level factor: statLevels[] if it has them, else its stats.
export const statsAt = (a, lvl) => (a.statLevels ? a.statLevels[lvlIndex(lvl)] : a.stats);
export const getAugment = (id) => BY_ID.get(id);
// The two-letter code a code-drawn placeholder icon shows while a card waits on its icons/icon_<id> sheet (never an emoji):
// the card's own icon when it is a two-letter code, else the first two letters of its name.
export const iconCode = (id) => { const a = BY_ID.get(id); return /^[A-Z]{2}$/.test(a?.icon ?? "") ? a.icon : (a?.name ?? id).replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase(); };
// Dashes held at once (Bubble Bladder's charges at its level), 1 without it.
export const dashCharges = (owned) => Math.max(1, ...[...owned].map(([id, lvl]) => BY_ID.get(id)?.charges?.[lvlIndex(lvl)] ?? 1));

// The dash cooldown never drops under DASH_CD_FLOOR s: it must stay above the longest dash i-frames (world.js DASH_THROUGH_IFRAMES 0.5),
// or chained dashes never end. Was 0.3, which nothing reached until Fizzy Legs L3 met Bubble Bladder L3 (dash split, 2026-11-12).
// 1.0 (was 0.6; Mathew 2026-11-22: "you can stack a lot of iframes and get insanely low dash cooldown"): three of the four top board runs sat
// on the 0.6 floor and were invulnerable 59-66% of deep endless. 0.88 is exactly Bubble Bladder L3 alone (Fizzy Legs' old L3), so stacking more past it
// buys held dashes (Bubble Bladder), never more dashes per second: a dash's i-frames cover at most a third of the time (dash-through items: 57%).
export const DASH_CD_FLOOR = 0.88;
// Every mythic you hold adds this much damage per tier survived (Mathew 2026-11-17: mythics are meant to be broken and to carry deep endless runs).
export const MYTHIC_SURGE = 0.1;
const KEYS = ["damagePct", "fireRatePct", "crit", "critMult", "maxHp", "speedPct", "dashCdPct"];
const round = (x) => Math.round(x * 1e9) / 1e9;

// True while Rage Juice's rage runs (hurtAgo: s since the last heart lost): the fury aura's other signal.
export const rageActive = (owned, hurtAgo) => [...owned.keys()].some((id) => { const a = BY_ID.get(id); return a?.kind === "rage" && hurtAgo < a.dur; });
// A heartsAtMost card's threshold: its value, or half the diver's max hearts (rounded down) for a half card when that is higher.
export const lowHeartLimit = (a, maxHearts = 5) => (a.half ? Math.max(a.value, Math.floor(maxHearts / 2)) : a.value);
// A missing-heart card's share (Desperado Dose): 0 at full hearts, 1 on the last heart, ((max - hearts) / (max - 1))^1.5 between.
export const missingShare = (hearts, maxHearts = 5) => {
  if (!Number.isFinite(hearts) || maxHearts <= 1) return 0;
  return pow(Math.min(1, Math.max(0, (maxHearts - hearts) / (maxHearts - 1))), 1.5);
};
// True while an owned low-heart item is active (Last Gasp Glory at its threshold, Desperado Dose at half its share or more): the fury aura's signal.
export const lowHeartActive = (owned, hearts, maxHearts = 5) =>
  [...owned.keys()].some((id) => {
    const a = BY_ID.get(id);
    if (a?.kind !== "conditional") return false;
    return a.when === "missing" ? missingShare(hearts, maxHearts) >= 0.5 : a.when === "heartsAtMost" && hearts <= lowHeartLimit(a, maxHearts);
  });

// A conditional item's state when it is on, as buildStats context, and the words for it (readable numbers, Mathew 2026-11-21: "see exactly
// what's happening"). null for an item that is always on. Desperado scales with missing hearts, so it is read at 1 heart, its most.
export function activeCtx(a, maxHearts = 5) {
  if (!a) return null;
  if (a.kind === "conditional") return a.when === "hpFull" ? { hpFrac: 1, hearts: maxHearts } : { hpFrac: 1 / maxHearts, hearts: 1 };
  if (a.kind === "rage") return { hurtAgo: 0 };
  if (a.kind === "plant") return { plant: 1 };
  return null;
}
export function activeWhen(a) {
  if (!a) return "";
  if (a.kind === "conditional") return a.when === "hpFull" ? "at full hearts" : a.when === "missing" ? "at 1 heart, less with more" : "on your last heart";
  if (a.kind === "rage") return `for ${a.dur}s after a hit`;
  if (a.kind === "plant") return "standing still";
  return "";
}

export function buildStats(owned, playerLevel, ctx = {}) {
  const sum = Object.fromEntries(KEYS.map((k) => [k, 0]));
  const add = (mods, f = 1) => { for (const k of KEYS) if (mods && mods[k]) sum[k] += k === "maxHp" ? Math.round(mods[k] * f) : mods[k] * f; };
  add(levelStats(playerLevel));
  const units = { kill: ctx.kills || 0, tier: ctx.tiersSurvived || 0, level: playerLevel || 1, hurt: ctx.heartsLost || 0 };
  const hpFrac = ctx.hpFrac ?? 1, hearts = ctx.hearts ?? Infinity;
  for (const [id, lvl] of owned) {
    const a = BY_ID.get(id);
    if (!a) continue;
    const f = factorFor(a, lvl);
    add(statsAt(a, lvl), f);
    if (a.tier === "mythic") sum.damagePct += MYTHIC_SURGE * units.tier * f;
    if (a.dashCdLevels) sum.dashCdPct += a.dashCdLevels[lvlIndex(lvl)];
    if (a.boost && ctx.hurtAgo < a.boost.dur) add(a.boost.mods, f); // Retaliation Gland: enraged for a while after the blast
    if (a.kind === "conditional") {
      if (a.when === "missing") add(a.mods, f * missingShare(hearts, ctx.maxHearts));
      else if (a.when === "heartsAtMost" ? hearts <= lowHeartLimit(a, ctx.maxHearts) : hpFrac >= 1) add(a.mods, f);
    } else if (a.kind === "scaling") {
      add(a.mods, f * Math.min(Math.floor(units[a.per] / (a.every || 1)), a.cap));
    } else if (a.kind === "plant" && ctx.plant > 0) { // Plant and Charge: up to mods x factor as the charge fills
      add(a.mods, f * ctx.plant);
    } else if (a.kind === "rage" && ctx.hurtAgo < a.dur) {
      add(a.modLevels[lvlIndex(lvl)]);
    } else if (a.kind === "drone" && ctx.droneBoost) { // Healer Drone's timed boosts: ctx.droneBoost is { stat: amount } for the live ones
      add(ctx.droneBoost);
    } else if (a.kind === "lastStand" && ctx.frenzy) {
      add(a.frenzy.mods);
    }
  }
  const b = baseStats();
  const maxHp = Math.min(MAX_HEARTS, Math.round(b.maxHp + sum.maxHp));
  for (const [id, lvl] of owned) { const a = BY_ID.get(id); if (a?.kind === "perHeart") add(a.mods, factorFor(a, lvl) * maxHp); } // Heavy Heart: per max heart
  return {
    damage: round(b.damage * (1 + sum.damagePct)),
    fireRate: round(b.fireRate * (1 + sum.fireRatePct)),
    crit: round(b.crit + sum.crit),
    critMult: round(b.critMult + sum.critMult),
    maxHp,
    speed: round(b.speed * (1 + sum.speedPct)),
    dashCd: round(Math.max(DASH_CD_FLOOR, b.dashCd * (1 - sum.dashCdPct))),
  };
}

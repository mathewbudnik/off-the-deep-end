import { getAugment, levelFactor, baseStats, buildStats, hookAt, statsAt, factorFor, MYTHIC_SURGE, BRACE } from "../augments.js";
import { WEAPONS, WEAPON_NAMES, lanceShape } from "../shots.js";
import { healGap, CHAIN_RANGE, TRAIL_RADIUS, SPREAD_RANGE, AOE_HOOK, CHAIN_PROC, BLACK_HOLE_CAP, LAYER_CURVE, ELEMENT_STATUS, RUSH_WINDOW, RUSH_RAMP, QUAKE_PASS, GILD_SHARD_RANGE } from "../combat.js";
import { SHIELD_REGROW, RECALL_TIME, RIFT_REACH, GUNBOT_RANGE } from "../world.js";
import { STATUS, BASE_THRESHOLD } from "../status.js";
import { AUGMENT_ELEMENT_MAP, ELEMENTS, LAYERS, calculateDamage } from "../elements.js";

// Presentation only; each augment's original line remains its detailed effect text.
export const AUGMENT_COPY = {
  "barnacle-boots": {
    headline: "Cut And Rupture By Dashing",
    flavor: "Hull inspectors report the barnacles are spreading.",
  },
  "rusty-hook": {
    headline: "Build Rupture With Every Hit",
    flavor: "The tetanus waiver runs to four pages.",
  },
  "toxic-drool": {
    headline: "Build Toxin With Every Hit",
    flavor: "Drip trays now require a hazmat signature.",
  },
  "plague-pustule": {
    headline: "Kills Pass Their Buildup On",
    flavor: "Quarantine was declared and immediately ignored.",
  },
  "popped-rivets": {
    headline: "Ruptures Fling Rivets At Foes",
    flavor: "Station maintenance has stopped counting the rivets.",
  },
  "meltdown-core": {
    headline: "Triggered Foes Take More Damage",
    flavor: "The containment rating has been lowered to hopeful.",
  },
  "rage-juice": {
    headline: "Getting Hit Enrages You",
    flavor: "The sample has dented its measuring cup.",
  },
  "battle-scars": {
    headline: "Lost Hearts Sharpen Crits",
    flavor: "Each new scar has been logged as a calibration mark.",
  },
  "beefcake-gland": {
    headline: "Bubble Blocks One Hit",
    flavor: "The specimen now ships in its own bubble wrap.",
  },
  "fizzy-legs": {
    headline: "Shorter Dash Cooldown",
    flavor: "Rest periods have been disputed by the knees.",
  },
  "bubble-bladder": {
    headline: "Hold Extra Dashes",
    flavor: "Staff are asked not to squeeze the specimen.",
  },
  "daisy-zapper": {
    headline: "Arc Hits To Nearby Foes",
    flavor: "The grounding clip has filed a transfer request.",
  },
  "needle-nose": {
    headline: "Turn Your Shots Into Lasers",
    flavor: "Inspection found holes on both sides of the tray.",
  },
  "boing-bullets": {
    headline: "Bounce Hits To Nearby Foes",
    flavor: "The impact report requires a forwarding address.",
  },
  "smoldering-spit": {
    headline: "Burn Foes On Impact",
    flavor: "Saliva collection has moved to ceramic containers.",
  },
  "pocket-boom": {
    headline: "Kills Burst And Shove Foes",
    flavor: "Pocket inspection is now conducted at arm's length.",
  },
  "skid-marks": {
    headline: "Leave Burning Ground When Dashing",
    flavor: "Floor inspection has been postponed until the smoke clears.",
  },
  "bloodlust-meter": {
    headline: "Gain Damage Per Kill",
    flavor: "The tally sheet is no longer considered absorbent waste.",
  },
  "desperado-dose": {
    headline: "Stronger On Your Last Hearts",
    flavor: "The red section of the chart needs more ink.",
  },
  "prism-splitter": {
    headline: "Scatter Shards On Impact",
    flavor: "Fragments have been catalogued as separate paperwork.",
  },
  "frostbite-fang": {
    headline: "Slow Foes On Impact",
    flavor: "Condensation has obscured the dental records.",
  },
  "chain-gang-grin": {
    headline: "Arc Hits Across Nearby Foes",
    flavor: "The circuit diagram has outgrown its clipboard.",
  },
  "pilot-light": {
    headline: "Ignite Foes On Impact",
    flavor: "The swab was logged before it became ash.",
  },
  "overcharged-spleen": {
    headline: "Raise Damage And Fire Rate",
    flavor: "The organ hums above the permitted office volume.",
  },
  "cheetah-glands": {
    headline: "Move And Fire More Quickly",
    flavor: "The examination table needs a longer corridor.",
  },
  "lucky-tooth": {
    headline: "Improve Critical Chance And Damage",
    flavor: "The tooth has declined a routine probability assessment.",
  },
  "revenge-pinata": {
    headline: "Trigger Large Blasts On Kills",
    flavor: "Contents were itemized after retrieval from the ceiling.",
  },
  "fountain-fangs": {
    headline: "Heal After Each Kill",
    flavor: "The intake form has developed an appetite.",
  },
  "healer-drone": {
    headline: "Drone Shields, Heals, Boosts",
    flavor: "Bedside manner was not in the procurement order.",
  },
  "mini-me-maker": {
    headline: "Kills Hatch Gunbots",
    flavor: "Temporary staff occasionally arrive without personnel files.",
  },
  "quake-boots": {
    headline: "Slam Where Your Dash Ends",
    flavor: "The floor survey now includes a seismograph.",
  },
  "veterans-itch": {
    headline: "Gain Damage Per Survived Tier",
    flavor: "Previous inspection stamps are visible beneath the scar tissue.",
  },
  "glass-cannon-heart": {
    headline: "Stronger At Full Hearts",
    flavor: "The pristine sample is being handled with unusual paperwork.",
  },
  "bullet-hose-gland": {
    headline: "Increase Your Fire Rate",
    flavor: "The discharge log has exhausted its carbon paper.",
  },
  "crit-cathedral": {
    headline: "Improve Critical Chance And Damage",
    flavor: "The inspection stamp required a larger ink pad.",
  },
  "wrecking-skull": {
    headline: "Increase Your Hit Damage",
    flavor: "The cranial calipers are being recovered from the plaster.",
  },
  "ricochet-rapture": {
    headline: "Bounce Hits Among Nearby Foes",
    flavor: "Impact locations exceeded the available spaces on the form.",
  },
  "skewer-storm": {
    headline: "Pierce Foes Behind Your Target",
    flavor: "The alignment test has perforated several departments.",
  },
  "volcano-burp": {
    headline: "Trigger Huge Blasts On Kills",
    flavor: "The ventilation assessment has been recovered in sections.",
  },
  "phase-stomp": {
    headline: "Release Large Shockwaves When Dashing",
    flavor: "The floor plan is now a historical document.",
  },
  "level-up-lunacy": {
    headline: "Gain Damage Per Level",
    flavor: "The growth chart has requested a taller cabinet.",
  },
  "kill-spree-fever": {
    headline: "Gain Fire Rate Per Kill",
    flavor: "The tally clerk has requested mechanical assistance.",
  },
  "last-gasp-glory": {
    headline: "Stronger On Your Last Heart",
    flavor: "The emergency form has been filled out in advance.",
  },
  "echo-of-violence": {
    headline: "Hit Again On Impact",
    flavor: "A duplicate impact report has been stapled to the original.",
  },
  "black-hole-burps": {
    headline: "Open Black Holes On Kills",
    flavor: "The sample's volume is listed as pending retrieval.",
  },
  "midas-apocalypse": {
    headline: "Kills Gild Nearby Foes",
    flavor: "The tally sheet has been requisitioned by pathology.",
  },
  "shadow-legion": {
    headline: "Dash To Leave Five Clones",
    flavor: "Five additional signatures appeared on the attendance sheet.",
  },
  "rewind-rift": {
    headline: "Dash Back To Rewind",
    flavor: "The diver was logged leaving the room twice and entering it once.",
  },
  "scald-aura": {
    headline: "Scald Foes Close To You",
    flavor: "The suit now runs hotter than the coffee machine.",
  },
  "slip-wake": {
    headline: "Swim Path Bleeds and Poisons",
    flavor: "A toxic arterial red wake churns behind the diver.",
  },
  "barnacle-orbit": {
    headline: "Barnacles Circle You",
    flavor: "Three passengers have refused to disembark.",
  },
  "deadeye-stance": {
    headline: "Stand Still To Aim",
    flavor: "The subject has been observed holding its breath.",
  },
  "bloodrush": {
    headline: "Dash Kills Refresh Your Dash",
    flavor: "Corridor cleaning has been rescheduled indefinitely.",
  },
  "callus-patch": {
    headline: "Shrug Off Hits",
    flavor: "The skin sample resisted the scalpel twice.",
  },
  "thick-hide": {
    headline: "Grow Extra Hearts Over Time",
    flavor: "The diver now requires a wider containment door.",
  },
  "slick-mucus": {
    headline: "Slip Away From Hits",
    flavor: "Floor crews have requested a non-slip mat.",
  },
  "heavy-heart": {
    headline: "Hit Harder With More Hearts",
    flavor: "The cardiac scan exceeded the printer width.",
  },
  "retaliation-gland": {
    headline: "Blast Back When Hurt",
    flavor: "Staff are advised not to poke the specimen.",
  },
  "plant-and-charge": {
    headline: "Stand Still To Charge Up",
    flavor: "The diver was observed refusing to move, menacingly.",
  },
  "sentry-spawn": {
    headline: "Grow Turrets Where You Stand",
    flavor: "Barnacle growth on the deck has been weaponised.",
  },
  "possession-spores": {
    headline: "Kills Rise As Ghost Allies",
    flavor: "The specimen count went up after the cleanup.",
  },
  "drone-dock": {
    headline: "Gain A Shooting Drone",
    flavor: "The drone was found already loyal.",
  },
  "body-slam": {
    headline: "Dash To Ram Foes",
    flavor: "Doorframes have been reinforced to code.",
  },
  "colossus-gland": {
    headline: "Grow Into A Colossus",
    flavor: "Containment has been upgraded to a hangar.",
  },
  "immortal-meat-pact": {
    headline: "Fight For Your Life",
    flavor: "The tissue sample requires its own shipping pallet.",
  },
};

// Item rules as text, with the numbers combat really uses at a level (combat.js scales hook damage, dps, slow and
// heal thresholds by levelFactor; counts stay fixed). A line is a list of strings and number tokens; with a next
// level each changing number prints as "a→b", so a card reads "+20→32% damage" and a tooltip reads one level.
const num = (v, unit = "") => ({ v, unit }); // v: level -> number; unit: string or (last value) -> string
const BASE_DAMAGE = baseStats().damage; // burn, streak and black-hole dps are written at base damage and scale with yours
const round1 = (x) => Math.round(x * 10) / 10;
const pctOf = (fn) => num((lvl) => round1(fn(FACTOR(lvl), lvl) * 100), "%"); // fn(factor, level); FACTOR is set per card in tokens()
const at = (h, k) => (lvl) => hookAt(h, lvl)[k]; // a hook number at a level: its levels[] override (R1 merges), else as written
const plural = (word, many) => (v) => ` ${v === 1 ? word : many}`;

// k(level): the mod's value before the level factor (a stat card's statLevels, else the written number).
const STAT_FORMAT = [
  ["maxHp", (k) => ["+", num((lvl) => Math.round(k(lvl) * FACTOR(lvl)), plural("heart", "hearts"))]],
  ["damagePct", (k) => ["+", pctOf((f, lvl) => k(lvl) * f), " damage"]],
  ["fireRatePct", (k) => ["+", pctOf((f, lvl) => k(lvl) * f), " fire rate"]],
  ["crit", (k) => ["+", pctOf((f, lvl) => k(lvl) * f), " crit"]],
  ["critMult", (k) => ["+", pctOf((f, lvl) => k(lvl) * f), " crit damage"]],
  ["speedPct", (k) => ["+", pctOf((f, lvl) => k(lvl) * f), " speed"]],
  ["dashCdPct", (k) => ["-", pctOf((f, lvl) => k(lvl) * f), " dash cooldown"]],
];
const statTokens = (mods, card) => STAT_FORMAT.filter(([k]) => mods?.[k])
  .map(([k, fmt], i) => [i ? ", " : "", ...fmt(card?.statLevels ? (lvl) => statsAt(card, lvl)[k] : () => mods[k])]).flat();
const power = [{ ...pctOf((f) => f), prefix: ", power ", hideAt: 100 }]; // the level-only boost of fixed-count effects, hidden at plain Lv1

const HOOK_FORMAT = {
  chain: (h) => ["Hits arc to ", num(at(h, "n"), plural("foe", "foes")), " for ", pctOf((f, lvl) => at(h, "dmgMult")(lvl) * f), " damage"],
  pierce: (h) => ["Shots pass through ", num(at(h, "n"), plural("enemy", "enemies")), ...power],
  lance: (h) => ["Each shot fires a plasma laser ", num(at(h, "reach"), " long"), " that hits every foe on it for ", pctOf((f, lvl) => at(h, "dmgMult")(lvl)), " damage and your target for +",
    num((lvl) => Math.round(at(h, "targetMult")(lvl) * 100), "%")],
  bounce: (h) => ["Shots bounce ", num(at(h, "n"), plural("time", "times")), ...power],
  split: (h) => ["Hits release ", num(() => h.n, plural("shard", "shards")), " for ", pctOf((f) => h.dmgMult * f), " damage"],
  burn: (h) => ["Hits burn foes for ", pctOf((f, lvl) => at(h, "dps")(lvl) * f / BASE_DAMAGE), ` of your damage per second over ${h.dur}s`],
  slow: (h) => ["Hits slow foes by ", pctOf((f) => Math.min(0.9, h.pct * f)), ...(h.chill ? ["; slowed foes take ", pctOf((f) => h.chill * f), " more damage"] : [])],
  doubleHit: (h) => ["Every hit lands again for ", pctOf((f) => h.dmgMult * f), " damage"],
  explode: (h) => ["Kills blast ", num((lvl) => Math.round(at(h, "radius")(lvl) * AOE_HOOK), " wide"), " for ", pctOf((f, lvl) => at(h, "dmgMult")(lvl) * f), " damage",
    ...(h.shove ? [" and shove foes ", num(at(h, "shove"), " back")] : [])],
  gild: (h) => ["Kills gild ", num(() => h.n, plural("foe", "foes")), ` within ${h.radius} for ${h.dur}s: held, x${h.mult} damage taken, then ${h.shards} shards for `,
    pctOf((f) => h.shardMult * f), " damage each"],
  heal: (h) => ["Every ", num((lvl) => Math.max(1, Math.round(h.every / levelFactor(lvl))), " kills"), ", at most once per ", num((lvl) => healGap(lvl), "s"), ": +1 heart"],
  helper: (h) => ["Every ", num(at(h, "every"), " kills"), " hatch a gunbot for ", `${h.dur}s, up to `, num(at(h, "max"), ""), " at once. Each fires at your fire rate for ",
    num((lvl) => Math.round(at(h, "dmgMult")(lvl) * 100), "% damage")],
  blackHole: (h) => [`${Math.round(h.chance * 100)}% of kills open a black hole for `, pctOf((f) => h.dps * f / BASE_DAMAGE), " of your damage per second"],
  shockwave: (h) => ["Your dash ends in a slam ", num((lvl) => Math.round(at(h, "radius")(lvl) * AOE_HOOK), " wide"), " for ", pctOf((f, lvl) => at(h, "dmgMult")(lvl) * f), " damage"],
  clones: (h) => ["Dashing leaves ", num(() => h.n, plural("clone", "clones")), ...power],
  rift: (h) => [`Dash back toward the rift within ${h.window}s to rewind along your path, cutting foes for `, pctOf((f) => h.dmgMult * f), " damage"],
  spores: (h) => [`${Math.round(h.chance * 100)}% of kills rise as a ghost ally that shoots for `, pctOf((f) => h.dmgMult * f), ` damage for ${h.dur}s`],
  bodySlam: (h) => ["Dashing rams every foe you pass for ", pctOf((f) => h.perHeart * f), " of your damage per max heart"],
  retaliate: (h) => ["Losing a heart blasts foes around you for ", pctOf((f) => h.dmgMult * f), " damage and shoves them back"],
  bloodrush: (h) => ["Dashing cuts foes for ", pctOf((f, lvl) => at(h, "dmgMult")(lvl) * f), " damage and builds ", num((lvl) => Math.round(at(h, "rupture")(lvl) * FACTOR(lvl)), " rupture"), "; a dash kill refreshes your dash, ", num(at(h, "chain"), " in a row")],
  trail: (h) => ["Dashing leaves a burning streak for ", pctOf((f) => h.dps * f / BASE_DAMAGE), " of your damage per second"],
  dashRupture: (h) => ["Dashing through foes cuts each for ", pctOf((f, lvl) => at(h, "cut")(lvl) * f), " damage and builds ", num((lvl) => Math.round(at(h, "amount")(lvl) * FACTOR(lvl)), " rupture")],
  build: (h) => ["Hits build ", num((lvl) => Math.round(h.amount * levelFactor(lvl)), ` ${h.status}`)], // what a full meter does: statLines
  spread: (h) => ["Kills pass ", pctOf((f) => Math.min(1, h.share * f)), " of their rupture and toxin buildup to the nearest foe"],
  spray: (h) => ["A rupture flings rivets that build ", num((lvl) => Math.round(h.amount * levelFactor(lvl)), " rupture"), " on every foe nearby"],
  expose: (h) => ["After a rupture or toxin triggers, the foe takes ", pctOf((f, lvl) => at(h, "mult")(lvl) * f), ` more damage for ${h.dur}s`],
  aura: (h) => ["Foes near you take ", pctOf((f) => h.dps * f / BASE_DAMAGE), " of your damage per second"],
  wake: (h) => ["Swim path leaves a hazard trail building ", num((lvl) => Math.round(at(h, "rupture")(lvl) * FACTOR(lvl)), " rupture/s"), " and ", num((lvl) => Math.round(at(h, "toxin")(lvl) * FACTOR(lvl)), " toxin/s"), ", plus ", pctOf((f, lvl) => at(h, "dps")(lvl) * f / BASE_DAMAGE), " damage/s"],
  orbit: (h) => [`${h.n} barnacles circle you, hitting for `, pctOf((f) => h.dmgMult * f), " damage"],
  steady: (h) => [`Stand still ${h.still}s: `, pctOf((f) => h.dmgMult * f), " dart damage, and a beam hits all foes on it for ", pctOf((f) => h.beam * f), " of gun DPS", BRACE_LINE],
};
const BRACE_LINE = `. Standing still ${BRACE.still}s braces you: the next hit is blocked (every ${BRACE.cd}s)`;
const PER_UNIT = { kill: ["kill", "kills"], tier: ["tier survived", "tiers"], level: ["level", "levels"], hurt: ["heart lost", "hearts"] };

// The card being formatted: a merged card (R1) states its numbers per level, so its tokens skip the level factor.
let FACTOR = levelFactor;
function tokens(a) {
  FACTOR = (lvl) => factorFor(a, lvl);
  if (a.charges) return ["Hold ", num((lvl) => a.charges[lvl - 1], plural("dash", "dashes")), // Bubble Bladder (dash split, 2026-11-12)
    { v: (lvl) => round1(statsAt(a, lvl).dashCdPct * 100), unit: "% dash cooldown", prefix: ", -", hideAt: 0 }];
  if (a.kind === "stat") return statTokens(a.stats, a);
  if (a.kind === "conditional" && a.when === "missing") return ["Up to ", ...statTokens(a.mods), " on your last heart, growing with every heart you're missing (none at full health)"];
  if (a.kind === "conditional") {
    const when = a.when === "hpFull" ? " at full health" : a.value === 1 ? " on your last heart" : a.half ? ` at ${a.value} hearts or less (half your max, if more)` : ` at ${a.value} hearts or less`;
    return [...statTokens(a.mods), when];
  }
  if (a.kind === "rage") return ["For ", num(() => a.dur, "s"), " after you lose a heart: +", // Rage Juice (item pass I2b)
    num((lvl) => Math.round(a.modLevels[lvl - 1].damagePct * 100), "% damage"), ", +", num((lvl) => Math.round(a.modLevels[lvl - 1].fireRatePct * 100), "% fire rate"), ", +", num((lvl) => Math.round(a.modLevels[lvl - 1].speedPct * 100), "% speed")];
  if (a.kind === "drone") { // Healer Drone; cross (L2+) is hidden while it is 0
    const pct = (k) => (lvl) => Math.round(a[k][lvl - 1] * 100), cross = (unit) => ({ v: pct("cross"), unit, prefix: " and +", hideAt: 0 });
    return ["Every ", num((lvl) => a.every[lvl - 1], "s"), " a drone shields one hit, then +", num(pct("boost"), "% fire rate"), cross("% damage"), ", +",
      num((lvl) => a.heart[lvl - 1], plural("heart", "hearts")), ", then +", num(pct("boost"), "% damage"), cross("% fire rate"), " (", num((lvl) => a.boostDur[lvl - 1], "s"), " boosts).",
      " If you have a bubble, its shield boon regrows the bubble, or skips ahead while it is up"];
  }
  if (a.kind === "shield") return ["A bubble blocks one hit of any size, then regrows after ", num((lvl) => SHIELD_REGROW[lvl - 1], "s")];
  if (a.kind === "lastStand") return ["Survive a killing blow: ", num(() => a.frenzy.dur, "s"), " unhurt, +",
    num(() => Math.round(a.frenzy.mods.damagePct * 100), "% damage"), ", +", num(() => Math.round(a.frenzy.mods.fireRatePct * 100), "% fire rate"),
    `, +1 heart every ${a.frenzy.regenEvery}s, and a ${a.burst.dmgMult}x blast that clears shots. `, num((lvl) => lvl, plural("save", "saves")), " per run, ", ...statTokens(a.stats)];
  if (a.kind === "scaling" && a.every) return [...statTokens(a.stats), ", ", ...statTokens(a.mods), ` every ${a.every} ${PER_UNIT[a.per][1]} survived (up to ${a.cap} more)`];
  if (a.kind === "scaling") return [...statTokens(a.mods), ` per ${PER_UNIT[a.per][0]} (up to ${a.cap} ${PER_UNIT[a.per][1]})`];
  if (a.kind === "dodge") return [pctOf((f) => a.dodge * f), " chance to shrug off a hit",
    ...(a.callus ? [", +", pctOf((f) => a.callus.per * f), ` more for ${a.callus.dur}s after each hit you take`] : []),
    ...(a.slick ? [`, then a ${a.slick.dur}s burst of +${Math.round(a.slick.speed * 100)}% speed`] : [])];
  if (a.kind === "plant") return ["Stand still to charge up to ", ...statTokens(a.mods), ` over ${a.time}s; moving drains it`, BRACE_LINE];
  if (a.kind === "sentry") return [`Stand still ${a.sentry.still}s to grow a turret (up to ${a.sentry.n}) that shoots for `, pctOf((f) => a.sentry.dmgMult * f), ` damage for ${a.sentry.life}s`, BRACE_LINE];
  if (a.kind === "perHeart") return [...statTokens(a.mods), " per max heart"];
  if (a.kind === "drones") return [num((lvl) => lvl, plural("drone circles", "drones circle")), " you, shooting for ", num(() => Math.round(a.drone.dmgMult * 100), "% damage"),
    `; an enemy shot that hits one is destroyed and downs it for ${a.drone.down}s`];
  if (a.kind === "colossus") return ["Grow huge: no hit costs more than 1 heart; grunts touching you take ", pctOf((f) => a.colossus.dps * f), " of your damage a second, ", ...statTokens(a.stats)];
  const hooks = [...a.hooks.flatMap((h, i) => [i ? ", " : "", ...HOOK_FORMAT[h.effect](h)]),
    ...(a.dashCdLevels ? [{ v: (lvl) => round1(a.dashCdLevels[lvl - 1] * 100), unit: "% dash cooldown", prefix: ", -", hideAt: 0 }] : [])]; // item pass I2
  const boost = a.boost ? [", then ", ...statTokens(a.boost.mods), ` for ${a.boost.dur}s`] : []; // Retaliation Gland
  return a.stats ? [...hooks, ...boost, ", ", ...statTokens(a.stats)] : [...hooks, ...boost];
}

// The item's rule at level `lvl`; with `next`, each number that changes reads "a→b".
export function effectLine(id, lvl, next) {
  return tokens(getAugment(id)).map((t) => {
    if (typeof t === "string") return t;
    const a = t.v(lvl), b = next ? t.v(next) : a, last = b;
    if (t.hideAt != null && a === t.hideAt && b === t.hideAt) return "";
    return `${t.prefix ?? ""}${a === b ? a : `${a}→${b}`}${typeof t.unit === "function" ? t.unit(last) : t.unit}`;
  }).join("");
}

// One-line effect text for a reel card. Level 0 (not owned) gives the Lv1 rule; level L 1-2 gives "LvL→LvL+1: " and
// the rule with each changing number as from→to; level 3 has no next level.
// `to`: the level taking the card reaches (a higher-rarity reel gives more than one level; offers.js offerGain).
export function cardLine(id, level, to = (level || 0) + 1) {
  to = Math.min(3, to);
  if (!level) return to > 1 ? `Lv${to}: ${effectLine(id, to)}` : effectLine(id, 1);
  if (level >= 3) return effectLine(id, 3);
  return `Lv${level}→Lv${to}: ${effectLine(id, level, to)}`;
}

// The stat block under a card's rule (Mathew 2026-11-02: show every number): reach, duration, chance, caps, what sets it off
// and what its element does to boss layers, all read from the constants combat uses. Facts only, never pick advice.
const DASH_CD = baseStats().dashCd;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const DART_KILLS = `Dart kills always, other kills ${Math.round(CHAIN_PROC * 100)}%`;
const HOOK_STATS = {
  chain: () => [`Reach ${CHAIN_RANGE}`, "Triggers on dart hits"],
  pierce: () => ["Each dart, every shot"],
  lance: (h, lvl) => [`Width ${hookAt(h, lvl).width}`, "Never triggers on-hit items"],
  bounce: () => ["Bounces to the nearest foe"],
  split: () => ["Triggers on dart hits"],
  burn: (h) => [`Lasts ${h.dur}s`, "Burns don't stack: the hotter one wins", "Grows with your damage"],
  slow: (h) => [`Lasts ${h.dur}s`, "Slow caps at 90%"],
  doubleHit: () => ["Every dart hit"],
  explode: (h, lvl) => [`Radius ${Math.round(hookAt(h, lvl).radius * AOE_HOOK)}`, DART_KILLS],
  heal: (h, lvl) => [`At most once per ${round1(healGap(lvl))}s`, "Counts every kill"],
  helper: () => [`Shoots the nearest foe within ${GUNBOT_RANGE}`, "A hatch at the cap refreshes the oldest", DART_KILLS],
  blackHole: (h) => [h.r0 ? `Grows from radius ${h.r0} to ${h.radius} over ${h.dur}s` : `Radius ${h.radius}, lasts ${h.dur}s`, `At most ${BLACK_HOLE_CAP} at once`,
    ...(h.coreMult ? [`Holds foes in its core, which grinds ${h.coreMult}x`, "Never pulls or holds a boss"] : ["Pulls foes in"]), "Grows with your damage"],
  shockwave: (h, lvl) => [`Radius ${Math.round(hookAt(h, lvl).radius * AOE_HOOK)}`, "Lands where the dash ends", `Foes dashed through take ${QUAKE_PASS * 100}%`, `Every dash (cooldown ${DASH_CD}s)`],
  gild: () => [`Shards reach ${GILD_SHARD_RANGE}`, "Never gilds a boss", DART_KILLS],
  clones: (h) => [`Lasts ${h.dur}s`, `Every dash (cooldown ${DASH_CD}s)`, `At most ${h.n} at once: a dash's clones replace the last ones`],
  trail: (h) => [`Lasts ${h.dur}s, ${TRAIL_RADIUS * 2} wide`, `Every dash (cooldown ${DASH_CD}s)`, "Grows with your damage"],
  build: (h) => [
    ...(h.status === "rupture"
      ? [`Full meter: ${STATUS.rupture.pct * 100}% of max health`, `On a boss: ${STATUS.rupture.bossPct * 100}% of its current layer`]
      : [`Full meter: poison ${STATUS.toxin.dur}s at ${STATUS.toxin.dmgMult * 100}% damage/s`, `Then puffs ${STATUS.toxin.puff.amount} toxin on foes close by`]),
    `Meter ${BASE_THRESHOLD * STATUS.gruntFirst}, +${Math.round((STATUS.rise - 1) * 100)}% per trigger`, `Boss meter ${BASE_THRESHOLD * STATUS.bossResist}, never drains`, `Grunt meters drain ${STATUS.decay}/s`],
  spread: () => [`Reach ${SPREAD_RANGE}`, "Counts every kill"],
  spray: (h) => [`Radius ${h.radius}`, "One splash per rupture"],
  expose: (h) => [`Lasts ${h.dur}s`, "Every source of damage"],
  dashRupture: () => ["Once per foe per dash", `Every dash (cooldown ${DASH_CD}s)`],
  rift: () => [`The rewind takes ${RECALL_TIME}s and can't be hurt`, `Cuts ${RIFT_REACH} past the diver either side`, "Dashing any other way keeps the rift open"],
  aura: (h) => [`Radius ${h.radius}`, "Always on, moves with you", "Grows with your damage"],
  wake: (h, lvl) => [`Radius ${hookAt(h, lvl).radius}, lasts ${hookAt(h, lvl).dur}s`, "Only while swimming", "Continuous rupture & toxin buildup", "Grows with your damage"],
  orbit: (h) => [`Radius ${h.r}`, `Hits each foe at most every ${h.gap}s`],
  steady: (h) => ["Moving or dashing breaks the stance", `Beam reach ${h.reach}, width ${h.width}`],
  spores: (h) => [`Up to ${h.cap} ghosts at once`, "Never a boss", DART_KILLS],
  bodySlam: () => ["Once per foe per dash", `Every dash (cooldown ${DASH_CD}s)`, "10 hearts: 10x the listed share"],
  retaliate: (h) => [`Radius ${Math.round(h.radius * AOE_HOOK)}`, "Only when a hit costs a heart", "Never shoves a boss"],
  bloodrush: (h) => [`Use a refreshed dash within ${RUSH_WINDOW}s`, `Aimed near a foe within ${h.snap}, the dash bends to it`, "Cutting a boss refreshes it once per chain", `Each link in a chain cuts ${Math.round(RUSH_RAMP * 100)}% harder`],
};
// What every hit of the item's element does (combat.js ELEMENT_STATUS, design S6), one line each, read from the constants.
const ELEMENT_MARK = {
  plasma: () => `Plasma hits burn ${ELEMENT_STATUS.plasma.share * 100}%/s for ${ELEMENT_STATUS.plasma.dur}s`,
  nanites: () => `Nanite hits arc ${ELEMENT_STATUS.nanites.share * 100}% to a 2nd foe`,
  gravity: () => `Gravity hits tug foes ${ELEMENT_STATUS.gravity.pull} closer`,
  cryo: () => `Cryo hits slow ${ELEMENT_STATUS.cryo.pct * 100}% for ${ELEMENT_STATUS.cryo.dur}s`,
  radiation: () => `Radiation hits add ${ELEMENT_STATUS.radiation.amount} toxin`,
};
const strongLayer = (el) => Object.values(LAYERS).find((layer) => calculateDamage(el, layer, 1).isStrong);

// What a stat item does to today's gun, in real numbers (design 2026-11-09 S2: the sniper lives on fire rate, the rifle on damage,
// so the card says it in the gun's own terms). From the items already owned to the same set with this one at `level`. Facts only.
const fmt = (n) => (Math.round(n * 10) / 10).toString();
export function gunLines(id, level, gun, owned = new Map()) {
  const a = getAugment(id), w = WEAPONS[gun];
  if (!w || !(a?.stats || a?.hooks?.some((h) => h.effect === "lance"))) return [];
  const word = WEAPON_NAMES[gun].split(" ").pop(), name = word[0] + word.slice(1).toLowerCase(); // "Sniper": the card line fits 36 characters
  const lance = a.hooks?.find((h) => h.effect === "lance");
  if (lance) { // Needle Nose makes the gun's shots its own laser
    const l = lanceShape(hookAt(lance, level), w);
    return [`${name}: ${l.rays > 1 ? `${l.rays} lasers` : l.form}, x${fmt(l.dmg)} dmg, ${fmt(l.reach)} long`];
  }
  const before = buildStats(owned, 1), after = buildStats(new Map([...owned, [id, level]]), 1), out = [];
  const unit = (w.count ?? 1) > 1 ? "dmg/pellet" : "dmg/shot";
  if (a.stats.damagePct) out.push(`${name}: ${fmt(before.damage * (w.damageMult ?? 1))} → ${fmt(after.damage * (w.damageMult ?? 1))} ${unit}`);
  if (a.stats.fireRatePct) {
    const r0 = before.fireRate * (w.rateMult ?? 1), r1 = after.fireRate * (w.rateMult ?? 1);
    out.push(r0 < 1 ? `${name}: 1 shot/${(1 / r0).toFixed(2)}s → ${(1 / r1).toFixed(2)}s` : `${name}: ${fmt(r0)} → ${fmt(r1)} shots/s`);
  }
  if (a.stats.crit || a.stats.critMult) out.push(`${name}: crit ${Math.round(before.crit * 100)}% → ${Math.round(after.crit * 100)}%, x${fmt(before.critMult)} → x${fmt(after.critMult)}`);
  return out;
}

// layers: false leaves out the element-against-layer line until the player has met a boss (flow design §3).
// gun (a WEAPONS id) and owned add the stat item's effect on today's gun as the first lines.
export function statLines(id, level = 1, { layers = true, gun = null, owned } = {}) {
  const a = getAugment(id), out = gun ? gunLines(id, level, gun, owned) : [];
  for (const h of a.hooks || []) out.push(...(HOOK_STATS[h.effect]?.(h, level) ?? []));
  if (a.requires) out.push(`Offered once you own ${a.requires.map((r) => getAugment(r).name).join(" or ")}`);
  const el = AUGMENT_ELEMENT_MAP[id], layer = layers && el && el !== ELEMENTS.KINETIC && strongLayer(el);
  if (el && ELEMENT_MARK[el]) out.push(ELEMENT_MARK[el]());
  if (getAugment(id)?.tier === "mythic") out.push(`+${Math.round(MYTHIC_SURGE * 100)}% damage per tier survived`);
  if (layer) out.push(`${cap(layer)} x${LAYER_CURVE[1]}→x${LAYER_CURVE.at(-1)} at 1→${LAYER_CURVE.length - 1} ${cap(el)}`); // the commitment curve: more items of this element, more damage to that layer
  return out;
}

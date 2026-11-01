import { getAugment, levelFactor } from "../augments.js";
import { KILL_HEAL_GAP } from "../combat.js";

// Presentation only; each augment's original line remains its detailed effect text.
export const AUGMENT_COPY = {
  "rage-juice": {
    headline: "Deal More Hit Damage",
    flavor: "The sample has dented its measuring cup.",
  },
  "twitch-finger": {
    headline: "Fire Shots More Often",
    flavor: "The counter has requested a second operator.",
  },
  "eagle-eyeballs": {
    headline: "Raise Critical Hit Chance",
    flavor: "The eye chart has been asked to stop staring.",
  },
  "fang-multiplier": {
    headline: "Make Critical Hits Harder",
    flavor: "Dental impressions now require thicker plaster.",
  },
  "beefcake-gland": {
    headline: "Add A Heart",
    flavor: "The specimen exceeds the standard tray dimensions.",
  },
  "jet-heels": {
    headline: "Move Around More Quickly",
    flavor: "Footprints continue beyond the inspection area.",
  },
  "fizzy-legs": {
    headline: "Shorten Your Dash Recharge",
    flavor: "Rest periods have been disputed by the knees.",
  },
  "spare-guts": {
    headline: "Add A Heart And Damage",
    flavor: "Additional organs arrived without an updated packing list.",
  },
  "daisy-zapper": {
    headline: "Arc Hits To Nearby Foes",
    flavor: "The grounding clip has filed a transfer request.",
  },
  "needle-nose": {
    headline: "Hit Foes Behind Your Target",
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
    headline: "Trigger Small Blasts On Kills",
    flavor: "Pocket inspection is now conducted at arm's length.",
  },
  "loot-goblin": {
    headline: "Heal A Little On Kills",
    flavor: "The evidence drawer now contains a small, unexplained bandage.",
  },
  "gut-snack": {
    headline: "Heal After Each Kill",
    flavor: "The lunch form now requires a specimen number.",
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
  "ironclad-liver": {
    headline: "Add Two Hearts",
    flavor: "The biopsy punch has been sent for repairs.",
  },
  "revenge-pinata": {
    headline: "Trigger Large Blasts On Kills",
    flavor: "Contents were itemized after retrieval from the ceiling.",
  },
  "fountain-fangs": {
    headline: "Heal After Each Kill",
    flavor: "The intake form has developed an appetite.",
  },
  "mini-me-maker": {
    headline: "Kills May Spawn Helpers",
    flavor: "Temporary staff occasionally arrive without personnel files.",
  },
  "quake-boots": {
    headline: "Release Shockwaves When Dashing",
    flavor: "The floor survey now includes a seismograph.",
  },
  "mirage-mojo": {
    headline: "Dash To Leave Clones",
    flavor: "The attendance sheet contains an unexplained duplicate.",
  },
  "hoarders-hunger": {
    headline: "Gain Damage Per Kill",
    flavor: "The tally sheet has been reassigned to specimen storage.",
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
    headline: "Burst On Every Kill",
    flavor: "The tally sheet has been requisitioned by pathology.",
  },
  "shadow-legion": {
    headline: "Dash To Leave Three Clones",
    flavor: "Three additional signatures appeared on the attendance sheet.",
  },
  "immortal-meat-pact": {
    headline: "Add Three Hearts And Damage",
    flavor: "The tissue sample requires its own shipping pallet.",
  },
};

// Item rules as text, with the numbers combat really uses at a level (combat.js scales hook damage, dps, slow and
// heal thresholds by levelFactor; counts stay fixed). A line is a list of strings and number tokens; with a next
// level each changing number prints as "a→b", so a card reads "+20→32% damage" and a tooltip reads one level.
const num = (v, unit = "") => ({ v, unit }); // v: level -> number; unit: string or (last value) -> string
const round1 = (x) => Math.round(x * 10) / 10;
const pctOf = (fn) => num((lvl) => round1(fn(levelFactor(lvl)) * 100), "%");
const plural = (word, many) => (v) => ` ${v === 1 ? word : many}`;

const STAT_FORMAT = [
  ["maxHp", (k) => ["+", num((lvl) => Math.round(k * levelFactor(lvl)), plural("heart", "hearts"))]],
  ["damagePct", (k) => ["+", pctOf((f) => k * f), " damage"]],
  ["fireRatePct", (k) => ["+", pctOf((f) => k * f), " fire rate"]],
  ["crit", (k) => ["+", pctOf((f) => k * f), " crit"]],
  ["critMult", (k) => ["+", pctOf((f) => k * f), " crit damage"]],
  ["speedPct", (k) => ["+", pctOf((f) => k * f), " speed"]],
  ["dashCdPct", (k) => ["-", pctOf((f) => k * f), " dash cooldown"]],
];
const statTokens = (mods) => STAT_FORMAT.filter(([k]) => mods?.[k]).map(([k, fmt], i) => [i ? ", " : "", ...fmt(mods[k])]).flat();
const power = [{ ...pctOf((f) => f), prefix: ", power ", hideAt: 100 }]; // the level-only boost of fixed-count effects, hidden at plain Lv1

const HOOK_FORMAT = {
  chain: (h) => ["Hits arc to ", num(() => h.n, plural("foe", "foes")), " for ", pctOf((f) => h.dmgMult * f), " damage"],
  pierce: (h) => ["Shots pass through ", num(() => h.n, plural("enemy", "enemies")), ...power],
  bounce: (h) => ["Shots bounce ", num(() => h.n, plural("time", "times")), ...power],
  split: (h) => ["Hits release ", num(() => h.n, plural("shard", "shards")), " for ", pctOf((f) => h.dmgMult * f), " damage"],
  burn: (h) => ["Hits burn foes for ", num((lvl) => round1(h.dps * levelFactor(lvl)), " damage/s"), ` over ${h.dur}s`],
  slow: (h) => ["Hits slow foes by ", pctOf((f) => Math.min(0.9, h.pct * f))],
  doubleHit: (h) => ["Every hit lands again for ", pctOf((f) => h.dmgMult * f), " damage"],
  explode: (h) => ["Kills blast for ", pctOf((f) => h.dmgMult * f), " damage"],
  heal: (h) => ["Every ", num((lvl) => Math.max(1, Math.round(h.every / levelFactor(lvl))), " kills"), `: +1 heart (at most once per ${KILL_HEAL_GAP}s)`],
  helper: (h) => [`${Math.round(h.chance * 100)}% of kills spawn a helper`, ...power],
  blackHole: (h) => [`${Math.round(h.chance * 100)}% of kills open a black hole for `, num((lvl) => round1(h.dps * levelFactor(lvl)), " damage/s")],
  shockwave: (h) => ["Dashing sends a shockwave for ", pctOf((f) => h.dmgMult * f), " damage"],
  clones: (h) => ["Dashing leaves ", num(() => h.n, plural("clone", "clones")), ...power],
  trail: (h) => ["Dashing leaves a burning streak for ", num((lvl) => round1(h.dps * levelFactor(lvl)), " damage/s")],
};
const PER_UNIT = { kill: ["kill", "kills"], tier: ["floor survived", "floors"], level: ["level", "levels"] };

function tokens(a) {
  if (a.kind === "stat") return statTokens(a.stats);
  if (a.kind === "conditional") {
    const when = a.when === "hpFull" ? " at full health" : a.value === 1 ? " on your last heart" : ` at ${a.value} hearts or less`;
    return [...statTokens(a.mods), when];
  }
  if (a.kind === "scaling") return [...statTokens(a.mods), ` per ${PER_UNIT[a.per][0]} (up to ${a.cap} ${PER_UNIT[a.per][1]})`];
  const hooks = a.hooks.flatMap((h, i) => [i ? ", " : "", ...HOOK_FORMAT[h.effect](h)]);
  return a.stats ? [...hooks, ", ", ...statTokens(a.stats)] : hooks;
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
export function cardLine(id, level) {
  if (!level) return effectLine(id, 1);
  if (level >= 3) return effectLine(id, 3);
  return `Lv${level}→Lv${level + 1}: ${effectLine(id, level, level + 1)}`;
}

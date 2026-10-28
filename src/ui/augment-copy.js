import { getAugment, levelFactor } from "../augments.js";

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

// One-line effect text for a reel card. Plain stat augments get real numbers scaled by level; everything else uses its own line.
// Level 0 gives the Lv1 effect; level L >= 1 gives "LvL→LvL+1: from → to".
const STAT_FORMAT = [
  ["maxHp", (v) => `+${v} ${v === 1 ? "heart" : "hearts"}`],
  ["damagePct", (v) => `+${v}% damage`],
  ["fireRatePct", (v) => `+${v}% fire rate`],
  ["crit", (v) => `+${v}% crit`],
  ["critMult", (v) => `+${v}% crit damage`],
  ["speedPct", (v) => `+${v}% speed`],
  ["dashCdPct", (v) => `-${v}% dash cooldown`],
];
const scaled = (key, base, lvl) => key === "maxHp" ? Math.round(base * levelFactor(lvl)) : Math.round(base * levelFactor(lvl) * 100);

export function cardLine(id, level) {
  const a = getAugment(id);
  const parts = a.kind === "stat" && a.stats ? STAT_FORMAT.filter(([k]) => a.stats[k]) : [];
  const text = (lvl) => parts.map(([k, fmt]) => fmt(scaled(k, a.stats[k], lvl))).join(", ");
  if (!level) return parts.length ? text(1) : a.line;
  const head = `Lv${level}→Lv${level + 1}`;
  return parts.length ? `${head}: ${text(level)} → ${text(level + 1)}` : `${a.line} (${head})`;
}

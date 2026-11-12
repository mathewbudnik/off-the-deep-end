// Suits (docs/2026-11-09-lab-career-design.md §4, docs/2026-11-10-diver-skins-design.md "The final wardrobe"): looks only.
// The hero is always the containment-suit diver. No DOM; not a sim file.
//   SUITS: [{ id, name, level? | feat?, ramp, chip: [colour, colour], skin?: true, line? }]
//     level: the Clearance level that issues it; feat: the feat that does. ramp: { main, shade, deep, hi, glint }, the five suit
//     colours the diver's sheets are recoloured to. chip: the two colours of its swatch (picker, board row).
//     skin: a wardrobe suit with its own drawn sheets (hero/skins/<id>/diver_<dir>_<anim>); until all of them are approved it is
//     worn as its ramp. line: Dr. V's note in the personnel file.
//   suitUnlocked(suit, level, feats) -> bool      suitRamp(id) -> the ramp (mint for an unknown id)
//   SKIN_SHEETS: the 20 diver sheets a skin repaints.   skinSheet(id, base) -> the skin's name for a base sheet.
//   skinReady(suit, lookup) -> bool: every skin sheet and its base sheet are registered and approved, with the base's frames,
//     frame size and anchor. lookup(name) -> manifest entry or null.
//   recolourPixels(rgba, ramp) -> changed pixel count. Rewrites, in place, every pixel within NEAR of a mint suit colour to the
//     same place on `ramp`, keeping its offset from that colour (so anti-aliased edges keep their shading). Mint in, mint out.
import { BOSS_LAYERS } from "./bosses.js";

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
const lighten = (h, t) => hex(rgb(h).map((v) => v + (255 - v) * t));
const ramp = (main, shade, deep) => ({ main, shade, deep, hi: lighten(main, 0.7), glint: lighten(main, 0.85) });

export const MINT = { main: "#7CF5D0", shade: "#3FC9A4", deep: "#1B3E45", hi: "#D9FFF3", glint: "#E8FFFA" }; // the art's own suit colours (palette.js hero)
const STRAIN_SUITS = { // each strain's own colour, issued by its feat (feats.js strain-<id>)
  sentinel: ["SENTINEL STEEL", "#9FB4C8", "#6F859B", "#232C36"], hive_mother: ["HIVE ROSE", "#F27DB8", "#C2558C", "#3D1630"],
  prism_core: ["PRISM VIOLET", "#B983FF", "#8B5FD9", "#2B1D4A"], dread_maw: ["MAW CRIMSON", "#E8556B", "#B5384C", "#3D1219"],
  pyroclast: ["PYRO EMBER", "#F2502A", "#BF3414", "#3D1208"], vector: ["VECTOR LIME", "#B6F04A", "#86BD2A", "#2A3D0E"],
  rime_stalker: ["RIME BLUE", "#8FD8FF", "#5FA8D9", "#1B3347"],
};
// The final wardrobe (Mathew, 2026-11-10): eight suits on the Clearance track, the coolest issued last.
const WARDROBE = [
  ["burn-team", "BURN TEAM", 5, ramp("#6A4030", "#4A2A20", "#1E1210"), ["#4A4248", "#FF7A2E"], "Fire suppression. The scorching was not part of the issue."],
  ["tagged", "TAGGED", 10, ramp("#3A2A4A", "#281C34", "#120C18"), ["#2E2C36", "#FF3DA8"], "Came back from a dive covered in paint. Source of the paint: not established."],
  ["field-medic", "FIELD MEDIC", 15, ramp("#F4F5F8", "#BCC2CC", "#3A4150"), ["#F2F3F5", "#E0303C"], "Medical cover. Does not entitle the wearer to sick leave."],
  ["circuit", "CIRCUIT", 20, ramp("#1F7A4A", "#135434", "#0C2A1C"), ["#1F7A4A", "#E0A040"], "The suit runs its own diagnostics. It does not share them."],
  ["pit-crew", "PIT CREW", 25, ramp("#2B4ACF", "#1E3494", "#101A4A"), ["#E23B2E", "#2B4ACF"], "Fastest turnaround in the lab. The number was already painted on."],
  ["bone-white", "BONE WHITE", 30, ramp("#DCCFA8", "#A89C7A", "#3A3428"), ["#34322E", "#F2EEE2"], "Night shift. The lights are for us, not for you."],
  ["chrome", "CHROME", 40, ramp("#C4CCD8", "#7A8498", "#20242E"), ["#EAF4FF", "#5A6478"], "Polished to regulation. Fingerprints are logged."],
  ["glitch", "GLITCH", 50, ramp("#6AF0A0", "#3AB070", "#14402A"), ["#FF28C8", "#00E6FF"], "Failed every inspection. Keeps coming back to the rack."],
].map(([id, name, level, r, chip, line]) => ({ id, name, level, ramp: r, chip, skin: true, line }));
const swatch = (r) => [r.main, r.shade];
export const SUITS = [
  { id: "mint", name: "STANDARD ISSUE", level: 1, ramp: MINT, chip: swatch(MINT) },
  ...WARDROBE,
  ...Object.keys(BOSS_LAYERS).map((s) => { const r = ramp(...STRAIN_SUITS[s].slice(1)); return { id: `strain-${s}`, name: STRAIN_SUITS[s][0], feat: `strain-${s}`, ramp: r, chip: swatch(r) }; }),
];
export const getSuit = (id) => SUITS.find((s) => s.id === id) ?? SUITS[0];
export const suitRamp = (id) => getSuit(id).ramp;
export const suitUnlocked = (suit, level, feats = {}) => (suit.feat ? !!feats[suit.feat] : level >= suit.level);

export const SKIN_SHEETS = ["s", "se", "e", "ne", "n"].flatMap((d) => ["idle", "run", "dash", "hit"].map((a) => `hero/diver_${d}_${a}`));
export const skinSheet = (id, base) => `hero/skins/${id}/${base.slice("hero/".length)}`;
const sameFrames = (a, b) => a.frames === b.frames && a.frameW === b.frameW && a.frameH === b.frameH && a.anchor?.[0] === b.anchor?.[0] && a.anchor?.[1] === b.anchor?.[1];
export function skinReady(suit, lookup) {
  if (!suit?.skin) return false;
  return SKIN_SHEETS.every((base) => {
    const b = lookup(base), s = lookup(skinSheet(suit.id, base));
    return !!(b?.approved && s?.approved && sameFrames(b, s));
  });
}

const KEYS = ["main", "shade", "deep", "hi", "glint"];
const FROM = KEYS.map((k) => rgb(MINT[k]));
export const NEAR = 40; // RGB distance: wide enough for anti-aliased suit edges, too narrow to reach the visor, tank or gun

export function recolourPixels(data, to) {
  if (to === MINT) return 0;
  const target = KEYS.map((k) => rgb(to[k]));
  let changed = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    let best = -1, bd = NEAR * NEAR + 1;
    for (let j = 0; j < FROM.length; j++) {
      const d = (data[i] - FROM[j][0]) ** 2 + (data[i + 1] - FROM[j][1]) ** 2 + (data[i + 2] - FROM[j][2]) ** 2;
      if (d < bd) { bd = d; best = j; }
    }
    if (best < 0) continue;
    for (let c = 0; c < 3; c++) data[i + c] = Math.max(0, Math.min(255, target[best][c] + data[i + c] - FROM[best][c]));
    changed++;
  }
  return changed;
}

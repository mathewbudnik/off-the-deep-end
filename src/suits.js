// Suits (docs/2026-11-09-lab-career-design.md §4): looks only. The hero is always the containment-suit diver; a suit swaps the
// suit's five colours and nothing else. No DOM; not a sim file.
//   SUITS: [{ id, name, level? | feat?, ramp: { main, shade, deep, hi, glint } }]   level: the Clearance level that issues it; feat: the feat that does.
//   suitUnlocked(suit, level, feats) -> bool      suitRamp(id) -> the ramp (mint for an unknown id)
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
export const SUITS = [
  { id: "mint", name: "STANDARD ISSUE", level: 1, ramp: MINT },
  { id: "hazard", name: "HAZARD ORANGE", level: 5, ramp: ramp("#FF9A3D", "#D96A1F", "#4A2410") },
  { id: "navy", name: "DEEP NAVY", level: 10, ramp: ramp("#5B8CFF", "#3A5FCC", "#16224A") },
  { id: "quarantine", name: "QUARANTINE YELLOW", level: 15, ramp: ramp("#F2F0A0", "#C4C06A", "#45431C") }, // a pale lemon: pure yellow is the danger tells', and a lime read as Vector Lime
  { id: "bone", name: "BONE WHITE", level: 20, ramp: ramp("#E8E4D8", "#B8B2A2", "#3A3832") },
  { id: "rust", name: "DECOMMISSIONED", level: 35, ramp: ramp("#B5654A", "#8A4632", "#33180F") },
  { id: "gold", name: "GOLD LEAF", level: 50, ramp: ramp("#E9C46A", "#BF9A3E", "#40300E") }, // a paler metal gold: pure gold sat on the danger yellow
  ...Object.keys(BOSS_LAYERS).map((s) => ({ id: `strain-${s}`, name: STRAIN_SUITS[s][0], feat: `strain-${s}`, ramp: ramp(...STRAIN_SUITS[s].slice(1)) })),
];
export const getSuit = (id) => SUITS.find((s) => s.id === id) ?? SUITS[0];
export const suitRamp = (id) => getSuit(id).ramp;
export const suitUnlocked = (suit, level, feats = {}) => (suit.feat ? !!feats[suit.feat] : level >= suit.level);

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

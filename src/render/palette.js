// Art-spec palette (docs/art-spec.md section 2). Hex values only; used by canvas drawing and the page CSS.
// Mint is the hero's alone, warm pastels mark hope only, and danger yellow is for wind-ups and enemy shots.
export const PALETTE = {
  hero: { main: "#7CF5D0", shade: "#3FC9A4", hi: "#D9FFF3", visor: "#120E2A", glint: "#E8FFFA", tank: "#B9A4FF", tankShade: "#8B76D9" },
  world: { abyss: "#0B0A1F", deep: "#15133A", plate: "#232055", edge: "#2F2B6B", sheen: "#3A4C8F" },
  mutant: ["#6F5A86", "#4D3F63", "#5E6B8A", "#CDBFAE", "#B08F8A", "#9C93B5"],
  hope: { peach: "#FFB59A", pink: "#FF9EC7", orange: "#FFB36B" },
  pod: { main: "#33FF66", deep: "#0E7A34" }, // pods and their signals (Mathew 2026-11-08): go-to green, never the coral/yellow of enemy tells
  shade: "#00000080", // 50% black: backing for HUD rings and bars
  flash: "#FFFFFF", // neutral white hit flash
  danger: "#F4E04D",
  siren: "#FF4058",
  heart: { full: "#ff4d6d", empty: "#3a2228", shine: "#ffb3c1" }, // HUD hearts (prototype colours)
  element: { plasma: "#FF8A1A", radiation: "#A8FF3E", nanites: "#C06BFF", cryo: "#7FE6FF", gravity: "#4D7BFF" }, // Borderlands-bright element colours (pips, numbers)
  status: { rupture: "#C2183A", toxin: "#A8FF3E" }, // status buildup meters (status.js): rupture red; toxin is Radiation green
  ink: "#07060F", // near-black comic outline
  water: "#9FE8FF", // pale water: bubbles and spray streaks only (the shield bubble, spawn grates)
  loot: { common: "#F4F1E8", rare: "#3EC1FF", prismatic: "#B05CFF", mythic: "#FF9F1A" }, // rarity colours
  crit: "#FFE03A",
  gild: "#FFC233", // Midas Apocalypse's gilded foes (item pass I1)
  exposed: "#FFB347", // Meltdown Core's exposed foes (combat.js EXPOSE_COLOUR)
  done: "#5BE38A", missed: "#9A98B0", // event end stamps: green DONE, grey MISSED
  term: { text: "#C9B8FF", panel: "#0E0C26", dim: "#8A86A8" },
  diorama: { steel: "#9A96BE", cage: "#16143A", base: "#464B78", scan: "#0000001F" }, // descent card capsule: rivets and cable, cage, base plate, CCTV scanlines (12% black)
};

// Element colours for reel pips and damage numbers. Kinetic is white.
export const ELEMENT_COLOUR = {
  plasma: PALETTE.element.plasma, radiation: PALETTE.element.radiation, nanites: PALETTE.element.nanites,
  cryo: PALETTE.element.cryo, gravity: PALETTE.element.gravity, kinetic: PALETTE.loot.common,
};

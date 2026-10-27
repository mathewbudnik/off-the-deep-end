// Art-spec palette (docs/art-spec.md section 2). Hex values only; used by canvas drawing and the page CSS.
// Mint is the hero's alone, warm pastels mark hope only, and danger yellow is for wind-ups and enemy shots.
export const PALETTE = {
  hero: { main: "#7CF5D0", shade: "#3FC9A4", hi: "#D9FFF3", visor: "#120E2A", glint: "#E8FFFA", tank: "#B9A4FF", tankShade: "#8B76D9" },
  world: { abyss: "#0B0A1F", deep: "#15133A", plate: "#232055", edge: "#2F2B6B", sheen: "#3A4C8F" },
  mutant: ["#6F5A86", "#4D3F63", "#5E6B8A", "#CDBFAE", "#B08F8A", "#9C93B5"],
  hope: { peach: "#FFB59A", pink: "#FF9EC7", orange: "#FFB36B" },
  flash: "#FFFFFF", // neutral white hit flash
  danger: "#F4E04D",
  siren: "#FF4058",
  element: { lime: "#B8E63C", violet: "#9B5DE5", navy: "#3F5BD6", cyan: "#4FD8F0" }, // element pips on reel cards
  term: { text: "#C9B8FF", panel: "#0E0C26", dim: "#8A86A8" },
};

// Reel-card element pip colours. Kinetic has no pip.
export const ELEMENT_COLOUR = {
  plasma: PALETTE.hope.orange, radiation: PALETTE.element.lime, nanites: PALETTE.element.violet,
  gravity: PALETTE.element.navy, cryo: PALETTE.element.cyan,
};

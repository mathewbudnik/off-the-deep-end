// Which mutant sheet family each enemy type draws with (mutants/<base>_<anim>). Shared by draw.js (live enemies) and
// fx.js (cleared enemies waiting for their pop).
export const SHEET_BASE = { swarmer: "swarmer", runner: "runner", lunger: "lunger", marked: "marked_target", boss: "boss_amalgam", spitter: "runner", eel: "lunger", puffer: "swarmer" };
export const idleSheet = (type) => `mutants/${SHEET_BASE[type] || type}_idle`;

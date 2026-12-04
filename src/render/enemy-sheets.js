// Which mutant sheet family each enemy type draws with (mutants/<base>_<anim>). Shared by draw.js (live enemies) and
// fx.js (cleared enemies waiting for their pop).
export const SHEET_BASE = { swarmer: "swarmer", runner: "runner", lunger: "lunger", marked: "marked_target", boss: "boss_amalgam", spitter: "runner", eel: "lunger", puffer: "swarmer", bloater: "swarmer", shieldbearer: "lunger", brood: "swarmer" };
// A type drawn on another type's sheet (spitter on runner, eel on lunger, puffer on swarmer) until its own art lands
// (docs/ART-HOOKS.md). draw.js tints these in their own colour so the two never read alike (cycle 3).
export const borrowsSheet = (type) => SHEET_BASE[type] !== type && Object.hasOwn(SHEET_BASE, SHEET_BASE[type]);
// The family a type draws with right now: its own mutants/<type>_idle once that sheet is loaded (no code change when the
// art lands), else the borrowed one. has(name) is assets.js getSheet.
export const sheetBase = (type, has) => (borrowsSheet(type) && has(`mutants/${type}_idle`) ? type : SHEET_BASE[type] || type);
export const idleSheet = (type, has = () => false) => `mutants/${sheetBase(type, has)}_idle`;

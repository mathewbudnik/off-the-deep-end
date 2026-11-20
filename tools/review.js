// Review gallery (review.html): each changed screen rendered by the game's own code on fixture data, so a slice can be
// reviewed without playing to it. review.html lists every view; review.html?view=<id> renders one at phone size.
// tools/review_shots.mjs screenshots each view with headless Chrome. Dev tool only: nothing in the game imports this.
import { VIEWS } from "./review-views.mjs";
import { loadAssets, applySuit, getSheet } from "../src/render/assets.js";
import { createStorage } from "../src/storage.js";
import { showResult } from "../src/ui/result.js";
import { careerModel, showCareer } from "../src/ui/career.js";
import { showBoard } from "../src/ui/board.js";
import { showRunFile } from "../src/ui/runfile.js";
import { showHome, homeModel } from "../src/ui/home.js";
import { cardModel, drawShareCard } from "../src/ui/sharecard.js";
import { SUITS, getSuit, recolourPixels } from "../src/suits.js";
import { ensureLabType } from "../src/ui/lab-type.css.js";
import { showCount, showPause, pauseButton } from "../src/ui/pause.js";
import { buildModel } from "../src/pause.js";
import { shutter, SHUTTER_MS } from "../src/ui/fx.js";
import { showSettings } from "../src/ui/settings.js";
import { showIntake } from "../src/ui/intake.js";
import { showCredits } from "../src/ui/credits.js";
import { showDoors } from "../src/ui/doors.js";
import { computeView, draw } from "../src/render/draw.js";
import { createFx, fxEvents, fxUpdate } from "../src/render/fx.js";
import { createGame } from "../src/game.js";
import { autopilot } from "../src/harness.js";
import { ALL_BOSS_LAYERS, bossForDay } from "../src/bosses.js";
import { doorLines } from "../src/doors.js";
import { showStats, statsModel } from "../src/ui/stats.js";
import { showBriefing } from "../src/ui/briefing.js";
import { buildDay } from "../src/daily.js";
import { showWhatsNew } from "../src/ui/whats-new.js";
import { PATCH_NOTES } from "../src/patch-notes.js";
import { DEFAULTS as SETTINGS } from "../src/settings.js";

const ui = document.getElementById("ui");
const view = new URLSearchParams(location.search).get("view");
const shot = new URLSearchParams(location.search).get("shot"); // one view in a phone-sized frame at 2x, for tools/review_shots.mjs
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const day = (n) => new Date(Date.UTC(2026, 11, n)).toISOString().slice(0, 10); // December 2026
const BUILD = ["daisy-zapper", "pocket-boom", "rage-juice", "needle-nose", "frostbite-fang", "toxic-drool"];
const POSTMORTEM = { killer: { name: "LUNGER", sprite: "mutants/lunger_idle.png", depth: 4 }, rows: [
  { id: "weapon", label: "PLASMA PISTOL", amount: 9120, share: 0.52 }, { id: "items", label: "Items", amount: 4910, share: 0.28 },
  { id: "reactions", label: "Reactions", amount: 2280, share: 0.13 }, { id: "status", label: "Burns and toxins", amount: 1230, share: 0.07 }] };
const death = (n, o = {}) => ({ key: day(n), dive: n, tierReached: 4, cleared: false, layersBroken: 0, cracked: [2, null, null], eventsWon: 1, build: BUILD.slice(0, 4), reactionIds: [], path: [],
  stats: { kills: 96, time: 104, weapon: "pistol", levels: { "daisy-zapper": 2, "pocket-boom": 1, "rage-juice": 1, "needle-nose": 1 }, dashes: 14, heartsLost: 5 }, ...o });
const clear = (n, o = {}) => ({ key: day(n), dive: n, tierReached: 6, cleared: true, clearTime: 203, layersBroken: 3, cracked: [2, 4, 6], eventsWon: 2, build: BUILD, reactionIds: ["pinball-blast"], reactions: ["PINBALL BLAST"], path: [],
  stats: { kills: 214, time: 203, weapon: "pistol", levels: Object.fromEntries(BUILD.map((id) => [id, 2])), dashes: 22, heartsLost: 3 }, ...o });
const tabButton = (label) => [...document.querySelectorAll("button.bd-tab")].find((b) => b.textContent === label);
const profile = { subject: "4821", signature: null, onboarded: true, coached: true };

// A stand-in for the frozen arena under an overlay: the floor colour, a grid, and the pause button where the fight shows it.
function arena() {
  const a = document.createElement("div");
  a.style.cssText = "position:fixed;inset:0;background:#2A2458;background-image:linear-gradient(#3A347066 1px,transparent 1px),linear-gradient(90deg,#3A347066 1px,transparent 1px);background-size:48px 48px";
  ui.appendChild(a);
  ui.appendChild(pauseButton(() => {}));
}

const RENDER = {
  // The score tally (ui/tally.js, S2), shown whole: a death that misses the best, and a clear that beats it (NEW BEST, the burn).
  "tally-death"() {
    const score = { total: 14820, depths: 3, layers: 0, cleared: false, dive: 7500, endless: 0, combat: 5520, cleanFloors: 1, events: 1, bossSpeed: 0, bestMultiplier: 2.5, bestChain: 61 };
    showResult(ui, death(4, { score }), { subject: "4821", reveal: true, history: [{ key: day(2), score: 31200 }], onBack() {} });
    document.querySelector(".rp-sheet")?.click(); // a tap shows every step at once
    document.querySelector(".tl-ledger")?.scrollIntoView({ block: "center" });
  },
  "tally-best"() {
    const score = { total: 52340, depths: 6, layers: 3, cleared: true, dive: 30000, endless: 0, combat: 14540, cleanFloors: 4, events: 2, bossSpeed: 2200, bestMultiplier: 4, bestChain: 133 };
    showResult(ui, clear(4, { score }), { subject: "4821", reveal: true, history: [{ key: day(2), score: 41220 }], onBack() {} });
    document.querySelector(".rp-sheet")?.click();
    document.querySelector(".tl-ledger")?.scrollIntoView({ block: "center" });
  },
  "receipt-death"() {
    const s = createStorage(memory());
    for (let n = 1; n <= 3; n++) s.awardDive(death(n, { eventsWon: 0 }));
    const r = death(4);
    showResult(ui, r, { subject: "4821", career: s.awardDive(r), reveal: false, streakDays: 4, onBack() {} });
  },
  "receipt-levelup"() {
    const s = createStorage(memory());
    let n = 1;
    while (s.getCareer().total < 330) s.awardDive(death(n++, { eventsWon: 0 }));
    const r = clear(n);
    showResult(ui, r, { subject: "4821", career: s.awardDive(r), reveal: false, streakDays: n, onBack() {} });
    const sheet = document.querySelector(".rp-sheet"); // a long report scrolls: show the end, where the receipt is
    if (sheet) sheet.scrollTop = sheet.scrollHeight;
  },
  "file-new"() {
    const s = createStorage(memory());
    showCareer(ui, careerModel(s.getCareer(), s.history(), "0007"), {});
  },
  async "file-veteran"() {
    const s = createStorage(memory());
    for (let n = 1; n <= 24; n++) s.awardDive(n % 5 === 0 ? death(n) : clear(n, n === 12 ? { stats: { ...clear(n).stats, dashes: 0 } } : {}));
    s.setSuit("field-medic"); s.setTitle("STEADY HANDS");
    await applySuit(getSuit("field-medic"));
    showCareer(ui, careerModel(s.getCareer(), s.history(), "4821"), {});
  },
  suits() {
    const sh = getSheet("hero/hero_s0_stand") ?? getSheet("hero/hero_s0_idle"), art = sh?.art ?? sh?.img;
    const grid = document.createElement("div");
    grid.style.cssText = "position:fixed;inset:0;padding:18px 10px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px 6px;align-content:start;background:#15133A;font:11px ui-monospace,monospace;color:#F4F1E8;text-align:center";
    for (const suit of SUITS) {
      const cell = document.createElement("div"), c = document.createElement("canvas");
      c.width = sh?.frameW ?? 64; c.height = sh?.frameH ?? 64;
      c.style.cssText = "width:96px;height:96px;image-rendering:pixelated;background:#0B0A1F;border:1px solid #3A3570";
      if (art) {
        const g = c.getContext("2d");
        g.drawImage(art, 0, 0, c.width, c.height, 0, 0, c.width, c.height);
        const px = g.getImageData(0, 0, c.width, c.height);
        recolourPixels(px.data, suit.ramp);
        g.putImageData(px, 0, 0);
      }
      const label = document.createElement("div");
      label.textContent = suit.name;
      const lock = document.createElement("div");
      lock.textContent = (suit.feat ? "strain feat" : `Clearance ${suit.level}`) + (suit.skin ? " · flat until its art lands" : "");
      lock.style.color = "#8A86A8";
      cell.append(c, label, lock);
      grid.appendChild(cell);
    }
    ui.appendChild(grid);
  },
  home() {
    const history = Array.from({ length: 9 }, (_, i) => ({ key: day(i + 1), cleared: i % 2 === 0, tierReached: 5 }));
    showHome(ui, homeModel({ todayKey: day(10), history, profile, now: new Date(Date.UTC(2026, 11, 10, 16)), title: "FIELD DIVER" }), { weapon: "pistol", todayKey: day(10), onCareer() {}, onDive() {}, onStats() {}, onNotebook() {} });
  },
  // Ranked by score since S3: the plates (ui/board/row.png, row_you.png) with the top three's tags, the score over depth and time.
  board() {
    const row = (position, username, tier, timeAlive, title, suit, score, killed = tier >= 6) => ({ position, username, score, tier, killed, timeAlive, clearTime: killed ? timeAlive : null, title, suit });
    showBoard(ui, { rows: [row(1, "Ace", 9, 301, "CHIEF OF THE DEEP", "glitch", 61840), row(2, "mara", 6, 188, "RUSH ORDER", "strain-vector", 52340), row(3, "Deepwell", 6, 204, "SENIOR DIVER", "bone-white", 48115),
      row(4, "kit_", 5, 219, "STEADY HANDS", "tagged", 41220), row(5, "Brine", 6, 131, "FIELD DIVER", "burn-team", 39760), row(6, "newfish", 3, 82, "INTERN", "mint", 11480)],
      mine: row(412, "Mat", 4, 104, "LAB TECH", "burn-team", 14820), onBack() {} });
  },
  // The debrief's rank slot (S3): the placing, today's score histogram with your band, and the rival tag.
  "result-score-rank"() {
    const s = createStorage(memory());
    const score = { total: 14820, depths: 3, layers: 0, cleared: false, dive: 7500, endless: 0, combat: 5520, cleanFloors: 1, events: 1, bossSpeed: 0, bestMultiplier: 2.5, bestChain: 61 };
    const r = death(4, { score });
    showResult(ui, r, { subject: "4821", career: s.awardDive(r), reveal: false, streakDays: 4, onBack() {}, onBoard() {}, transmit: true,
      rankLine: Promise.resolve({ text: "Top 30% today · #412 of 1,380 so far", top: "#1 Ace · 61,840 · 6/6 +3 · 5:01", guest: false,
        histogram: { bins: [40, 160, 290, 310, 220, 150, 90, 60, 30, 18, 8, 4], max: 61840, mine: 2 }, rival: "Kelp_Queen is 340 ahead" }) });
    setTimeout(() => document.querySelector(".bd-hist")?.scrollIntoView({ block: "center" }), 80);
  },
  // Score S4: TODAY by a stat tab (CHAIN), each row's big number the stat, its score under it.
  "board-stats"() {
    const row = (position, username, bestChain, score, tier, title, suit) => ({ position, runId: "r" + position, username, score, kills: bestChain * 2, bestChain, tier, killed: tier >= 6, timeAlive: 240, clearTime: tier >= 6 ? 240 : null, title, suit });
    const v = showBoard(ui, { rows: [], onBack() {}, onTab() {}, onRow() {} });
    document.querySelector(".bd-stat:nth-child(2)")?.click();
    v.set({ rows: [row(1, "kit_", 188, 41220, 5, "STEADY HANDS", "tagged"), row(2, "Ace", 160, 61840, 9, "CHIEF OF THE DEEP", "glitch"), row(3, "mara", 133, 52340, 6, "RUSH ORDER", "strain-vector"),
      row(4, "Brine", 120, 39760, 6, "FIELD DIVER", "burn-team"), row(5, "Mat", 61, 14820, 4, "LAB TECH", "burn-team")], mine: null });
  },
  // Score S4: a row's run file over the board (the replay already read): build, route with a dose, ledger, best chain, killer, WATCH.
  "run-file"() {
    const row = { position: 3, runId: "r3", username: "Deepwell", title: "SENIOR DIVER", suit: "bone-white", score: 48115, kills: 214, bestChain: 133, tier: 6, killed: false, timeAlive: 204, clearTime: null,
      build: Object.fromEntries(BUILD.slice(0, 7).map((id, i) => [id, (i % 3) + 1])) };
    showBoard(ui, { rows: [{ ...row, position: 1, username: "Ace", score: 61840 }, row], onBack() {}, onRow() {} });
    const score = { total: 48115, depths: 5, layers: 1, cleared: false, dive: 15500, endless: 0, combat: 30815, cleanFloors: 1, events: 1, bossSpeed: 0, bestMultiplier: 3, bestChain: 133 };
    const file = { finished: true, killer: "Rime Stalker · depth 6", doors: ["flooded", "vents", "quiet", "flooded"], doses: [{ id: BUILD[1], cost: "heart", reel: 2 }],
      result: { key: day(9), cleared: false, score, stats: { kills: 214 } } };
    showRunFile(ui, row, { load: async () => file, onWatch() {} });
  },
  "board-alltime"() {
    const row = (position, username, day, tier, timeAlive, title, suit, killed = tier >= 6) => ({ position, username, day, tier, killed, timeAlive, clearTime: killed ? timeAlive : null, title, suit });
    const v = showBoard(ui, { rows: [], onBack() {}, onTab() {} });
    tabButton("ALL TIME").click();
    v.set({ rows: [row(1, "Ace", "2026-11-04", 11, 512, "CHIEF OF THE DEEP", "chrome"), row(2, "Deepwell", "2026-11-07", 9, 433, "SENIOR DIVER", "bone-white"),
      row(3, "mara", "2026-11-02", 6, 171, "RUSH ORDER", "strain-vector"), row(4, "kit_", "2026-11-09", 6, 199, "STEADY HANDS", "pit-crew"), row(5, "Brine", "2026-11-05", 5, 160, "FIELD DIVER", "burn-team")],
      mine: row(23, "Mat", "2026-11-08", 6, 241, "LAB TECH", "burn-team") });
  },
  "board-mine"() {
    const dive = (d, tierReached, time, kills, cleared = false, endlessTier = null) => ({ key: `2026-11-${String(d).padStart(2, "0")}`, tierReached, time, kills, cleared, clearTime: cleared ? time : null, endlessTier, score: tierReached * 6200 + kills * 31, bestChain: Math.round(kills / 2.1) });
    showBoard(ui, { rows: [], onBack() {}, history: [dive(3, 2, 61, 24), dive(4, 4, 150, 88), dive(5, 6, 262, 201, true), dive(6, 3, 104, 51), dive(7, 6, 330, 266, true, 8), dive(8, 5, 189, 140), dive(9, 4, 132, 97)] });
    tabButton("MINE").click();
  },
  "pause-sheet"() {
    arena();
    showPause(ui, { title: "Dive 045 · lab depth 4", items: buildModel(new Map([["daisy-zapper", 2], ["pocket-boom", 1], ["rage-juice", 3], ["needle-nose", 1], ["frostbite-fang", 1]])),
      extras: [{ label: () => "sound: on", onClick() {} }, { label: () => "settings", onClick() {} }] }, {});
  },
  "settings-home"() {
    const history = Array.from({ length: 9 }, (_, i) => ({ key: day(i + 1), cleared: i % 2 === 0, tierReached: 5 }));
    showHome(ui, homeModel({ todayKey: day(10), history, profile, now: new Date(Date.UTC(2026, 11, 10, 16)), title: "FIELD DIVER" }), { weapon: "pistol", todayKey: day(10), onSettings() {}, onCareer() {}, onDive() {}, onStats() {}, onNotebook() {} });
    showSettings(ui, { ...SETTINGS, music: 0.6, shake: 0.4, haptics: false }, { onClose() {}, onCredits() {} });
  },
  "settings-pause"() {
    arena();
    showPause(ui, { title: "Dive 045 · lab depth 4", items: buildModel(new Map([["daisy-zapper", 2], ["rage-juice", 3]])), extras: [{ label: () => "sound: on", onClick() {} }, { label: () => "settings", onClick() {} }] }, {});
    showSettings(ui, { ...SETTINGS }, { onClose() {} });
  },
  "home-after-board"() {
    const history = Array.from({ length: 10 }, (_, i) => ({ key: day(i + 1), cleared: i % 2 === 0, tierReached: 5 }));
    const rows = [{ position: 1, username: "Ace", tier: 9 }, { position: 2, username: "mara", tier: 6 }, { position: 3, username: "Deepwell", tier: 6 }];
    showHome(ui, homeModel({ todayKey: day(10), history, profile, result: death(10), now: new Date(Date.UTC(2026, 11, 10, 16)), title: "FIELD DIVER" }),
      { weapon: "pistol", todayKey: day(10), onBoard() {}, onSettings() {}, boardTop: Promise.resolve(rows), onCareer() {}, onStats() {}, onNotebook() {} });
  },
  "result-with-rank"() {
    const s = createStorage(memory());
    const r = death(4);
    showResult(ui, r, { subject: "4821", career: s.awardDive(r), reveal: false, streakDays: 4, onBack() {}, onBoard() {}, transmit: true,
      rankLine: Promise.resolve({ text: "Top 30% today · #412 of 1,380 so far", top: "#1 Ace · 6/6 +3 · 5:01", guest: false }) });
    const sheet = document.querySelector(".rp-sheet");
    if (sheet) setTimeout(() => { sheet.scrollTop = sheet.scrollHeight; }, 50);
  },
  "result-death-killer"() {
    const s = createStorage(memory());
    const r = death(5);
    showResult(ui, r, { subject: "4821", career: s.awardDive(r), reveal: false, streakDays: 5, onBack() {}, transmit: true, postmortem: POSTMORTEM });
  },
  "result-damage-table"() {
    const s = createStorage(memory());
    const r = death(6, { tierReached: 6, layersBroken: 1 });
    showResult(ui, r, { subject: "4821", career: s.awardDive(r), reveal: false, onBack() {}, transmit: true, postmortem: { ...POSTMORTEM, killer: { boss: true, name: null, sprite: "mutants/boss_rime_stalker_idle.png", depth: 6 } } });
    const file = document.querySelector(".rp-file");
    if (file) { file.open = true; setTimeout(() => file.scrollIntoView({ block: "end" }), 50); }
  },
  "result-clear"() {
    const s = createStorage(memory());
    const r = clear(7);
    showResult(ui, r, { subject: "4821", career: s.awardDive(r), streakDays: 7, onBack() {}, transmit: true, postmortem: POSTMORTEM }); // reveals live: the receipt ticks in
  },
  "board-landed"() {
    const row = (position, username, tier, timeAlive, title, suit, killed = tier >= 6) => ({ position, username, score: 62000 - position * 1730, tier, killed, timeAlive, clearTime: killed ? timeAlive : null, title, suit });
    const rows = Array.from({ length: 30 }, (_, i) => row(i + 1, ["Ace", "mara", "Deepwell", "kit_", "Brine", "newfish"][i % 6] + (i > 5 ? i : ""), Math.max(2, 9 - Math.floor(i / 4)), 300 - i * 6, "FIELD DIVER", "mint"));
    rows[20] = row(21, "Mat", 4, 104, "LAB TECH", "burn-team");
    showBoard(ui, { rows, mine: rows[20], onBack() {}, onStats() {} });
  },
  "home-living"() {
    const history = Array.from({ length: 9 }, (_, i) => ({ key: day(i + 1), cleared: i % 2 === 0, tierReached: 5 }));
    showHome(ui, homeModel({ todayKey: day(10), history, profile, now: new Date(Date.UTC(2026, 11, 10, 16)), title: "FIELD DIVER" }), { weapon: "pistol", todayKey: day(10), firstShow: true, suitIssued: true, onSettings() {}, onCareer() {}, onDive() {}, onStats() {}, onNotebook() {} });
  },
  "home-glass-tap"() {
    const history = Array.from({ length: 3 }, (_, i) => ({ key: day(i + 7), cleared: false, tierReached: 4 }));
    showHome(ui, homeModel({ todayKey: day(10), history, profile, now: new Date(Date.UTC(2026, 11, 10, 16)) }), { weapon: "pistol", todayKey: day(10), onSettings() {}, onCareer() {}, onDive() {}, onStats() {}, onNotebook() {} });
    const glass = document.querySelector(".hm-glass"); // a tap on the left of the glass: the diver turns and flinches, bubbles burst
    if (glass) setTimeout(() => { const r = glass.getBoundingClientRect(); glass.dispatchEvent(new MouseEvent("click", { clientX: r.left + r.width * 0.2, clientY: r.top + r.height * 0.55, bubbles: true })); document.querySelectorAll(".hm-pop").forEach((b) => { b.style.animationPlayState = "paused"; b.style.animationDelay = "-0.35s"; }); }, 100);
  },
  "intake-ticking"() {
    showIntake(ui, { subject: "4821", date: "11 NOV" }, {}); // plays live: the form slides in and the lines tick in turn
  },
  "intake-signed"() {
    showIntake(ui, { subject: "4821", date: "11 NOV" }, {});
    setTimeout(() => { // a signature drawn through the real pointer handlers; the stamp slams and the flag peels
      const svg = document.querySelector(".in-form svg"), r = svg.getBoundingClientRect();
      const at = (x, y) => ({ clientX: r.left + (x / 252) * r.width, clientY: r.top + (y / 92) * r.height, pointerId: 1, bubbles: true });
      svg.dispatchEvent(new PointerEvent("pointerdown", at(14, 62)));
      for (const [x, y] of [[40, 30], [62, 66], [88, 24], [112, 58], [140, 34], [168, 62], [196, 40], [226, 52]]) svg.dispatchEvent(new PointerEvent("pointermove", at(x, y)));
    }, 200);
  },
  "briefing-dossier"() {
    const rows = [{ position: 1, username: "Ace", tier: 9 }, { position: 2, username: "maraschino", tier: 6 }, { position: 3, username: "Deepwell", tier: 5 }];
    showBriefing(ui, { ...buildDay(day(10)), weapon: "pistol" }, () => {}, { streakDays: 5, boardTop: Promise.resolve(rows) });
  },
  "whats-new"() { // what a returning player sees once on the home screen after an update
    showWhatsNew(ui, PATCH_NOTES.slice(0, 2), { onClose() {} });
  },
  "briefing-rule"() { // daily rule R2: the longest rule line, on a first dive (the rule shows even with the file closed)
    showBriefing(ui, { ...buildDay(day(10), { rule: "noRerolls" }), weapon: "pistol" }, () => {}, { firstDive: true });
  },
  "board-rule"() {
    const row = (position, username, tier, timeAlive, score) => ({ position, username, score, tier, killed: tier >= 6, timeAlive, clearTime: tier >= 6 ? timeAlive : null, title: "FIELD DIVER", suit: "mint" });
    showBoard(ui, { rows: [row(1, "Ace", 9, 301, 81840), row(2, "mara", 6, 188, 62340), row(3, "Deepwell", 5, 204, 38115)], rule: "LONG CHAIN", onBack() {} });
  },
  "tally-rule"() {
    const score = { total: 14820, depths: 3, layers: 0, cleared: false, dive: 7500, endless: 0, combat: 5520, cleanFloors: 1, events: 1, bossSpeed: 0, bestMultiplier: 2.5, bestChain: 61 };
    showResult(ui, { ...death(4, { score }), rule: "swarm" }, { subject: "4821", reveal: true, history: [{ key: day(2), score: 31200 }], onBack() {} });
    document.querySelector(".rp-sheet")?.click();
    document.querySelector(".tl-ledger")?.scrollIntoView({ block: "center" });
  },
  "stats-fl1"() {
    const tiers = [1, 3, 6, 2, 4, 1, 5, 6, 3, 1];
    const history = tiers.map((t, i) => ({ key: day(i + 1), dive: i + 1, tierReached: t, cleared: t === 6 && i % 2 === 0, clearTime: 190, weapon: "pistol", kills: 80 }));
    showStats(ui, statsModel(history, day(10), "4821"), { onLab() {}, onNotebook() {} });
  },
  // A real fight frame (the game's own draw), 12 s into a seeded dive, with the chain staged at x2.5 and a puffer kill floating its points.
  "chain-hud"() {
    const game = createGame("2026-10-05", createStorage(memory()), { rngSeed: 1 });
    game.dive(); game.release(game.day.draft[0]);
    for (let i = 0; i < 240; i++) game.step(1 / 20, autopilot(game.world));
    const w = game.world, s = w.score, fx = createFx(1);
    s.stage = 3; s.chain = 3 * 20 + 12; s.combat = 4820; s.lastKillT = w.t - 0.6;
    w.events.kills.push({ x: w.player.x + 30, y: w.player.y - 30, type: "puffer", elite: false, pts: 63 });
    fxEvents(fx, w); fxUpdate(fx, 0.15, w);
    const cv = document.createElement("canvas"), dpr = 2;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%";
    ui.appendChild(cv);
    draw(cv.getContext("2d"), w, computeView(cv.width, cv.height), null, fx);
  },
  // The boss strip (draw.js bossStrip): left, depth 3 with one layer read strong and one resisted; right, the boss up on its second layer.
  "boss-strip"() {
    const frame = (setup) => {
      const game = createGame("2026-10-05", createStorage(memory()), { rngSeed: 1 });
      game.dive(); game.release(game.day.draft[0]);
      for (let i = 0; i < 60; i++) game.step(1 / 20, autopilot(game.world));
      setup(game.world);
      const cv = document.createElement("canvas"); cv.width = 360 * 2; cv.height = 110 * 2;
      cv.style.cssText = "display:block;width:100%;image-rendering:pixelated;margin-bottom:8px";
      ui.appendChild(cv);
      draw(cv.getContext("2d"), game.world, computeView(720, 1280), null, createFx(1));
    };
    ui.style.cssText = "background:#000;padding-top:20px";
    frame((w) => { const L = ALL_BOSS_LAYERS[bossForDay(w.day.key)]; w.layerReads = { [L[0]]: "strong", [L[2]]: "resist" }; });
    frame((w) => {
      const L = ALL_BOSS_LAYERS[bossForDay(w.day.key)];
      w.layerReads = { [L[0]]: "strong", [L[1]]: "strong", [L[2]]: "resist" };
      w.enemies.push({ id: 999, type: "boss", x: w.player.x, y: w.player.y - 120, hp: 70, maxHp: 200, r: 30, boss: { strainId: bossForDay(w.day.key), phaseIndex: 1, mutation: null } });
    });
  },
  "doors"() {
    showDoors(ui, { depth: 3, doors: [{ kind: "vents", name: "VENTS", ...doorLines("vents", "common") }, { kind: "quiet", name: "QUIET", ...doorLines("quiet", "common") }] }, () => {});
  },
  "credits"() {
    const history = Array.from({ length: 9 }, (_, i) => ({ key: day(i + 1), cleared: i % 2 === 0, tierReached: 5 }));
    showHome(ui, homeModel({ todayKey: day(10), history, profile, now: new Date(Date.UTC(2026, 11, 10, 16)), title: "FIELD DIVER" }), { weapon: "pistol", todayKey: day(10), onSettings() {}, onCareer() {}, onDive() {}, onStats() {}, onNotebook() {} });
    showCredits(ui, { onClose() {} });
  },
  "settings-large-text"() {
    document.documentElement.classList.add("dl-large"); // what the Larger paper text box does
    const s = createStorage(memory());
    const r = death(5);
    showResult(ui, r, { subject: "4821", career: s.awardDive(r), reveal: false, streakDays: 5, onBack() {}, transmit: true });
    showSettings(ui, { ...SETTINGS, largeText: true, flashing: false }, { onClose() {}, onCredits() {} });
  },
  "shutter-midframe"() {
    const history = Array.from({ length: 9 }, (_, i) => ({ key: day(i + 1), cleared: i % 2 === 0, tierReached: 5 }));
    showHome(ui, homeModel({ todayKey: day(10), history, profile, now: new Date(Date.UTC(2026, 11, 10, 16)), title: "FIELD DIVER" }), { weapon: "pistol", todayKey: day(10), onSettings() {}, onCareer() {}, onDive() {}, onStats() {}, onNotebook() {} });
    const { el } = shutter(document.body); // held halfway up so the photo shows the blind and its hazard edge
    if (el) { el.remove = () => {}; el.style.animationPlayState = "paused"; el.style.animationDelay = `-${Math.round(SHUTTER_MS * 0.62)}ms`; }
  },
  "resume-count"() {
    arena();
    showCount(ui).set(2);
  },
  async sharecard() {
    ensureLabType(); // the card's fonts
    await Promise.all(['26px "Allerta Stencil"', "20px VT323"].map((f) => document.fonts?.load(f).catch(() => null)));
    const c = document.createElement("canvas");
    c.width = 1080; c.height = 1350;
    c.style.cssText = "position:fixed;left:0;top:60px;width:390px;height:487px";
    const ctx = c.getContext("2d");
    ctx.scale(2, 2);
    const img = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = "assets/ui/scenes/silhouette.png"; });
    drawShareCard(ctx, cardModel(clear(24), { subject: "4821", title: "FIELD DIVER" }), { silhouette: img });
    ui.appendChild(c);
  },
};

if (shot) {
  const f = document.createElement("iframe");
  f.src = `review.html?view=${encodeURIComponent(shot)}`;
  f.style.cssText = "position:fixed;left:0;top:0;width:390px;height:844px;border:0;transform:scale(2);transform-origin:0 0";
  document.body.style.overflow = "hidden";
  ui.appendChild(f);
} else if (!view) {
  const index = document.createElement("div");
  index.className = "rv-index";
  for (const v of VIEWS) {
    const card = document.createElement("div");
    card.className = "rv-card";
    card.innerHTML = `<h2></h2><p></p><div class="rv-frame"><iframe loading="lazy"></iframe></div><a>open at full size</a>`;
    card.querySelector("h2").textContent = v.title;
    card.querySelector("p").textContent = v.note;
    card.querySelector("iframe").src = card.querySelector("a").href = `review.html?view=${v.id}`;
    index.appendChild(card);
  }
  ui.appendChild(index);
} else {
  await loadAssets();
  try { await RENDER[view]?.(); } catch (e) { ui.textContent = `review view "${view}" failed: ${e?.message ?? e}`; console.error(e); }
  document.body.dataset.ready = "1";
}

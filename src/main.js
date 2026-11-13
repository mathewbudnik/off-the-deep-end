// Entry point: wires game, input, canvas loop and screens.
// ?sim exposes window.__game (and window.__start to run the loop) without auto-starting the loop;
// with ?sim, ?key=YYYY-MM-DD overrides the day and ?fresh uses in-memory storage (as a returning, onboarded subject; add &intake for the first run).
// ?dev (local only) opens the dev kit (dev.js) on in-memory storage, so the real attempt is never touched; ?key= also applies.
// ?practice=YYYY-MM-DD (a pre-launch key, practice.js) is an unranked practice dive on in-memory storage: no history, streak, discoveries or share.
import { boardDayKey } from "./clock.js";
import { diveNumber } from "./daily.js";
import { BOARD_URL } from "./board-config.js";
import { createBoardClient } from "./board.js";
import { askTicket, loadRunId, reloadOnce, saveRunId, trackRankedRun } from "./ranked.js";
import { createGame } from "./game.js";
import { SIM_VERSION } from "./sim-version.js";
import { encodeLog, recordGame } from "./runlog.js";
import { createStorage } from "./storage.js";
import { createHintQueue, fightHints, reelNote, REEL_NOTES } from "./ui/hints.js";
import { FINAL_TIER } from "./waves.js";
import { createInput } from "./input.js";
import { computeView, draw, drawStick, entranceCam, heartsRow } from "./render/draw.js";
import { NumberPool, showNumber } from "./render/numbers.js";
import { createPerf, perfFrame, perfStats } from "./render/perf.js";
import { REACTIONS } from "./reactions.js";
import { ensureStyle, h, applyUiArt } from "./ui/lab.js";
import { showDispensary } from "./ui/dispensary.js";
import { reelCard } from "./offers.js";
import { createDispenseAudio, createBuzz } from "./dispense-audio.js";
import { createDoseMemory } from "./dose-brain.js";
import { showResult } from "./ui/result.js";
import { careerModel, showCareer } from "./ui/career.js";
import { resultRankLine, showBoard } from "./ui/board.js";
import { showClaim } from "./ui/claim.js";
import { shareCard } from "./ui/sharecard.js";
import { homeModel, showHome } from "./ui/home.js";
import { streak } from "./journey.js";
import { wallSeconds, DEATH_STAMP_AT } from "./render/hero.js";
import { showStats, statsModel } from "./ui/stats.js";
import { archiveModel, showArchive } from "./ui/archive.js";
import { showIntake } from "./ui/intake.js";
import { TUTORIAL_KEY, noteFor, startTutorial, taughtHint, tutorialAfterStep, tutorialTick } from "./tutorial.js";
import { showTutorialNotes } from "./ui/tutorial-notes.js";
import { introReportModel, showIntroReport } from "./ui/intro-report.js";
import { anomalyFor, loadRarity, RARITY_VIEWS } from "./rarity.js";
import { isPracticeKey, practiceKey } from "./practice.js";
import { ensureLabType } from "./ui/lab-type.css.js";
import { showBriefing } from "./ui/briefing.js";
import { showFinalChoice } from "./ui/final.js";
import { buildModel, countLeft, createPause, pausable, pause, resume, tickPause } from "./pause.js";
import { pauseButton, showCount, showPause } from "./ui/pause.js";
import { flashOn, hapticsOn, loadSettings, musicGain, setSetting, sfxGain, shakeScale } from "./settings.js";
import { maintenancePanel, showSettings } from "./ui/settings.js";
import { showCredits } from "./ui/credits.js";
import { installPress, shutter, shuttered } from "./ui/fx.js";
import { createTally, damageRows, killerOf, tallyFrame } from "./postmortem.js";
import { bossForDay } from "./bosses.js";
import { PALETTE } from "./render/palette.js";
import { cutTo } from "./ui/cut.js";
import { FONT } from "./render/type.js";
import { applySuit, loadAssets, settleOrTimeout } from "./render/assets.js";
import { getSuit } from "./suits.js";
import { createFx, fxEvents, fxUpdate } from "./render/fx.js";
import { canvasRatio, createCamera, updateCamera, worldToScreen } from "./render/camera.js";
import { podPos } from "./pods.js";
import { boltWindow } from "./shots.js";
import { hash, mulberry } from "./rng.js";
import { freezeForFrame, shakeFor, critShakeFor, shakeOffset, podFeel, shotKickFor } from "./render/feel.js";
import { createMusic, musicTrack, duck, playHit, playKill, playCrit, playHurt, playBoom, playStamp, playDash, playRushCut, playLayerBreak, playPodWarn, playPodLand, playGrateThud, playGrateBurst, playShoot, playPropBreak, playWord, soundCues, playCue, playUi } from "./audio.js";

const params = new URLSearchParams(location.search);
const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const sim = local && params.has("sim"); // dev hooks (day override, __game) only on a local server
const dev = local && params.has("dev");
// Playtest build: the dev kit and a "Reset run" button are available everywhere (the published link too), except that the dev kit (god
// mode) never loads once the board is on (a client exists), so it cannot reach a ranked run. Set false for release.
const PLAYTEST = true;
const practice = isPracticeKey(params.get("practice")) ? params.get("practice") : null;
const tutorial = !practice && params.has("tutorial"); // the orientation tank (src/tutorial.js): its own key and storage, never the daily
const key = tutorial ? TUTORIAL_KEY : practice ?? (((sim || dev) && /^\d{4}-\d{2}-\d{2}$/.test(params.get("key") || "") && params.get("key")) || boardDayKey(new Date()));
let backend;
try { backend = dev || (sim && params.has("fresh")) ? undefined : window.localStorage; } catch { backend = undefined; }
const storage = createStorage(practice || tutorial ? undefined : backend);
const lab = practice || tutorial ? createStorage(backend) : storage; // the subject's profile; a practice dive never writes the journey
if (sim && params.has("fresh") && !params.has("intake")) lab.saveProfile({ ...lab.getProfile(), onboarded: true, coached: true }); // agent playtests start at the lab
let game = createGame(key, storage); // a board practice answer (diveAsked) swaps in a fresh game on in-memory storage
const liveGame = new Proxy({}, { get: (_, k) => game[k], set: (_, k, v) => { game[k] = v; return true; } }); // the dev kit follows that swap
// The daily board: only a real daily run on the player's own storage, and only once BOARD_URL is set (empty: no board calls at all).
const client = BOARD_URL && !sim && !dev && !practice && !tutorial ? createBoardClient({ base: BOARD_URL, fetch: (...a) => fetch(...a), store: backend }) : null;
const rec = sim || client ? recordGame(game, { simVersion: SIM_VERSION }) : null; // ?sim records the run; L downloads the log (tools/replay.mjs, tools/replay-proof.html)
let logs = 0;
if (sim) window.addEventListener("keydown", (e) => {
  if (e.key !== "l" && e.key !== "L") return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([encodeLog(rec.log())], { type: "application/octet-stream" }));
  a.download = `daily-lab-${key}-${++logs}.runlog`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000); // Safari starts the download after click() returns: revoking at once cancels it
});
// Every player-facing handoff fades to black, then navigates; the next page's loader starts black.
const goCut = (url) => cutTo(() => { location.href = url; }, { reduced: !!matchMedia?.("(prefers-reduced-motion: reduce)").matches });
const toTutorial = () => goCut(`${location.pathname}?${sim ? "sim&" : ""}tutorial`);
const needsTutorial = () => !practice && !tutorial && lab.getProfile().onboarded && !lab.getProfile().coached && game.state === "briefing";
if (needsTutorial()) toTutorial();
// Journey: a dive already on file (also from before history existed) is recorded; the day's rarity table loads in the background.
let award = null; // the dive's Clearance (storage.awardDive's answer), for the result screen's receipt
if (game.result && !practice && !tutorial) award = storage.awardDive(game.result); // records the dive, its discoveries and its Clearance (career.js), each once
else if (game.result) { storage.recordDive(game.result); storage.logDiscoveries(game.result); }
let rarity = null;
if (!practice && !tutorial) loadRarity(key).then((t) => {
  rarity = t;
  const a = game.result && !game.result.anomaly ? anomalyFor(game.result, t) : null; // a dive filed before its table loaded
  if (a) { game.result.anomaly = a; storage.saveResult(key, game.result); storage.recordDive(game.result); }
  if (RARITY_VIEWS.has(labView)) { shown = null; sync(); }
});
const hints = createHintQueue(document.getElementById("ui"), storage, () => !!game.world?.enemies.some((e) => e.busy)); // a toast waits out a boss attack
// Onboarding (flow design §3): the first dive's briefing is short, and the layer line on cards waits until the player has met a boss.
const firstDive = () => !storage.history().some((r) => r.key !== key);
const metBoss = () => storage.history().some((r) => r.cleared || r.tierReached >= FINAL_TIER) || (game.world?.tier ?? 0) >= FINAL_TIER;
// One reel line at a time, once each (the level squares, then the reroll); never on a card, never in the tutorial tank.
function reelOpts(offers, rerolls = 0) {
  const kind = tutorial ? null : reelNote({ offers, owned: game.owned, rerolls }, storage.hintSeen);
  if (kind) storage.markHint(kind);
  return { layers: metBoss(), note: kind && REEL_NOTES[kind], vNote: !tutorial }; // the intro pick has no Dr. V note
}
const music = createMusic("audio/theme.m4a");
// Settings (polish P2): local to the device, never part of a run.
let prefStore = null;
try { prefStore = window.localStorage; } catch { prefStore = null; }
const settings = loadSettings(prefStore);

function getDispensaryViews() {
  try { return Number(localStorage.getItem("dispensary.views") || 0); } catch { return 0; }
}
function incDispensaryViews() {
  try {
    const next = getDispensaryViews() + 1;
    localStorage.setItem("dispensary.views", String(next));
    return next;
  } catch { return 0; }
}

let dispensaryAudio = null, dispensaryCtx = null;
const doseMemory = createDoseMemory();
const doseBuzz = createBuzz(() => hapticsOn(settings, !!matchMedia?.("(prefers-reduced-motion: reduce)").matches));

function getDispensaryAudio() {
  if (musicGain(settings) === 0 && sfxGain(settings) === 0) return { audio: null, audioCtx: null };
  if (!dispensaryAudio) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        dispensaryCtx = new Ctx();
        try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}
        dispensaryAudio = createDispenseAudio(dispensaryCtx);
        dispensaryAudio.setMix({ music: musicGain(settings), sfx: sfxGain(settings) });
      }
    } catch {}
  }
  return { audio: dispensaryAudio, audioCtx: dispensaryCtx };
}

// Optional art: sprites appear as they load; UI frame/button/tile art is applied once all sheets are in.
// The lab (first screen) is built only after assets settle (max 1.5 s) so its card icons are the pixel art, not emoji.
// A second device picks the career up from the board account (server/src/career.js); the worn suit is redrawn if it changed.
client?.me?.()?.then((remote) => { // (a client without the career calls is left alone)
  const before = storage.getCareer().suit;
  if (!storage.adoptCareer(remote)) return;
  const c = storage.getCareer();
  if (c.suit !== before) applySuit(getSuit(c.suit)).then(() => { shown = null; sync(); });
  // What this device wears goes to the board as soon as the server has unlocked it there too.
  const title = c.title !== remote.title && remote.titles?.includes(c.title) ? c.title : undefined, suit = c.suit !== remote.suit && remote.suits?.includes(c.suit) ? c.suit : undefined;
  if (title !== undefined || suit !== undefined) client.wear({ title, suit });
});
let assetsReady = false;
// The worn suit (career): the diver's sheets are redrawn in its colours before the first screen.
settleOrTimeout(loadAssets().then(() => applySuit(getSuit(lab.getCareer().suit))).then(() => applyUiArt()), 1500).then(() => { assetsReady = true; sync(); });
// iOS Safari ignores touch-action for pinch and still rubber-bands the page: swallow both, except inside screens that scroll.
const SCROLLERS = ".dl-draft, .dl-scroll, .rp-sheet";
document.addEventListener?.("gesturestart", (e) => e.preventDefault(), { passive: false });
document.addEventListener?.("touchmove", (e) => { if (e.touches?.length > 1 || !e.target?.closest?.(SCROLLERS)) e.preventDefault(); }, { passive: false });
const cv = document.getElementById("cv");
const ui = document.getElementById("ui");
const ctx = cv.getContext("2d");
const readInput = createInput(cv);
let pool = new NumberPool(); // replaced per world with a day-seeded one (arc velocities are never Math.random)
cv.style.touchAction = "none";

const style = document.createElement("style");
style.textContent = `
.dl-banner{position:absolute;left:0;right:0;top:30%;text-align:center;font:400 clamp(42px,13vw,83px)/1 ${FONT};
  color:${PALETTE.crit};paint-order:stroke fill;-webkit-text-stroke:6px ${PALETTE.ink};text-shadow:3px 3px 0 ${PALETTE.ink};letter-spacing:.04em;pointer-events:none;animation:dl-banner 1.5s ease-out forwards}
@keyframes dl-banner{0%{transform:scale(.6);opacity:0}12%{transform:scale(1.15);opacity:1}25%{transform:scale(1)}80%{opacity:1}100%{opacity:0}}`;
document.head.appendChild(style);
ensureStyle();

// "Reduce effects" (settings.reduceFx): no damage numbers and a bare kill pop (fx.low). A slow machine (render/perf.js)
// switches it on for the session without saving.
let reduceFx = settings.reduceFx;
const perf = createPerf();
let meter = false; // the dev kit's frame meter
function applySettings() {
  music.setMix?.({ music: settings.music, sfx: settings.sfx, muted: settings.muted }); // (a test stand-in may have no mixer)
  dispensaryAudio?.setMix({ music: musicGain(settings), sfx: sfxGain(settings) });
  readInput.leftHanded = settings.leftHanded;
  document.documentElement?.classList?.toggle("dl-calm", reduceFx); // lab.js: stills every card finish and motion
  document.documentElement?.classList?.toggle("dl-large", settings.largeText); // paper text x1.15 (polish P10)
}
function changeSetting(k, v) {
  setSetting(prefStore, settings, k, v);
  if (k === "reduceFx") reduceFx = settings.reduceFx;
  applySettings();
}
let settingsSheet = null;
function openSettings() {
  if (settingsSheet) return;
  playUi("open");
  settingsSheet = showSettings(ui, settings, { onChange: changeSetting, onClose: () => { playUi("close"); settingsSheet?.destroy(); settingsSheet = null; }, onCredits: openCredits });
}
let creditsSheet = null;
function openCredits() { // over the settings sheet; BACK returns to it (polish P10)
  if (creditsSheet) return;
  playUi("page");
  creditsSheet = showCredits(ui, { onClose: () => { playUi("close"); creditsSheet?.destroy(); creditsSheet = null; } });
}
applySettings();

// ---- the UI kit's feel (polish P4): every lab button presses in with a click and a tick of vibration ----
const reducedMotion = () => !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
if (document.body?.addEventListener) installPress(document.body, { onPress: () => { playUi("press"); doseBuzz([6]); } });

// ---- pause (docs/2026-11-11-polish-audit.md P1): a paused fight takes no steps; resuming counts 3-2-1 first ----
let homeSuit = null; // the suit home last showed: a change plays the tank's SUIT ISSUED beat (polish P6)
let tally = createTally(); // polish P5: what the autopsy names as the killer and the damage table, reset with each new world

const pz = createPause();
let pauseSheet = null, pauseCount = null;
const pauseBtn = pauseButton(() => (pauseSheet ? closePause() : openPause()));
pauseBtn.style.display = "none";
(cv.parentElement || document.body).appendChild(pauseBtn);
function openPause() {
  if (!pausable(game.state) || pauseSheet) return;
  pause(pz);
  playUi("open");
  pauseCount?.destroy(); pauseCount = null;
  const leave = practice || boardPractice ? toLab : null; // the ranked daily has no leave: closing the app abandons it, as before
  pauseSheet = showPause(ui, { title: practice || boardPractice ? "Practice · unranked" : tutorial ? "Orientation" : `Dive ${String(diveNumber(key)).padStart(3, "0")} · lab depth ${game.world?.tier ?? 1}`,
    items: buildModel(game.owned), leaveLabel: leave ? "leave practice" : null,
    extras: [
      { label: () => (settings.muted ? "sound: off" : "sound: on"), onClick: () => changeSetting("muted", !settings.muted) },
      { label: () => "settings", onClick: openSettings },
    ] }, { onResume: closePause, onLeave: leave });
}
function closePause() {
  if (!pauseSheet) return;
  pauseSheet.destroy(); pauseSheet = null;
  settingsSheet?.destroy(); settingsSheet = null;
  creditsSheet?.destroy(); creditsSheet = null;
  playUi("close");
  resume(pz, performance.now() / 1000);
  pauseCount = showCount(ui);
}
// Paused frames still draw (the arena stays on screen), with no step and no effect time.
function pauseTick(nowMs) {
  const s = nowMs / 1000, run = tickPause(pz, s);
  pauseCount?.set(countLeft(pz, s));
  if (run && pauseCount) { pauseCount.destroy(); pauseCount = null; }
  return run;
}
function syncPause() { // the pause button only in a running fight; the sheet never outlives one
  const fighting = pausable(shown);
  settingsSheet?.destroy(); settingsSheet = null; // a sheet never outlives the screen it opened over
  pauseBtn.style.display = fighting ? "flex" : "none";
  if (!fighting) { pauseSheet?.destroy(); pauseSheet = null; pauseCount?.destroy(); pauseCount = null; pz.paused = false; pz.resumeAt = null; }
}
document.addEventListener?.("visibilitychange", () => { if (document.visibilityState === "hidden") openPause(); }); // a call or a locked phone
window.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" && e.key !== "p" && e.key !== "P") return;
  if (pauseSheet) closePause(); else openPause();
});

// Top safe-area inset in CSS px, read once through a hidden probe (0 where env() is unsupported or there is no DOM).
const topInset = (() => {
  try {
    const d = document.createElement("div");
    d.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px)";
    document.body.appendChild(d);
    const v = parseFloat(getComputedStyle(d).paddingTop) || 0;
    d.remove();
    return v;
  } catch { return 0; }
})();

let dpr = 1, view = computeView(1, 1);
function resize() {
  const rect = typeof cv.getBoundingClientRect === "function" ? cv.getBoundingClientRect() : null;
  const w = rect && rect.width > 0 ? rect.width : (window.innerWidth || 360);
  const h = rect && rect.height > 0 ? rect.height : (window.innerHeight || 640);
  dpr = canvasRatio(w, h, window.devicePixelRatio || 1); // capped: the art has no detail finer than this
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  view = computeView(cv.width, cv.height, topInset * dpr);
  if (game.world) frame(0);
}
window.addEventListener("resize", resize);

// ---- screens: shown whenever the game state (or the lab view in front of it) changes ----
// labView: "intake" | "howto" | "home" | "report" | "stats" | "archive" | "board" | null. A first launch opens the intake form before home. Home sits in front of the briefing before the dive and of the locked state after it.
let shown = null, screen = null, toReport = false;
let archiveTab = "reactions";
let labView = practice || tutorial ? null : !lab.getProfile().onboarded && game.state === "briefing" ? "intake" : game.state === "briefing" || game.state === "locked" ? "home" : null;
function sync() {
  const want = tutorial && (toReport || game.state === "result") ? "intro" : labView ?? game.state; // the intro dive ends in the lab's report, never the autopsy
  music.setState(want === "intro" ? "result" : game.state);
  music.setTrack(musicTrack(game.state, game.world));
  if (want === shown) return;
  if ((want === "home" || game.state === "briefing" || game.state === "lab") && !assetsReady) return;
  const loader = document.getElementById("dl-loader");
  if (loader) {
    loader.style.opacity = "0";
    setTimeout(() => loader.remove(), 300);
  }
  const prevShown = shown;
  shown = want;
  screen?.destroy();
  screen = null;
  readInput.enabled = shown === "fight" || shown === "endless";
  syncPause();
  if (!readInput.enabled) hints.clear(); // a fight hint never lingers into a menu or the result
  if (shown === "intake" || shown === "howto") {
    const p = lab.getProfile();
    screen = showIntake(ui, { date: intakeDate(), count: null, signature: shown === "howto" ? p.signature : null, readOnly: shown === "howto", reduced: reducedMotion() }, {
      onTick: () => playUi("tick"), // the living intake (polish P7)
      onDone: (strokes) => { lab.saveProfile({ ...lab.getProfile(), onboarded: true, signature: strokes }); if (needsTutorial()) toTutorial(); else { labView = "home"; sync(); } },
      onBack: () => { labView = "home"; sync(); },
    });
  } else if (shown === "home") {
    screen = showLabHome();
  } else if (shown === "stats") {
    const goHome = () => { labView = "home"; sync(); };
    screen = showStats(ui, statsModel(storage.history(), key, storage.getProfile().subject), { onLab: goHome, onShare: game.result ? transmit : null, onNotebook: () => { labView = "archive"; sync(); } });
  } else if (shown === "career") {
    const redraw = () => { shown = null; sync(); };
    screen = showCareer(ui, careerModel(storage.getCareer(), storage.history(), storage.getProfile().subject), {
      onTitle: (text) => { if (storage.setTitle(text)) { client?.wear?.({ title: text }); redraw(); } }, // the board wears it too, once the server has unlocked it
      onSuit: (id) => { if (storage.setSuit(id)) { client?.wear?.({ suit: id }); applySuit(getSuit(id)).then(redraw); } }, // the diver's sheets are redrawn before the file is
      onBack: () => { labView = "home"; sync(); },
      weapon: game.day?.weapon,
    });
  } else if (shown === "archive") {
    screen = showArchive(ui, archiveModel(storage.discoveries(), archiveTab, rarity), { onTab: (t) => { archiveTab = t; playUi("page"); shown = null; sync(); }, onBack: () => { labView = "home"; sync(); } });
  } else if (shown === "board") {
    screen = openBoard();
  } else if (shown === "report") {
    screen = showReport();
  } else if (shown === "briefing") {
    screen = showBriefing(ui, game.day, () => { game.dive(); sync(); }, { firstDive: firstDive(), // the dossier (polish P8): today's top three and the streak fill the space
      streakDays: practice || tutorial || boardPractice ? null : streak(storage.history(), key) + 1, boardTop: client?.board && !practice && !tutorial ? client.board(key, 3).catch(() => null) : null, onOpen: () => playUi("stamp"),
      onClaim: client && !client.account() && !boardPractice ? (done) => openClaim(done) : null }); // a guest names themself before the dive, so it ranks
  } else if (shown === "lab") {
    const { audio: dAudio, audioCtx: dCtx } = getDispensaryAudio();
    const views = getDispensaryViews();
    const rng = mulberry(hash(key + "|starter"));
    screen = showDispensary(ui, {
      offers: game.day.draft,
      kind: "starter",
      refills: game.rerolls, // one pool of rerolls per run: a flush here leaves fewer for the reels (game.js REROLLS)
      reroll: () => (game.reroll() ? game.day.draft : null),
      depth: 1,
      rng,
      memory: doseMemory,
      views,
      owned: game.owned ?? game.world?.owned ?? new Map(),
      layers: metBoss(),
      gun: game.world?.weapon ?? game.day.weapon,
      audio: dAudio,
      audioCtx: dCtx,
      buzz: doseBuzz,
      reducedMotion: matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    }, (id) => {
      incDispensaryViews();
      game.release(id);
      flashHero();
      sync();
      startLoop();
    });
  } else if (shown === "reel") {
    const { audio: dAudio, audioCtx: dCtx } = getDispensaryAudio();
    const views = getDispensaryViews();
    const rng = mulberry(hash(key + "|reel" + game.world.tier));
    screen = showDispensary(ui, {
      offers: game.reelOffers.map((id) => reelCard(game.day, game.world.tier, id)), // rarity is power: shown at the reel's rarity and level gain
      kind: "reel",
      depth: game.world.tier,
      rng,
      memory: doseMemory,
      views,
      owned: game.owned ?? game.world?.owned ?? new Map(),
      layers: metBoss(),
      gun: game.world?.weapon ?? game.day.weapon,
      refills: game.rerolls,
      reroll: () => (game.reroll() ? game.reelOffers.map((id) => reelCard(game.day, game.world.tier, id)) : null),
      audio: dAudio,
      audioCtx: dCtx,
      buzz: doseBuzz,
      reducedMotion: matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    }, (id) => {
      incDispensaryViews();
      game.takeReel(id);
      flashHero();
      playCue("pick");
      sync();
    });
  } else if (shown === "pick") {
    const { audio: dAudio, audioCtx: dCtx } = getDispensaryAudio();
    const views = getDispensaryViews();
    const rng = mulberry(hash(key + "|pod" + (game.world?.tier ?? 1) + "#" + (game.world?.picks?.length ?? 0)));
    screen = showDispensary(ui, {
      offers: game.world?.pendingPick?.offers ?? [],
      kind: "pod",
      depth: game.world?.tier ?? 1,
      rng,
      memory: doseMemory,
      views,
      owned: game.owned ?? game.world?.owned ?? new Map(),
      layers: metBoss(),
      gun: game.world?.weapon ?? game.day.weapon,
      audio: dAudio,
      audioCtx: dCtx,
      buzz: doseBuzz,
      reducedMotion: matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    }, (id) => {
      incDispensaryViews();
      game.takePick(id);
      flashHero();
      playCue("pick");
      sync();
    });
  } else if (shown === "reward") {
    const { audio: dAudio, audioCtx: dCtx } = getDispensaryAudio();
    const views = getDispensaryViews();
    const rng = mulberry(hash(key + "|reward" + (game.world?.tier ?? FINAL_TIER)));
    screen = showDispensary(ui, {
      offers: game.rewardOffers,
      kind: "reward",
      refills: game.rerolls,
      reroll: () => (game.reroll() ? game.rewardOffers : null),
      depth: game.world?.tier ?? FINAL_TIER,
      rng,
      memory: doseMemory,
      views,
      owned: game.owned ?? game.world?.owned ?? new Map(),
      layers: metBoss(),
      gun: game.world?.weapon ?? game.day.weapon,
      audio: dAudio,
      audioCtx: dCtx,
      buzz: doseBuzz,
      reducedMotion: matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    }, (id) => {
      incDispensaryViews();
      game.takeReward(id);
      flashHero();
      sync();
    });
  } else if (shown === "finalChoice") {
    screen = showFinalChoice(ui, (cont) => { game.chooseEndless(cont); sync(); }, { time: game.world.clearTime });
  } else if (shown === "intro") {
    notes?.destroy(); notes = null;
    const picks = game.world.pickLog.filter((e) => e.source === "pod" && e.pick).length;
    screen = showIntroReport(ui, introReportModel({ subject: lab.getProfile().subject, dive: diveNumber(boardDayKey(new Date())), reachedDeck: tut.reachedDeck, picks, skipped: toReport && game.state !== "result" }), { onDive: finishTutorial });
  } else if (shown === "result") {
    fileResult(game.result);
    screen = showReport();
  } else if (shown === "locked") {
    screen = showLocked();
  }
  if (shuttered(prevShown, want)) shutter(document.body, { reduced: reducedMotion(), onClunk: () => playUi("clunk") }); // the new screen is already built under it (polish P4)
}

// A finished run gets its Anomaly (when today's table loaded) and goes into the history and discoveries, once.
let filed = false;
function fileResult(result) {
  if (filed || !result) return;
  filed = true;
  if (practice || boardPractice) { result.practice = true; award = null; return; }
  const a = anomalyFor(result, rarity);
  if (a) { result.anomaly = a; storage.saveResult(key, result); }
  award = storage.awardDive(result); // history, discoveries and the dive's Clearance (career.js)
}

const transmit = () => shareCard(game.result, { subject: lab.getProfile().subject, table: rarity, title: lab.getCareer().title });
const toLab = () => goCut(location.pathname + (sim ? "?sim" : "")); // leaves practice for the real lab

const postmortem = () => ({ killer: killerOf(tally, bossForDay(key)), rows: damageRows(tally, game.result?.stats?.weapon) });

function showReport() {
  const p = lab.getProfile();
  if (practice || boardPractice) return showResult(ui, game.result, { subject: p.subject, signature: p.signature, transmit: false, onBack: toLab });
  return showResult(ui, game.result, { subject: p.subject, signature: p.signature, discoveries: storage.discoveries(), table: rarity, metBoss: metBoss(), share: transmit, onReset, onBack: () => { labView = "home"; sync(); },
    streakDays: streak(storage.history(), key), career: award, onBoard: client ? openBoardPage : null, postmortem: postmortem(), ...rankProps() });
}

let build = null;
fetch("__build").then((r) => (r.ok ? r.json() : null)).then((b) => { if (b?.hash) { build = b; if (shown === "home") { shown = null; sync(); } } }).catch(() => {});

function showLabHome() {
  const model = homeModel({ todayKey: key, history: storage.history(), profile: storage.getProfile(), result: game.result,
    anomaly: game.result?.anomaly ?? null, spent: game.state === "locked" || game.state === "result", now: new Date(), title: storage.getCareer().title });
  const printed = !storage.hintSeen("file:" + key);
  if (model.after && model.file) storage.markHint("file:" + key);
  const suit = storage.getCareer().suit, suitIssued = homeSuit != null && suit !== homeSuit, firstShow = homeSuit == null;
  homeSuit = suit;
  return showHome(ui, model, {
    reduced: reducedMotion(), firstShow, suitIssued, onGlass: () => { playUi("clunk"); doseBuzz([12]); }, // the living home (polish P6)
    weapon: game.day.weapon, printFile: printed,
    onDive: () => diveAsked(() => { labView = null; sync(); }),
    onOpenFile: () => { labView = "report"; sync(); },
    build, // the local server's last commit, when it says (a static host does not)
    onStats: () => { labView = "stats"; sync(); },
    onCareer: () => { labView = "career"; sync(); },
    onNotebook: () => { labView = "archive"; sync(); },
    onHowTo: toTutorial, // replays the orientation tank
    onPractice: () => goCut(`${location.pathname}?${sim ? "sim&" : ""}practice=${practiceKey(Math.random)}`),
    onSettings: openSettings,
    onTransmit: transmit, onBoard: client ? openBoardPage : undefined,
    boardTop: client && model.after ? client.board(key, 3).catch(() => null) : null, // the monitor's top three (polish P3)
    todayKey: key, onDayRollover: () => location.reload(),
  });
}

// DIVE with a claimed account asks for today's ticket (src/ranked.js; at most 3 s, then the run plays unranked). A ticket ranks the run;
// "practice" (today's ranked run is already spent on the board) plays today's seed unranked on in-memory storage, so the local attempt is untouched.
// A ticket already handed out today (stored, and the run never started: still briefing, say after a reload) is resumed, not asked again.
// A ticket that answers after the wait still ranks the run if it has barely begun (lateTicket); otherwise it is ignored.
let boardPractice = false, asking = false, rankedRunId = client?.account() ? loadRunId(backend, key) : null; // kept across a reload for the result's rank line
async function diveAsked(go) {
  if (!client?.account() || game.state !== "briefing") return go();
  if (asking) return;
  if (rankedRunId) { trackRankedRun({ game, rec, client, runId: rankedRunId }); return go(); }
  asking = true;
  const t = await askTicket(client, { day: key, onLate: lateTicket });
  asking = false;
  if ((t?.reload || (t?.runId && t.day !== key)) && reloadOnce(sessionStorageOrNull(), `${SIM_VERSION}|${key}`)) { location.reload(); return; } // a new sim or a new day: this page is stale
  if (t?.practice) { game = createGame(key, createStorage(), { firstMeet: game.day.firstMeet }); boardPractice = true; practiceTag(); }
  else if (t?.runId) { rankedRunId = t.runId; saveRunId(backend, key, t.runId); trackRankedRun({ game, rec, client, runId: t.runId }); }
  go();
}
// Attached while the run is still in the lab or on floor 1 within its first 10 s of world time; any other late answer is dropped.
const LATE_TICKET_SECONDS = 10;
function lateTicket(t) {
  const w = game.world;
  if (!t?.runId || t.day !== key || rankedRunId || boardPractice || game.state === "result") return;
  if (w ? !(w.tier === 1 && w.runTime < LATE_TICKET_SECONDS) : game.state !== "lab") return;
  rankedRunId = t.runId; saveRunId(backend, key, t.runId); trackRankedRun({ game, rec, client, runId: t.runId });
}
function sessionStorageOrNull() { try { return sessionStorage; } catch { return null; } } // blocked: reloadOnce is false, play unranked

// The result's rank line (a guest sees what the run would have placed, with a Claim a name button) and the board page.
function rankProps() {
  if (!client || !game.result) return {};
  return { rankLine: resultRankLine(client, game.result, rankedRunId), onClaim: client.account() ? null : (done) => openClaim(done) };
}
function openClaim(done) {
  showClaim(ui, (name) => client.claim(name), (claimed) => { if (claimed) done?.(); });
}
function openBoardPage() { labView = "board"; sync(); }
// TODAY is the day's board; ALL TIME is each player's best (docs/2026-11-10-board-views-design.md); MINE is this device's history.
function openBoard() {
  const rowsFor = (tab) => (tab === "today" ? client.board(key, 50) : client.allTime(50));
  const rowOf = (name, tab) => (tab === "today" ? client.player(name, key) : client.best(name));
  const view = showBoard(ui, { rows: null, history: lab.history(), onBack: () => { labView = "home"; sync(); }, onStats: () => { labView = "stats"; sync(); },
    onTab: (tab) => load(tab), onSearch: (q) => client.search(q), onPlayer: rowOf });
  const me = client.account()?.username;
  function load(tab) {
    rowsFor(tab).then(async (rows) => {
      const mine = me ? rows?.find((r) => r.username === me) ?? await rowOf(me, tab) : null;
      if (view.tab() === tab) view.set({ rows, mine, failed: !rows });
    }).catch(() => { if (view.tab() === tab) view.set({ rows: null, failed: true }); });
  }
  load("today");
  return view;
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function intakeDate() { const [y, m, d] = key.split("-"); return `${Number(d)} ${MONTH_NAMES[Number(m) - 1]} ${y}`; }

// Whitens the hero briefly after a pick (drawHero reads world.pickFlashAt, on the wall clock: world.t stands still under a tier card).
function flashHero() { if (game.world) game.world.pickFlashAt = wallSeconds(); }

// Playtest only: forget today's attempt and start fresh.
const onReset = PLAYTEST ? () => { storage.clearAttempt(key); location.reload(); } : undefined;

function showLocked() {
  if (game.result) return showResult(ui, game.result, { note: "Come back tomorrow", onReset, reveal: false, career: award }); // a file already read: shown whole
  const box = h("div", "dl");
  box.style.justifyContent = "center";
  box.append(h("div", "dl-title", "Come back tomorrow"), h("div", "dl-hint", "Today's run was abandoned."));
  if (onReset) { const b = h("button", "dl-btn", "Reset run"); b.addEventListener("click", onReset); box.appendChild(b); }
  ui.appendChild(box);
  return { destroy: () => box.remove() };
}

// The death beat's sound, once per death: the hit, the music ducked out, then the stamp's thud as TERMINATED lands
// (the flash, sink, darkening and stamp are drawn from world.deathT in render/).
let deathFx = null;
function deathBeat(w) {
  if (deathFx?.w !== w) { deathFx = { w, stamped: false }; playBoom(); playHurt(); duck(0.95, 2.5); }
  if (!deathFx.stamped && w.deathT >= DEATH_STAMP_AT && !w.intro) { deathFx.stamped = true; playStamp(); }
}

function showBanner(id) {
  const r = REACTIONS.find((x) => x.id === id);
  if (!r) return;
  const b = h("div", "dl-banner", r.name);
  ui.appendChild(b);
  setTimeout(() => b.remove(), 1600);
}

// ---- frame loop ----
let fx = null, cam = null, fxFor = null, shakeRng = null, freeze = { until: 0, lastAt: -1 }, shake = null, cueMemo = {};
let lastHurtT = -Infinity, lastCritShakeAt = -Infinity, lastShotN = 0;
let lastMusic = performance.now();
function musicTick(now) {
  const dt = Math.min(0.1, (now - lastMusic) / 1000);
  lastMusic = now;
  if (!looping) music.update(dt);
  requestAnimationFrame(musicTick);
}
requestAnimationFrame(musicTick);

function frame(dt) {
  music.update(dt);
  const w = game.world;
  if (!w) return;
  music.setTrack(musicTrack(game.state, w)); // a boss arriving or reaching its last layer changes the track mid-fight
  if (shown === "intro") return;
  if (fxFor !== w) {
    freeze = { until: 0, lastAt: -1 };
    shake = null; lastHurtT = w.lastHurtT; lastCritShakeAt = -Infinity; lastShotN = w.shotN;
    pool = new NumberPool(mulberry(hash(w.day.seedKey + "|numbers")));
    fx = createFx(hash(w.day.seedKey + "|fx")); cam = createCamera(w); shakeRng = mulberry(hash(w.day.seedKey + "|shake")); fxFor = w;
    cueMemo = {};
    tally = createTally();
  }
  const now = performance.now() / 1000;
  if (tut && dt > 0) { // the script runs before the step, in every state (it watches the pick screen too)
    const was = tut.beat;
    tut = tutorialTick(tut, game, dt);
    if (tut.beat !== was) { // the script moved on: the descent overlay follows its beat, and the pod hint is taught for good
      if (tut.beat === "descent") notes.descent(true); else if (was === "descent") notes.descent(false);
      const taught = taughtHint(tut.beat); if (taught) lab.markHint(taught);
    }
  }
  if (dt > 0 && (sim || now >= freeze.until) && (game.state === "fight" || game.state === "endless")) game.step(dt, readInput());
  else if (dt > 0 && game.state === "dying") game.step(dt, null);
  if (tut && dt > 0) tutorialAfterStep(tut, game); // the suit visibly holds its floor
  if (game.state === "dying") deathBeat(w);
  tallyFrame(tally, w); // the autopsy's killer and damage table (polish P5), read before anything drains
  freeze = freezeForFrame(freeze, w.events.kills, w.events.damage, w.enemies, now, w.events.layerBreak, w.events.hurt); // read before FX and number drains
  lastHurtT = w.lastHurtT; // Player damage never shakes the screen; token stays consumed.
  const sk = shakeFor(w.events.kills, w.events.layerBreak);
  if (sk) shake = { ...sk, at: now };
  else {
    const cs = critShakeFor(w.events.damage, now, lastCritShakeAt);
    if (cs) { // a crit never replaces a larger shake that is still running
      lastCritShakeAt = now;
      const left = shake ? shake.amp * Math.max(0, 1 - (now - shake.at) / shake.dur) : 0;
      if (cs.amp > left) shake = { ...cs, at: now };
    }
  }
  if (w.shotN > lastShotN) {
    const b = w.shotSpec?.burst, gap = b ? 1 / (w.stats.fireRate * b.rate) : 0; // the burst pistol's round count, and its reload after the last round
    playShoot(w.shotSpec?.weaponId || "dart", boltWindow(w.shotSpec, 1 / (w.stats.fireRate * (w.shotSpec?.rateMult ?? 1))),
      b ? { n: w.burstN, reload: w.burstN >= b.n ? gap * (1 + b.reload) : 0 } : null);
    const kick = shotKickFor(w.shotSpec), left = shake ? shake.amp * Math.max(0, 1 - (now - shake.at) / shake.dur) : 0;
    if (kick && kick.amp > left) shake = { ...kick, at: now }; // the sniper's recoil kick, never over a bigger shake
    lastShotN = w.shotN;
  }
  if (w.events.layerBreak.length) playLayerBreak();
  if (w.events.pod.length) { // a pod's warning groan, breach boom and freeze, landing thump (read before fxEvents drains them)
    const pf = podFeel(w.events.pod);
    if (pf.freeze) freeze = { ...freeze, until: Math.max(freeze.until, now + pf.freeze) };
    const left = shake ? shake.amp * Math.max(0, 1 - (now - shake.at) / shake.dur) : 0;
    if (pf.shake && pf.shake.amp > left) shake = { ...pf.shake, at: now };
    for (const e of w.events.pod) (e.kind === "warn" ? playPodWarn : e.kind === "breach" ? playBoom : playPodLand)();
  }
  if (w.events.grate?.length) { // a spawn grate's thud as it strains, then the cover tearing off and a small shake (C-04)
    const gf = podFeel(w.events.grate), left = shake ? shake.amp * Math.max(0, 1 - (now - shake.at) / shake.dur) : 0;
    if (gf.shake && gf.shake.amp > left) shake = { ...gf.shake, at: now };
    for (const e of w.events.grate) (e.kind === "alert" ? playGrateThud : playGrateBurst)();
  }
  for (const c of soundCues(cueMemo, w, now)) playCue(c); // tier-clear sting, boss wind-up, level-up, last-heart heartbeat
  if (w.events.dash?.length) playDash();
  const cuts = (w.events.mythic ?? []).filter((m) => m.sheet === "fx/rush_cut"); // Bloodrush: one cut sound a frame, a step higher per link
  if (cuts.length) playRushCut(Math.max(...cuts.map((m) => m.link ?? 0)));
  if (w.events.blasts?.some((b) => b.kind !== "arc")) playBoom(); // area hits boom (and duck the music) before the blips
  if (w.events.props?.length) for (const p of w.events.props) playPropBreak(p.type);
  if (w.events.words?.length) for (const wd of w.events.words) playWord(wd.tone);
  if (w.events.hurt.length) playHurt(); // first, so the shared blip throttle never silences it; read (like the freeze above) before fxEvents drains the hurt events
  if (w.events.damage.some((ev) => ev.crit)) playCrit(); // one combat sound per frame: crit over kill over hit
  else if (w.events.kills.length) playKill();
  else if (w.events.damage.some((ev) => ev.amount > 0 && !ev.tick)) playHit();
  if (!tutorial) for (const k of fightHints(w)) hints.push(k); // read before fxEvents drains the status events and before layerBreak is cleared
  hints.poke(); // a toast held by a boss attack shows once it ends
  fx.noFlash = !flashOn(settings); // no full-screen white flashes, no white kill pops (polish P10); before the events become FX
  fxEvents(fx, w);
  w.events.heal.length = 0;
  for (const ev of w.events.damage) if (settings.numbers && showNumber(ev, reduceFx)) pool.spawn(ev);
  w.events.damage.length = 0;
  w.events.layerBreak.length = 0;
  if (!tutorial) for (const k of w.events.hint) hints.push(k); // the tank has its own notes
  w.events.hint.length = 0;
  pool.update(dt);
  fx.low = reduceFx;
  fxUpdate(fx, ["clear", "kill", "break"].includes(w.cue?.kind) ? dt * 0.35 : dt, w); // the floor-clear breather, the boss-kill beat and a layer break slow time
  if (w.events.firstReaction) { showBanner(w.events.firstReaction); w.events.firstReaction = null; }
  if (w.events.challenge) { w.hud = { since: w.t, kind: w.events.challenge.status }; w.events.challenge = null; }
  const raw = shake && shakeOffset(shake, now, shakeRng), k = shakeScale(settings);
  const off = raw && k > 0 ? { x: raw.x * k, y: raw.y * k } : null; // the shake setting scales every shake; the rng is drawn either way
  if (shake && !raw) shake = null;
  updateCamera(cam, w, dt, view);
  draw(ctx, w, view, pool, fx, off, entranceCam(cam, w, view)); // the boss's entrance pans to it and back
  if (tut) placeNote(w);
  if (dpr) drawStick(ctx, readInput.stick, readInput.stickRadius, dpr);
  if (meter) drawMeter();
  sync();
}

// Frame meter (dev kit): fps and the slowest 5% of recent frames, top left in CSS pixels.
function drawMeter() {
  const s = perfStats(perf);
  ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = PALETTE.term.panel; ctx.fillRect(8, 40, 150, 34);
  ctx.fillStyle = s.fps < 45 ? PALETTE.danger : PALETTE.hero.hi; ctx.font = `14px ${FONT}`; ctx.textBaseline = "top";
  ctx.fillText(`${s.fps.toFixed(0)} fps  slow ${s.p95.toFixed(0)} ms`, 14, 44);
  ctx.fillText(`${cv.width}x${cv.height}${reduceFx ? "  FX-" : ""}${perf.slow ? " auto" : ""}`, 14, 58);
  ctx.restore();
}

let looping = false, last = 0;
function startLoop() {
  if (looping) return;
  looping = true;
  last = performance.now();
  const tick = (now) => {
    if (perfFrame(perf, now - last) && !reduceFx) { reduceFx = true; applySettings(); } // a struggling machine sheds effects (this session only)
    frame(pauseTick(now) ? Math.min(0.05, (now - last) / 1000) : 0);
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function practiceTag() { // also on a board "practice" answer (diveAsked)
  ensureLabType();
  const tag = document.createElement("div");
  tag.textContent = "PRACTICE · UNRANKED";
  tag.style.cssText = "position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:998;pointer-events:none;padding:2px 8px;border:2px solid #F4E04D;color:#F4E04D;font:13px 'Allerta Stencil',monospace;letter-spacing:.08em;background:#07060FB3";
  document.body.appendChild(tag);
}
if (practice) practiceTag();
// ---- the orientation tank ----
let tut = null, notes = null;
function finishTutorial() { lab.saveProfile({ ...lab.getProfile(), coached: true }); goCut(`${location.pathname}${sim ? "?sim" : ""}`); }
// The HUD hearts in CSS px, through the HUD's own scale and offset (it is centred and scaled on wide or tall screens).
function heartsAt(w) {
  const r = heartsRow(w), h = view.hud;
  return { x: (h.ox + r.x * h.scale) / dpr, y: (h.oy + r.y * h.scale) / dpr, w: (r.w * h.scale) / dpr + 18 };
}
// The current note's anchor in CSS px: the diver, the enemy or pod it names, the hearts in the HUD, or null for a screen note.
function placeNote(w) {
  const n = noteFor(tut), a = n.anchor, at = (x, y) => { const q = worldToScreen(view, cam, x, y); return { x: q.x / dpr, y: q.y / dpr }; };
  const fight = game.state === "fight";
  const e = a.kind === "enemy" && w.enemies.find((q) => q.id === a.id);
  const pos = !fight ? null : a.kind === "player" ? at(w.player.x, w.player.y) : e ? at(e.x, e.y)
    : a.kind === "pod" && w.pod ? at(podPos(w.pod).x, podPos(w.pod).y) : a.kind === "hearts" ? heartsAt(w) : null;
  notes.update(n, pos);
}
if (tutorial) {
  ensureLabType();
  tut = startTutorial(game);
  notes = showTutorialNotes(document.body, { onSkip: () => { toReport = true; sync(); } }); // skip: the same report, now
  startLoop();
}
resize();
sync();
if (dev || (PLAYTEST && !client)) import("./dev.js").then((m) => m.showDevKit(document.body, { game: liveGame, sync, startLoop, onReset, toggleMeter: () => { meter = !meter; return meter; } }));
if (sim) { window.__game = game; window.__start = startLoop; window.__frame = frame; window.__challenges = import("./challenges.js"); import("./harness.js").then((m) => { window.__simulateRun = m.simulateRun; }); }
else if (game.world) startLoop();

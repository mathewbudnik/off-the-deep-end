// Entry point: wires game, input, canvas loop and screens.
// ?sim exposes window.__game (and window.__start to run the loop) without auto-starting the loop;
// with ?sim, ?key=YYYY-MM-DD overrides the day and ?fresh uses in-memory storage (as a returning, onboarded subject; add &intake for the first run).
// ?dev (local only) opens the dev kit (dev.js) on in-memory storage, so the real attempt is never touched; ?key= also applies.
// ?practice=YYYY-MM-DD (a pre-launch key, practice.js) is an unranked practice dive on in-memory storage: no history, streak, discoveries or share.
import { boardDayKey } from "./clock.js";
import { noteError, readErrors } from "./crashlog.js";
import { diveNumber } from "./daily.js";
import { BOARD_URL } from "./board-config.js";
import { createBoardClient } from "./board.js";
import { askTicket, loadRunId, reloadOnce, saveRunId, trackRankedRun } from "./ranked.js";
import { createGame } from "./game.js";
import { SIM_VERSION } from "./sim-version.js";
import { RELEASE } from "./release.js";
import { encodeLog, recordGame } from "./runlog.js";
import { createStorage } from "./storage.js";
import { createHintQueue, fightHints, reelNote, REEL_NOTES } from "./ui/hints.js";
import { createCallouts, screenBeat, screenCut } from "./ui/callouts.js";
import { FINAL_TIER } from "./waves.js";
import { createInput } from "./input.js";
import { computeView, draw, drawStick, entranceCam, heartsRow, setVariantShown } from "./render/draw.js";
import { PAUSE_HIT } from "./render/hud-panels.js";
import { NumberPool, showNumber } from "./render/numbers.js";
import { chainFeel } from "./render/chain.js";
import { createPerf, perfFrame, perfStats } from "./render/perf.js";
import { REACTIONS } from "./reactions.js";
import { disclosure } from "./disclosure.js";
import { createCounter, linkSource } from "./counts.js";
import { ensureStyle, h, applyUiArt } from "./ui/lab.js";
import { showDispensary } from "./ui/dispensary.js";
import { createVisit } from "./ui/rolls.js";
import { PATCH_NOTES, notesToShow, seenOnBoot } from "./patch-notes.js";
import { showWhatsNew } from "./ui/whats-new.js";
import { watchBuild } from "./update-check.js";
import { statsWith } from "./world.js";
import { statChanges } from "./ui/readable.js";
import { RULES, ruleForDay } from "./rules.js";
import { reelCard } from "./offers.js";
import { createDispenseAudio, createBuzz } from "./dispense-audio.js";
import { createDoseMemory } from "./dose-brain.js";
import { showResult, shareOut, withLink } from "./ui/result.js";
import { cleanCode, inviteText } from "./ui/lab-board.js";
import { careerModel, showCareer } from "./ui/career.js";
import { resultRankLine, showBoard } from "./ui/board.js";
import { showClaim, givenNames } from "./ui/claim.js";
import { shareCard } from "./ui/sharecard.js";
import { homeModel, showHome } from "./ui/home.js";
import { streak } from "./journey.js";
import { wallSeconds, DEATH_STAMP_AT } from "./render/hero.js";
import { showStats, statsModel } from "./ui/stats.js";
import { archiveModel, showArchive } from "./ui/archive.js";
import { showIntake } from "./ui/intake.js";
import { TUTORIAL_KEY, afterTank, needsOrientation, noteFor, startTutorial, taughtHint, tutorialAfterStep, tutorialTick } from "./tutorial.js";
import { showTutorialNotes } from "./ui/tutorial-notes.js";
import { introReportModel, showIntroReport } from "./ui/intro-report.js";
import { anomalyFor, loadRarity, RARITY_VIEWS } from "./rarity.js";
import { isPracticeKey, practiceKey } from "./practice.js";
import { ensureLabType } from "./ui/lab-type.css.js";
import { showBriefing } from "./ui/briefing.js";
import { showFinalChoice } from "./ui/final.js";
import { showDoors, doorsModel } from "./ui/doors.js";
import { canBleed, canPatch } from "./locker.js";
import { DOSE_COSTS, DOSE_LEVEL } from "./doses.js";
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
import { readRunFile, showRunFile } from "./ui/runfile.js";
import { createReplayer, loadReplay, pack, unpack, watchable, LAST_LOG_KEY, PENDING_WATCH_KEY } from "./replay.js";
import { endModel, pickCard, showPickCard, showWatchBar, showWatchEnd, showWatchNote } from "./ui/watch.js";
import { bestMoment, clipLines, momentLabel } from "./clip.js";
import { clipMime, showClipBadge, showClipReady, startClipRecorder } from "./ui/clip.js";
import { freezeForFrame, shakeFor, critShakeFor, shakeOffset, podFeel, shotKickFor } from "./render/feel.js";
import { createMusic, musicTrack, duck, playHit, playKill, playCrit, playHurt, playBoom, playStamp, playDash, playRushCut, playLayerBreak, playChainUp, playChainBreak, playPodWarn, playPodLand, playGrateThud, playGrateBurst, playShoot, playPropBreak, playWord, soundCues, playCue, playUi, muffleTarget, setMuffle, setAmbience, playSpawns, sharedAudio } from "./audio.js";
import { ambienceState, spawnVoices, attackVoices } from "./sound/ambience.js";

const params = new URLSearchParams(location.search);
let errStore = null;
try { errStore = window.localStorage; } catch { errStore = null; }
function reportError(e, where) { console.error(where, e); noteError(errStore, e, where); }
globalThis.addEventListener?.("error", (e) => noteError(errStore, e.error ?? e.message, "window"));
globalThis.addEventListener?.("unhandledrejection", (e) => noteError(errStore, e.reason, "promise"));
if (params.has("errors")) { // ?errors: read this device's kept errors (playtest debugging)
  const box = document.createElement("pre");
  box.style.cssText = "position:fixed;inset:8px;z-index:9999;overflow:auto;margin:0;padding:10px;background:#07060Fee;color:#F4F1E8;font:11px/1.4 monospace;white-space:pre-wrap";
  const list = readErrors(errStore);
  box.textContent = list.length ? list.map((x) => `${x.where} x${x.n}  ${new Date(x.last).toISOString()}\n${x.msg}\n${x.stack}`).join("\n\n") : "No errors kept on this device.";
  box.onclick = () => box.remove();
  if (document.body) document.body.append(box); else globalThis.addEventListener?.("DOMContentLoaded", () => document.body.append(box));
}
const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const sim = local && params.has("sim"); // dev hooks (day override, __game) only on a local server
const dev = local && params.has("dev");
// Playtest build: the dev kit and a "Reset run" button are available everywhere (the published link too), except that the dev kit (god
// mode) never loads once the board is on (a client exists), so it cannot reach a ranked run. Off in the public build (release.js).
const PLAYTEST = !RELEASE;
// ?retry (viral loop V2): today's seed again, unranked, on in-memory storage, only once today's attempt is filed (so it never shows the day early).
const retryToday = (() => { if (!params.has("retry")) return null; const d = boardDayKey(new Date()); try { return createStorage(window.localStorage).getAttempt(d)?.result ? d : null; } catch { return null; } })();
const practice = isPracticeKey(params.get("practice")) ? params.get("practice") : retryToday;
let backend;
try { backend = dev || (sim && params.has("fresh")) ? undefined : window.localStorage; } catch { backend = undefined; }
// A first visit opens in the orientation tank (daily cut, day 1): no flags on the profile and no dive on record. A watch link plays its
// replay first; agent playtests (?sim&fresh) start at the lab unless they ask for the first run with &intake.
const firstVisit = !practice && !dev && !params.has("watch") && (sim && params.has("fresh") ? params.has("intake") : !!backend && needsOrientation(createStorage(backend), boardDayKey(new Date())));
const tutorial = !practice && (params.has("tutorial") || firstVisit); // the orientation tank (src/tutorial.js): its own key and storage, never the daily
// ?watch=<runId> plays a shared run back, ?watch=mine this device's last dive (viral loop V3); the daily itself is never touched.
const watch = !practice && !tutorial ? params.get("watch") || null : null;
const key = tutorial ? TUTORIAL_KEY : practice ?? (((sim || dev) && /^\d{4}-\d{2}-\d{2}$/.test(params.get("key") || "") && params.get("key")) || boardDayKey(new Date()));
const storage = createStorage(practice || tutorial ? undefined : backend);
const lab = practice || tutorial ? createStorage(backend) : storage; // the subject's profile; a practice dive never writes the journey
if (sim && params.has("fresh") && !params.has("intake")) lab.saveProfile({ ...lab.getProfile(), onboarded: true, coached: true }); // agent playtests start at the lab
let game = createGame(key, storage); // a board practice answer (diveAsked) swaps in a fresh game on in-memory storage
const liveGame = new Proxy({}, { get: (_, k) => game[k], set: (_, k, v) => { game[k] = v; return true; } }); // the dev kit follows that swap
// The daily board: only a real daily run on the player's own storage, and only once BOARD_URL is set (empty: no board calls at all).
const client = BOARD_URL && !sim && !dev && !practice && !tutorial && !watch ? createBoardClient({ base: BOARD_URL, fetch: (...a) => fetch(...a), store: backend }) : null;
// Counting the loop (viral loop V9, src/counts.js): day counts of shares, link opens, first dives from a link, dives and next-day returns.
// Counts only, once per device a day; a watched replay counts its link and its clip, a practice or the tank counts nothing.
const sendCount = (kind, src) => fetch(BOARD_URL + "/counts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, src }), keepalive: true }).catch(() => {});
const counter = BOARD_URL && !sim && !dev && !practice && !tutorial ? createCounter({ send: sendCount, store: backend, today: boardDayKey(new Date()) }) : null;
// The tank counts only its own end (orient done | skip), on a counter of its own, finishTutorial.
const tankCounter = BOARD_URL && !sim && !dev && tutorial ? createCounter({ send: sendCount, store: backend, today: boardDayKey(new Date()) }) : null;
if (linkSource(params)) counter?.arrived(linkSource(params));
// ?sim records the run; L downloads the log (tools/replay.mjs, tools/replay-proof.html). Every daily is recorded, so it can be watched (V3).
const rec = !watch && (sim || client || (!practice && !tutorial)) ? recordGame(game, { simVersion: SIM_VERSION }) : null;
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
// The front door (docs/2026-11-25-daily-cut.md step 5; viral loop V1): until today's dive is spent, every visit opens on today's briefing,
// one tap from the first pick. Home is behind its LAB tag, and home's DIVE dives at once. No intake form: the name is asked on the result.
// The orientation tank is only ever opened from home's "how to".
const onboarded = () => practice || tutorial || watch || lab.getProfile().onboarded;
// A shared link (?r=<runId>, viral loop V2/V3): the run waits for the reader's own dive today; if that is already filed, it plays now.
const sharedRun = !watch && !practice && !tutorial ? params.get("r") : null;
// Friend labs (V5): the invite's code waits here until there is an account to join it with (joinPendingLab, by giveName).
const PENDING_LAB_KEY = "dailylab:lab-pending", LAB_AT_KEY = "dailylab:lab-at";
const local1 = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { return null; } return null; };
const labLink = !watch && !practice && !tutorial ? cleanCode(params.get("lab")) : "";
if (/^[A-HJ-NP-Z2-9]{6}$/.test(labLink)) { // a lab invite: kept, the link cleaned, and joined now or after the first dive's name (joinPendingLab)
  local1(PENDING_LAB_KEY, labLink);
  if (!sharedRun) try { history.replaceState(null, "", location.pathname + (sim ? "?sim" : "")); } catch { /* a test stand-in */ }
  joinPendingLab(); // an account already: joined now
}
if (sharedRun) {
  try { localStorage.setItem(PENDING_WATCH_KEY, sharedRun); } catch { /* private mode: the link still opens the dive */ }
  try { history.replaceState(null, "", location.pathname + (sim ? "?sim" : "")); } catch { /* a test stand-in */ }
  if (game.result) goCut(`${location.pathname}?${sim ? "sim&" : ""}watch=${encodeURIComponent(sharedRun)}`);
}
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
// One callout at a time in the fight (viral loop V8): banners and toasts share this channel, and wait out the canvas's beats (a cue card,
// the boss warning, a boss attack, a layer break, the kill, the death).
const callouts = createCallouts(document.getElementById("ui"), { hold: () => screenBeat(game.world), cut: () => screenCut(game.world) });
const hints = createHintQueue(document.getElementById("ui"), storage, undefined, callouts);
// Onboarding (flow design §3): the first dive's briefing is short, and the layer line on cards waits until the player has met a boss.
const firstDive = () => !storage.history().some((r) => r.key !== key);
// What the screen shows (viral loop V7): labels wait until the player has met what they explain. metBoss: elements against layers.
const reveal = () => disclosure(lab.history(), { deepNow: (game.world?.tier ?? 0) >= FINAL_TIER });
const metBoss = () => reveal().layers;
setVariantShown(reveal().variant); // the boss card's variant name; set again at every DIVE (history only changes between dives)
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
      const Ctx = window.AudioContext || window.webkitAudioContext, shared = sharedAudio();
      if (shared) { // the machine sounds through the same helmet as the fight: its impacts in the water, DOSE in the suit
        dispensaryCtx = shared.ctx;
        dispensaryAudio = createDispenseAudio(dispensaryCtx, shared.buses);
        dispensaryAudio.setMix({ music: musicGain(settings), sfx: sfxGain(settings) });
      } else if (Ctx) {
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
const SCROLLERS = ".dl-draft, .dl-scroll, .dl-scroll-x, .rp-sheet"; // every screen that scrolls opts in here (index.html touch-action)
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
  settingsSheet = showSettings(ui, settings, { onChange: changeSetting, onClose: () => { playUi("close"); settingsSheet?.destroy(); settingsSheet = null; }, onCredits: openCredits, onWhatsNew: () => openWhatsNew(PATCH_NOTES.slice(0, 3)),
    account: client?.restore ? { username: client.account()?.username ?? null, code: client.recoveryCode, restore: client.restore, onRestored: () => setTimeout(() => location.reload(), 900) } : undefined });
}
// What's new (src/patch-notes.js): home's tag opens it (Mathew 2026-11-20: a button, never a pop-up); NEW marks an unread update.
const NOTES_KEY = "dl.notesSeen";
let whatsNewSheet = null;
function openWhatsNew(notes) {
  if (whatsNewSheet || !notes.length) return;
  playUi("page");
  try { prefStore?.setItem(NOTES_KEY, String(PATCH_NOTES[0].id)); } catch { /* blocked storage: the tag stays NEW, which is harmless */ }
  whatsNewSheet = showWhatsNew(ui, notes, { onClose: () => { playUi("close"); whatsNewSheet?.destroy(); whatsNewSheet = null; if (labView === "home") { shown = null; sync(); } } });
}
function unreadNotes() {
  let seen = null;
  try { const v = prefStore?.getItem(NOTES_KEY); seen = v == null ? null : Number(v); } catch { seen = null; }
  return notesToShow(PATCH_NOTES, seen);
}
const openNotesFromHome = () => { const fresh = unreadNotes(); openWhatsNew(fresh.length ? fresh : PATCH_NOTES.slice(0, 3)); };
// A first visit opens on the briefing, not home, so mark the notes seen at boot: the intake then home must not greet a new player with every update.
if (!practice && !tutorial && !watch) try {
  const stored = prefStore?.getItem(NOTES_KEY), first = seenOnBoot(PATCH_NOTES, stored == null ? null : Number(stored), { newPlayer: !onboarded() && storage.history().length === 0 });
  if (first != null) prefStore?.setItem(NOTES_KEY, String(first));
} catch { /* blocked storage: harmless */ }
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
  if (watch || !pausable(shown) || pauseSheet) return; // a watched run is a recording: the bar has its own controls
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
  whatsNewSheet?.destroy(); whatsNewSheet = null;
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
  placePauseBtn();
  if (game.world) frame(0);
}
// The pause button covers the key the HUD draws and the panel corner around it (hud-panels.js PAUSE_HIT), in CSS pixels inside the canvas's parent.
function placePauseBtn() {
  const { scale: hs, ox, oy } = view.hud, k = PAUSE_HIT;
  Object.assign(pauseBtn.style, { top: `${cv.offsetTop + (oy + k.y * hs) / dpr}px`, left: `${cv.offsetLeft + (ox + k.x * hs) / dpr}px`, right: "auto",
    width: `${k.w * hs / dpr}px`, height: `${k.h * hs / dpr}px` });
}
window.addEventListener("resize", resize);

// ---- screens: shown whenever the game state (or the lab view in front of it) changes ----
// labView: "howto" | "home" | "report" | "stats" | "archive" | "board" | null. Before today's dive the page opens on the briefing (null); after it, on home.
let shown = null, screen = null, toReport = false;
// Readable numbers (ui/readable.js): the dispenser reads its cards against the diver's live stats.
const diverOpts = () => {
  const w = game.world;
  if (!w?.stats) return {};
  return { diver: { stats: w.stats, delta: (id, to) => { const { before, after } = statsWith(w, id, to, { active: true }); return statChanges(before, after); } } };
};
const visit = createVisit(); // a floor end's pods and reel open as rolls of one dispenser visit (ui/rolls.js)
let archiveTab = "reactions";
let labView = practice || tutorial || watch ? null : game.state === "locked" ? "home" : null;
const goHome = () => { labView = "home"; sync(); };
// A new deploy while this tab is open (src/update-check.js): reload on the home screen with no sheet open, never mid-dive.
const updates = sim || practice || tutorial || watch ? null
  : watchBuild({ fetchBuild: () => fetch("__build", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)), onNew: () => reloadIfStale() });
function reloadIfStale() {
  const hash = updates?.stale();
  if (!hash || shown !== "home" || settingsSheet || creditsSheet || whatsNewSheet) return false;
  if (!reloadOnce(sessionStorageOrNull(), `build|${hash}`)) return false; // already reloaded for this build: the host is still serving the old one
  location.reload();
  return true;
}
// The open reel's cards; the contaminated one (doses.js) arrives at level 3 and shows its cost.
const reelCards = () => game.reelOffers.map((id) => {
  const c = reelCard(game.day, game.world.tier, id), d = game.reelDose;
  return d?.id === id ? { ...c, gain: DOSE_LEVEL - (game.owned.get(id) || 0), dose: DOSE_COSTS[d.cost] } : c;
});
function sync() {
  const want = tutorial && (toReport || game.state === "result") ? "intro" : labView ?? game.state; // the intro dive ends in the lab's report, never the autopsy
  music.setState(want === "intro" ? "result" : game.state);
  music.setTrack(musicTrack(game.state, game.world));
  setMuffle(muffleTarget(game.state, game.world)); // every screen change re-opens the water outside a fight
  setAmbience(ambienceState(game.state, game.world));
  if (watch) return syncWatch();
  if ((game.world?.tier ?? 0) >= 3 && !boardPractice) counter?.count("depth", "3"); // the funnel's depth 3 (once a day per device)
  if (want === shown) return;
  if ((want === "home" || game.state === "briefing" || game.state === "lab" || (tutorial && shown === null)) && !assetsReady) return; // a first visit lands in the tank on a cold cache: the loader stays until the art is in
  const loader = document.getElementById("dl-loader");
  if (loader) {
    loader.style.opacity = "0";
    setTimeout(() => loader.remove(), 300);
  }
  const prevShown = shown;
  shown = want;
  const roll = visit.step(game); // null outside a floor-end visit
  const rollOpts = roll ? { rolls: roll, chained: !roll.first, more: !roll.last } : {};
  screen?.destroy();
  screen = null;
  readInput.enabled = shown === "fight" || shown === "endless";
  syncPause();
  if (!readInput.enabled) hints.clear(); // a fight hint never lingers into a menu or the result
  if (shown === "intake" || shown === "howto") {
    const p = lab.getProfile();
    const acct = client?.account();
    screen = showIntake(ui, { date: intakeDate(), count: null, signature: shown === "howto" ? p.signature : null, readOnly: shown === "howto", reduced: reducedMotion(),
      askName: shown === "intake" && (!acct || !!acct.given), name: p.pendingName ?? "" }, {
      onTick: () => playUi("tick"), // the living intake (polish P7)
      onName: fileName,
      onDone: (strokes) => { lab.saveProfile({ ...lab.getProfile(), onboarded: true, coached: true, signature: strokes }); labView = "home"; sync(); },
      onBack: () => { labView = "home"; sync(); },
    });
  } else if (shown === "home") {
    screen = showLabHome();
    if (!practice && !tutorial && !watch) reloadIfStale();
  } else if (shown === "stats") {
    const goHome = () => { labView = "home"; sync(); };
    screen = showStats(ui, statsModel(storage.history(), key, storage.getProfile().subject, storage.getCareer()), { onLab: goHome, onShare: game.result ? transmit : null, onNotebook: () => { labView = "archive"; sync(); } });
  } else if (shown === "career") {
    const redraw = () => { shown = null; sync(); };
    screen = showCareer(ui, careerModel(storage.getCareer(), storage.history(), storage.getProfile().subject), {
      onTitle: (text) => { if (storage.setTitle(text)) { client?.wear?.({ title: text }); redraw(); } }, // the board wears it too, once the server has unlocked it
      onSuit: (id) => { if (storage.setSuit(id)) { client?.wear?.({ suit: id }); applySuit(getSuit(id)).then(redraw); } }, // the diver's sheets are redrawn before the file is
      onBack: () => { labView = "home"; sync(); },
      weapon: game.day?.weapon,
    });
  } else if (shown === "archive") {
    screen = showArchive(ui, archiveModel(storage.discoveries(), archiveTab, rarity, storage.history()), { onTab: (t) => { archiveTab = t; playUi("page"); shown = null; sync(); }, onBack: () => { labView = "home"; sync(); } });
  } else if (shown === "board") {
    screen = openBoard();
  } else if (shown === "report") {
    screen = showReport({ reveal: false }); // a file already read opens whole
  } else if (shown === "briefing") {
    // The dossier (polish P8): today's top three and the streak fill the space. Its DIVE asks for the ticket (a guest is given a name first, V1).
    screen = showBriefing(ui, game.day, startDive, { firstDive: firstDive(), featured: reveal().featured, onLab: practice || tutorial || boardPractice ? null : goHome,
      streakDays: practice || tutorial || boardPractice ? null : streak(storage.history(), key) + 1, boardTop: client?.board && !practice && !tutorial ? client.board(key, 3).catch(() => null) : null, onOpen: () => playUi("stamp") });
  } else if (shown === "lab") {
    const { audio: dAudio, audioCtx: dCtx } = getDispensaryAudio();
    const views = getDispensaryViews();
    const rng = mulberry(hash(key + "|starter"));
    screen = showDispensary(ui, {
      offers: game.day.draft,
      kind: "starter",
      ...diverOpts(),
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
      reduceFx, shake: shakeScale(settings), // the player's switches reach the machine too (L5)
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
      offers: reelCards(), // rarity is power: shown at the reel's rarity and level gain; a contaminated dose with its cost
      kind: "reel",
      ...rollOpts,
      autoPull: !tutorial, // DOSE pulls his own handle on every roll but the starter (daily cut step 1); the orientation tank teaches the pull
      ...diverOpts(),
      depth: game.world.tier,
      rng,
      memory: doseMemory,
      views,
      owned: game.owned ?? game.world?.owned ?? new Map(),
      layers: metBoss(),
      gun: game.world?.weapon ?? game.day.weapon,
      refills: game.rerolls,
      reroll: () => (game.reroll() ? reelCards() : null),
      bleed: () => canBleed(game), // depth 3's reel trades (locker.js, ROADMAP 3.3): FLUSH for a heart once out of rerolls,
      canPatch: () => canPatch(game), patch: () => game.patch(), // and a lit refill light for a heart
      audio: dAudio,
      audioCtx: dCtx,
      buzz: doseBuzz,
      reducedMotion: matchMedia?.("(prefers-reduced-motion: reduce)").matches,
      reduceFx, shake: shakeScale(settings), // the player's switches reach the machine too (L5)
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
      ...rollOpts,
      autoPull: !tutorial, // DOSE pulls his own handle on every roll but the starter (daily cut step 1); the orientation tank teaches the pull
      ...diverOpts(),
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
      reduceFx, shake: shakeScale(settings), // the player's switches reach the machine too (L5)
    }, (id) => {
      incDispensaryViews();
      game.takePick(id);
      flashHero();
      playCue("pick");
      shown = null; // the next banked pick is "pick" too: without this, sync sees no change and no dispenser opens (the depth 2-3 freeze, 2026-11-19)
      sync();
    });
  } else if (shown === "reward") {
    const { audio: dAudio, audioCtx: dCtx } = getDispensaryAudio();
    const views = getDispensaryViews();
    const rng = mulberry(hash(key + "|reward" + (game.world?.tier ?? FINAL_TIER)));
    screen = showDispensary(ui, {
      offers: game.rewardOffers,
      kind: "reward",
      autoPull: true, // DOSE pulls his own handle (daily cut step 1)
      ...diverOpts(),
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
      reduceFx, shake: shakeScale(settings), // the player's switches reach the machine too (L5)
    }, (id) => {
      incDispensaryViews();
      game.takeReward(id);
      flashHero();
      sync();
    });
  } else if (shown === "door") { // section doors (ROADMAP 3.1): the next depth's hazard and reward
    screen = showDoors(ui, doorsModel(game), (i) => { game.takeDoor(i); playCue("pick"); sync(); });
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
  counter?.count("end", result.cleared ? "clear" : String(Math.min(6, Math.max(1, result.tierReached ?? 1))));
  const a = anomalyFor(result, rarity);
  if (a) { result.anomaly = a; storage.saveResult(key, result); }
  result.killsByType = { ...tally.kills }; // the Bestiary's kill counts: counted from the frames, never by the sim
  result.eventsByType = structuredClone(tally.events); // the Archive's events tab (ROADMAP 2.3), counted the same way
  const k = killerOf(tally, bossForDay(key)); // the share's dare says how it ended (viral loop V2); never the strain
  if (k && !result.cleared) result.endedBy = k.boss ? { boss: true } : { type: k.type };
  if (rankedRunId) result.runId = rankedRunId; // the share link opens this run's replay (V3)
  storage.saveResult(key, result);
  award = storage.awardDive(result); // history, discoveries and the dive's Clearance (career.js)
  if (rec) pack(rec.log()).then((b64) => { try { localStorage.setItem(LAST_LOG_KEY, JSON.stringify({ key, b64 })); } catch { /* full: no own replay */ } }).catch(() => {}); // "watch your dive" (V3)
}

// The Anomaly class waits for a first clear (V7), on the shared card too.
const transmit = async () => {
  const out = await shareCard(reveal().anomaly ? game.result : { ...game.result, anomaly: null }, { subject: lab.getProfile().subject, table: rarity, title: lab.getCareer().title });
  if (sent(out)) counter?.count("share", "dare");
  return out;
};
const sent = (out) => out === "shared" || out === "copied" || out === "downloaded"; // a share that left the page (V9 counts these)
const toLab = () => goCut(location.pathname + (sim ? "?sim" : "")); // leaves practice for the real lab
const toPractice = () => goCut(`${location.pathname}?${sim ? "sim&" : ""}practice=${practiceKey(Math.random)}`); // a fresh unranked seed
const toRetry = () => { counter?.count("again"); goCut(`${location.pathname}?${sim ? "sim&" : ""}retry`); }; // today's seed again, unranked (V2)

const postmortem = () => ({ killer: killerOf(tally, bossForDay(key)), rows: damageRows(tally, game.result?.stats?.weapon) });

// The autopsy's watch buttons (V3): this dive back (its log is saved as it is filed) and a shared run that waited for it.
const toWatch = (id) => goCut(`${location.pathname}?${sim ? "sim&" : ""}watch=${encodeURIComponent(id)}`);
function watchProps() {
  let sent = null;
  try { sent = localStorage.getItem(PENDING_WATCH_KEY); } catch { sent = null; }
  let own = null;
  try { own = JSON.parse(localStorage.getItem(LAST_LOG_KEY))?.key ?? null; } catch { own = null; }
  // (the log is packed as the dive is filed, a moment before this screen; on a later visit it is on disk)
  return { onWatch: own === key || (rec && game.world && game.result) ? () => toWatch("mine") : null, onWatchSent: sent && BOARD_URL ? () => toWatch(sent) : null };
}
function showReport(opts = {}) {
  const p = lab.getProfile();
  if (practice || boardPractice) return showResult(ui, game.result, { ...opts, shake: shakeScale(settings), subject: p.subject, signature: p.signature, transmit: false, onBack: toLab, onPractice: retryToday ? toRetry : practice ? toPractice : null, postmortem: postmortem() }); // an unranked death names its killer and the move that beats it too
  return showResult(ui, game.result, { ...opts, shake: shakeScale(settings), subject: p.subject, signature: p.signature, discoveries: storage.discoveries(), table: rarity, metBoss: metBoss(), anomaly: reveal().anomaly, reactions: reveal().reactions, share: transmit, onReset, onBack: goHome,
    streakDays: streak(storage.history(), key), history: storage.history(), buzz: doseBuzz, career: award, onBoard: client ? openBoardPage : null, onPractice: toRetry, ...watchProps(), postmortem: postmortem(), ...rankProps() });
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
  return showHome(ui, { ...model, notesUnread: unreadNotes().length > 0 }, {
    reduced: reducedMotion(), firstShow, suitIssued, onGlass: () => { playUi("clunk"); doseBuzz([12]); }, // the living home (polish P6)
    weapon: game.day.weapon, printFile: printed,
    onDive: startDive, // straight into the dive: the briefing was the page's first screen
    onOpenFile: () => { labView = "report"; sync(); },
    build, // the local server's last commit, when it says (a static host does not)
    onStats: () => { labView = "stats"; sync(); },
    onCareer: () => { labView = "career"; sync(); },
    onNotebook: () => { labView = "archive"; sync(); },
    onHowTo: toTutorial, // replays the orientation tank
    onPractice: toPractice,
    onSettings: openSettings, onWhatsNew: openNotesFromHome,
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
// DIVE, from the briefing or from home: the ticket, then the starter roll.
function startDive() { diveAsked(() => { setVariantShown(reveal().variant); labView = null; if (!boardPractice) counter?.dived(lab.history()); game.dive(); sync(); }); }
async function diveAsked(go) {
  if (!client || game.state !== "briefing" || boardPractice) return go();
  if (asking) return;
  if (!client.account()) { asking = true; await giveName(); asking = false; }
  if (!client.account()) { offlineTag(); return go(); } // offline or refused: the run plays unranked, as a guest's always did
  if (rankedRunId) { trackRankedRun({ game, rec, client, runId: rankedRunId }); return go(); }
  asking = true;
  const t = await askTicket(client, { day: key, onLate: lateTicket });
  asking = false;
  if ((t?.reload || (t?.runId && t.day !== key)) && reloadOnce(sessionStorageOrNull(), `${SIM_VERSION}|${key}`)) { location.reload(); return; } // a new sim or a new day: this page is stale
  if (t?.practice) { game = createGame(key, createStorage(), { firstMeet: game.day.firstMeet }); boardPractice = true; practiceTag(); }
  else if (t?.runId) { rankedRunId = t.runId; saveRunId(backend, key, t.runId); trackRankedRun({ game, rec, client, runId: t.runId }); }
  else offlineTag(); // no answer in time: say so, rather than let an unranked run look ranked (launch plan L6)
  go();
}
// The waiver's PRINT NAME (playtest 2026-11-19). A guest with a given name renames it; one with no account yet claims it outright. When the
// board can't take it now (offline, or a board server without renames), the name waits on the device as pendingName and is filed later:
// at the next launch (retryPendingName) or the next dive (giveName tries it first). No board (local dev): it is only kept on the device.
const NAME_FINAL = new Set(["taken", "invalid", "named"]);
async function fileName(name) {
  const keep = () => { lab.saveProfile({ ...lab.getProfile(), pendingName: name }); return { ok: true, later: true }; };
  if (!client) return keep();
  const acct = client.account();
  if (acct && !acct.given) return { ok: true };
  const r = acct ? await client.rename(name) : await client.claim(name);
  if (r?.ok) { const p = lab.getProfile(); delete p.pendingName; lab.saveProfile(p); if (!acct) joinPendingLab(); return r; }
  return NAME_FINAL.has(r?.error) ? r : keep();
}
async function retryPendingName() {
  const want = lab.getProfile().pendingName, acct = client?.account();
  if (!want || !acct?.given) return;
  const r = await client.rename(want);
  if (r?.ok || NAME_FINAL.has(r?.error)) { const p = lab.getProfile(); delete p.pendingName; lab.saveProfile(p); }
}
retryPendingName();
// A guest dives under a given name (viral loop V1): Subject_1234, or with a short tail when that is taken. At most GIVE_NAME_MS, then the
// run plays unranked. The result's "pick your name" swaps it for a chosen one, once (client.rename).
const GIVE_NAME_MS = 3000;
async function giveName() {
  const deadline = Date.now() + GIVE_NAME_MS;
  const want = lab.getProfile().pendingName; // a name printed on the waiver while the board was out of reach goes first, as chosen
  for (const [name, given] of [...(want ? [[want, false]] : []), ...givenNames(lab.getProfile().subject).map((n) => [n, true])]) {
    const left = deadline - Date.now();
    if (left <= 0) return;
    const r = await Promise.race([client.claim(name, given ? { given: true } : {}), new Promise((res) => setTimeout(() => res({ error: "slow" }), left))]);
    if (r?.ok) { if (!given) { const p = lab.getProfile(); delete p.pendingName; lab.saveProfile(p); } return joinPendingLab(); }
    if (r?.error !== "taken" && r?.error !== "invalid") return;
  }
}
// Friend labs (viral loop V5): an invite link (?lab=CODE) is kept until there is an account to join with (a guest gets one at its first
// DIVE: giveName), then joined once. A code that can't be joined (gone, full, too many labs) is dropped; an outage keeps it for next time.
async function joinPendingLab() {
  const code = local1(PENDING_LAB_KEY);
  if (!code || !client?.account()) return;
  const r = await client.joinLab(code);
  if (r.lab) local1(LAB_AT_KEY, r.lab.code);
  if (r.lab || ["not_found", "full", "too_many", "failed"].includes(r.error)) local1(PENDING_LAB_KEY, null);
}
async function labState() {
  if (!client.account()) return { kind: "guest" };
  const labs = await client.myLabs();
  if (!labs) return { kind: "offline" };
  if (!labs.length) return { kind: "none" };
  const at = labs.find((l) => l.code === local1(LAB_AT_KEY)) ?? labs[0];
  const board = await client.labBoard(at.code, key);
  if (board?.gone) { local1(LAB_AT_KEY, null); return { kind: "gone" }; }
  return { kind: "lab", labs, lab: at, board };
}
const labHandlers = () => ({
  load: labState, make: () => client.makeLab(), join: (code) => client.joinLab(code), leave: (code) => client.leaveLab(code),
  choose: (code) => local1(LAB_AT_KEY, code), invite: async (code) => { const how = await shareOut(inviteText(code, location)); if (sent(how)) counter?.count("share", "invite"); return how; },
  watch: (runId) => runId && goCut(`${location.pathname}?${sim ? "sim&" : ""}watch=${encodeURIComponent(runId)}`),
});
// Attached while the run is still in the lab or on floor 1 within its first 10 s of world time; any other late answer is dropped.
const LATE_TICKET_SECONDS = 10;
function lateTicket(t) {
  const w = game.world;
  if (!t?.runId || t.day !== key || rankedRunId || boardPractice || game.state === "result") return;
  if (w ? !(w.tier === 1 && w.runTime < LATE_TICKET_SECONDS) : game.state !== "lab") return;
  rankedRunId = t.runId; saveRunId(backend, key, t.runId); trackRankedRun({ game, rec, client, runId: t.runId });
  offline?.remove(); offline = null; // ranked after all
}
function sessionStorageOrNull() { try { return sessionStorage; } catch { return null; } } // blocked: reloadOnce is false, play unranked

// The result's rank line (a guest sees what the run would have placed, with a Claim a name button) and the board page.
function rankProps() {
  if (!client || !game.result) return {};
  const acct = client.account();
  return { rankLine: resultRankLine(client, game.result, rankedRunId), onClaim: acct ? null : (done) => openClaim(done),
    onName: acct?.given ? (done) => showClaim(ui, (name) => client.rename(name), (named) => { if (named) done?.(); }, { given: acct.username }) : null };
}
function openClaim(done) {
  showClaim(ui, (name) => client.claim(name), (claimed) => { if (claimed) { joinPendingLab(); done?.(); } });
}
function openBoardPage() { labView = "board"; sync(); }
// TODAY is the day's board; ALL TIME is each player's best (docs/2026-11-10-board-views-design.md); MINE is this device's history.
function openBoard() {
  const rowsFor = (tab, by) => (tab === "today" ? client.board(key, 50, by) : client.allTime(50));
  const rowOf = (name, tab) => (tab === "today" ? client.player(name, key) : client.best(name));
  const view = showBoard(ui, { rows: null, history: lab.history(), onBack: () => { labView = "home"; sync(); }, onStats: () => { labView = "stats"; sync(); },
    onTab: (tab, by) => load(tab, by), onSearch: (q) => client.search(q), onPlayer: rowOf, onRow: openRunFile, labs: labHandlers(), rule: RULES[ruleForDay(key)]?.name ?? null });
  const me = client.account()?.username;
  // A stat tab (S4) pins your row only when it is in that list: your score's place is not your place on the stat.
  function load(tab, by = "score") {
    const now = () => view.tab() === tab && (tab !== "today" || view.by() === by);
    rowsFor(tab, by).then(async (rows) => {
      const mine = me ? rows?.find((r) => r.username === me) ?? (by === "score" ? await rowOf(me, tab) : null) : null;
      if (now()) view.set({ rows, mine, failed: !rows });
    }).catch(() => { if (now()) view.set({ rows: null, failed: true }); });
  }
  load("today");
  return { ...view, destroy: () => { runFile?.destroy(); view.destroy(); } }; // leaving the board shuts an open run file
}

// A board row's run file (score S4, ui/runfile.js) over the board. Today's runs stay sealed until your own dive is filed (as watching does).
let runFile = null;
function openRunFile(row) {
  runFile?.destroy();
  const today = row.day ?? key, filed = !!storage.getAttempt(key)?.result;
  const sealed = today === key && !filed ? "after-dive" : null;
  const load = async () => {
    const got = await loadReplay(BOARD_URL, row.runId);
    if (!got || got.meta.simVersion !== SIM_VERSION) return null; // an older build can't replay faithfully
    return readRunFile(got.log);
  };
  runFile = showRunFile(ui, row, { load, sealed, onWatch: (id) => toWatch(id), onClose: () => { runFile = null; } });
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function intakeDate() { const [y, m, d] = key.split("-"); return `${Number(d)} ${MONTH_NAMES[Number(m) - 1]} ${y}`; }

// Whitens the hero briefly after a pick (drawHero reads world.pickFlashAt, on the wall clock: world.t stands still under a tier card).
function flashHero() { if (game.world) game.world.pickFlashAt = wallSeconds(); }

// Playtest only: forget today's attempt and start fresh.
const onReset = PLAYTEST || dev ? () => { storage.clearAttempt(key); location.reload(); } : undefined;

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

const BANNER_SECONDS = 1.6, BANNER_STALE_SECONDS = 4;
function showBanner(id) {
  const r = REACTIONS.find((x) => x.id === id);
  if (r) callouts.push({ key: "banner:" + id, text: r.name, className: "dl-banner", seconds: BANNER_SECONDS, stale: BANNER_STALE_SECONDS, priority: 1 }); // ahead of any toast
}

// ---- frame loop ----
let fx = null, cam = null, fxFor = null, shakeRng = null, freeze = { until: 0, lastAt: -1 }, shake = null, cueMemo = {}, chainMemo = {};
let lastHurtT = -Infinity, lastCritShakeAt = -Infinity, lastShotN = 0;
let lastMusic = performance.now();
const CREATURE_GAP = 2;
let spawnHeard = { w: null, ids: new Set(), at: -Infinity }, attackHeard = { w: null, state: {}, at: -Infinity };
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
  setMuffle(muffleTarget(game.state, w)); // the water closes in on the last heart, before a boss and at death
  setAmbience(ambienceState(game.state, w)); // the lab, the diver's breath and a boss's presence under the music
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
  if (!watch && dt > 0 && (sim || now >= freeze.until) && (game.state === "fight" || game.state === "endless")) game.step(dt, readInput());
  else if (!watch && dt > 0 && game.state === "dying") game.step(dt, null); // (a watched run is stepped from its log: watchTick)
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
    for (const e of w.events.pod) { if (e.kind === "bank") { playCue("pick"); doseBuzz([10, 30, 10]); } else (e.kind === "warn" ? playPodWarn : e.kind === "breach" ? playBoom : playPodLand)(); } // a pickup chimes, not thumps
  }
  if (w.events.grate?.length) { // a spawn grate's thud as it strains, then the cover tearing off and a small shake (C-04)
    const gf = podFeel(w.events.grate), left = shake ? shake.amp * Math.max(0, 1 - (now - shake.at) / shake.dur) : 0;
    if (gf.shake && gf.shake.amp > left) shake = { ...gf.shake, at: now };
    for (const e of w.events.grate) (e.kind === "alert" ? playGrateThud : playGrateBurst)();
  }
  for (const c of soundCues(cueMemo, w, now)) playCue(c); // tier-clear sting, boss wind-up, level-up, last-heart heartbeat
  const chain = chainFeel(chainMemo, w); // the chain's stage changes (score S1): the HUD pops or cracks, a sound and a buzz
  if (chain.up) { fx.chain = { kind: "up", at: fx.t }; playChainUp(w.score.stage); doseBuzz([12]); }
  else if (chain.broke) { fx.chain = { kind: "broke", at: fx.t }; playChainBreak(); doseBuzz([10, 40, 10]); }
  if (w.events.dash?.length) playDash();
  const cuts = (w.events.mythic ?? []).filter((m) => m.sheet === "fx/rush_cut"); // Bloodrush: one cut sound a frame, a step higher per link
  if (cuts.length) playRushCut(Math.max(...cuts.map((m) => m.link ?? 0)));
  if (w.events.blasts?.some((b) => b.kind !== "arc")) playBoom(); // area hits boom (and duck the music) before the blips
  if (w.events.props?.length) for (const p of w.events.props) playPropBreak(p.type);
  if (w.events.words?.length) for (const wd of w.events.words) if (wd.tone !== "block") playWord(wd.tone); // a shield-bearer's BLOCKED is silent: the resist sound teaches boss layers
  if (w.events.hurt.length) playHurt(); // first, so the shared blip throttle never silences it; read (like the freeze above) before fxEvents drains the hurt events
  if (w.events.damage.some((ev) => ev.crit)) playCrit(); // one combat sound per frame: crit over kill over hit
  else if (w.events.kills.length) playKill(w.events.kills[0].type); // each enemy type dies with its own voice
  else if (w.events.damage.some((ev) => ev.amount > 0 && !ev.tick)) playHit();
  if (spawnHeard.w !== w) spawnHeard = { w, ids: new Set(w.enemies.map((e) => e.id)), at: -Infinity }; // a new run: what is already there stays quiet
  if (attackHeard.w !== w) attackHeard = { w, state: attackVoices({}, w.enemies, w.enemyShots).state, at: -Infinity };
  { // One creature voice (an arrival or a lunge's wind-up) every CREATURE_GAP s at most; spits stay silent (Mathew 2026-12-07: too much at once).
    const s = spawnVoices(spawnHeard.ids, w.enemies), a = attackVoices(attackHeard.state, w.enemies, w.enemyShots);
    spawnHeard.ids = s.ids; attackHeard.state = a.state;
    const next = a.play.find((n) => n === "enemy.lunge") ?? s.play[0];
    if (next && w.t - spawnHeard.at >= CREATURE_GAP) { playSpawns([next]); spawnHeard.at = w.t; }
  }
  if (!tutorial && !watch) for (const k of fightHints(w)) hints.push(k); // read before fxEvents drains the status events and before layerBreak is cleared
  callouts.poke(); // a callout held by a beat shows once it ends
  fx.noNumbers = !settings.numbers; // the damage-numbers setting hides the +points too
  fx.noFlash = !flashOn(settings); // no full-screen white flashes, no white kill pops (polish P10); before the events become FX
  fxEvents(fx, w);
  w.events.heal.length = 0;
  for (const ev of w.events.damage) if (settings.numbers && showNumber(ev, reduceFx)) pool.spawn(ev);
  w.events.damage.length = 0;
  w.events.layerBreak.length = 0;
  if (!tutorial && !watch) for (const k of w.events.hint) hints.push(k); // the tank has its own notes; a watched run teaches nothing
  w.events.hint.length = 0;
  pool.update(dt);
  fx.low = reduceFx;
  fxUpdate(fx, ["clear", "kill", "break"].includes(w.cue?.kind) ? dt * 0.35 : dt, w); // the floor-clear breather, the boss-kill beat and a layer break slow time
  if (w.events.firstReaction) { if (reveal().reactions) showBanner(w.events.firstReaction); w.events.firstReaction = null; } // reaction names from dive 3 (V7)
  if (w.events.challenge) { w.hud = { since: w.t, kind: w.events.challenge.status }; w.events.challenge = null; }
  const raw = shake && shakeOffset(shake, now, shakeRng), k = shakeScale(settings);
  const off = raw && k > 0 ? { x: raw.x * k, y: raw.y * k } : null; // the shake setting scales every shake; the rng is drawn either way
  if (shake && !raw) shake = null;
  updateCamera(cam, w, dt, view);
  try { // a drawing error must never stop the run: the screens after it (sync) still open, and the error is kept (crashlog.js)
    draw(ctx, w, view, pool, fx, off, entranceCam(cam, w, view)); // the boss's entrance pans to it and back
    if (tut) placeNote(w);
    if (dpr) drawStick(ctx, readInput.stick, readInput.stickRadius, dpr);
    if (meter) drawMeter();
  } catch (e) {
    reportError(e, `draw ${game.state} t${w.tier}`);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  }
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
    requestAnimationFrame(tick); // first, so an error below can never stop the loop (playtest 2026-11-19: the game froze at depth 3-4)
    try {
    if (perfFrame(perf, now - last) && !reduceFx) { reduceFx = true; applySettings(); } // a struggling machine sheds effects (this session only)
    const dt = pauseTick(now) ? Math.min(0.05, (now - last) / 1000) : 0;
    if (watching) watchTick(dt);
    frame(dt);
    watching?.clip?.rec.frame(); // the clip copies the frame just drawn (V4)
    } catch (e) { reportError(e, `frame ${game.state}`); }
    last = now;
  };
  requestAnimationFrame(tick);
}

function bottomTag(text, colour) {
  ensureLabType();
  const tag = document.createElement("div");
  tag.textContent = text;
  tag.style.cssText = `position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:998;pointer-events:none;padding:2px 8px;border:2px solid ${colour};color:${colour};font:13px 'Allerta Stencil',monospace;letter-spacing:.08em;background:#07060FB3;white-space:nowrap`;
  document.body.appendChild(tag);
  return tag;
}
function practiceTag() { bottomTag("PRACTICE · UNRANKED", "#F4E04D"); } // also on a board "practice" answer (diveAsked)
// The board didn't answer before the dive (offline, or the board server is down): the run plays unranked, and says so. A late ticket
// that still ranks the run (lateTicket) takes the tag away.
let offline = null;
function offlineTag() { if (!offline) offline = bottomTag("BOARD OFFLINE · UNRANKED", "#FF8A5B"); }
if (practice) practiceTag();
// ---- watching a run (viral loop V3) ----
// The run plays in the real renderer at its logged pace (1x, 2x or 4x), held by the same hit-stops as a live fight. Each pick stops it
// for a card showing the three offers and the one taken; the end card compares it with your own dive that day and hands you the next one.
let watching = null;
const WATCH_SPEEDS = [1, 2, 4];
const today = boardDayKey(new Date());
function watchNote(note) {
  document.getElementById("dl-loader")?.remove();
  showWatchNote(document.body, note, { onGo: toLab });
}
async function bootWatch() {
  let got = null;
  if (watch === "mine") {
    try { const s = JSON.parse(localStorage.getItem(LAST_LOG_KEY)); if (s?.b64) { const log = await unpack(s.b64); got = { meta: { username: "your dive", day: log.key, simVersion: log.simVersion, runId: storage.getAttempt(log.key)?.result?.runId }, log }; } } catch { got = null; }
  } else if (BOARD_URL) got = await loadReplay(BOARD_URL, watch);
  if (!got) return watchNote({ title: "RUN NOT FOUND", text: "This run has gone from the lab's tapes: they keep a week.", cta: "DIVE TODAY" });
  const can = watchable(got.meta, { today, filedToday: !!storage.getAttempt(today)?.result });
  if (can === "after-dive") {
    try { localStorage.setItem(PENDING_WATCH_KEY, watch); } catch { /* the note still says what to do */ }
    return watchNote({ title: "DIVE FIRST", text: `${got.meta.username}'s run is today's. It opens after your own dive.`, cta: "DIVE" });
  }
  if (can === "old-sim") return watchNote({ title: "AN OLDER LAB BUILD", text: `${got.meta.username} dived this on an older build of the lab, so it can't play back.`, cta: "DIVE TODAY" });
  try { if (localStorage.getItem(PENDING_WATCH_KEY) === watch) localStorage.removeItem(PENDING_WATCH_KEY); } catch { /* fine */ }
  watching = { got, meta: got.meta, speed: 0 };
  playWatch();
  watching.bar = showWatchBar(document.body, { name: got.meta.username, dive: String(diveNumber(got.log.key)).padStart(3, "0") }, {
    onSpeed: () => { watching.speed = (watching.speed + 1) % WATCH_SPEEDS.length; watching.bar.setSpeed(WATCH_SPEEDS[watching.speed]); },
    onSkip: () => { if (watching.ended) return; watching.card?.destroy(); watching.card = null; watching.r.seek(Infinity); endWatch(); },
    onExit: toLab,
  });
  startLoop();
}
function playWatch() { // from the top, on the log already loaded ("watch again" doesn't fetch or reload)
  watching.end?.destroy();
  watching.card?.destroy();
  Object.assign(watching, { r: createReplayer(watching.got.log), card: null, ended: false, end: null });
  game = watching.r.game;
}
function watchTick(dt) {
  if (!assetsReady || watching.card || watching.ended || dt <= 0 || performance.now() / 1000 < freeze.until) return; // the first pick shows once the loader goes
  const clip = watching.clip;
  const k = clip ? 1 : WATCH_SPEEDS[watching.speed], out = watching.r.advance(dt * k);
  if (clip) { // a clip plays at 1x, takes picks without a card (they'd be off the video), and stops at the moment's end
    clip.badge.set(clip.until - watching.r.clock);
    if (out?.action) watching.r.act();
    if (out?.done || watching.r.clock >= clip.until) finishClip();
    return;
  }
  if (out?.done) return endWatch();
  if (!out?.action) return;
  const m = pickCard(out.action, out.arg, game);
  if (!m) return watching.r.act();
  const card = watching.card = showPickCard(document.body, m);
  setTimeout(() => { if (watching.card !== card) return; card.destroy(); watching.card = null; watching.r.act(); }, (m.offers.length ? 1700 : 1100) / k);
}
function endWatch() {
  if (watching.ended) return;
  watching.ended = true;
  const mine = watch === "mine" ? null : storage.getAttempt(watching.meta.day)?.result ?? null;
  watching.result = game.result;
  watching.end = showWatchEnd(document.body, endModel(watching.meta, game.result, mine, { today }), { onTurn: toLab, onExit: toLab, onAgain: playWatch, onClip: clipMime() ? makeClip : undefined });
}
// The clip (V4): the run's best moment (clip.js bestMoment), replayed at 1x from 7 s before it and recorded with a title band.
function makeClip() {
  const { got, meta, result } = watching, m = bestMoment(got.log);
  playWatch();
  watching.r.skipTo(m.from);
  watching.bar.hide(true);
  const host = local ? "daily-lab.pages.dev" : location.host;
  const lines = clipLines(meta, result, diveNumber(got.log.key), host);
  watching.clip = { until: m.to, lines, badge: showClipBadge(document.body), rec: startClipRecorder(cv, { lines, kicker: momentLabel(m.kind) }) };
}
async function finishClip() {
  const clip = watching.clip;
  watching.clip = null;
  watching.ended = true; // holds the replay still while the video is made
  clip.badge.destroy();
  const blob = await clip.rec.stop();
  const file = new File([blob], `daily-lab-dive-${String(diveNumber(watching.got.log.key)).padStart(3, "0")}.${clip.rec.ext}`, { type: blob.type });
  const ready = showClipReady(document.body, { file, text: withLink(`${clip.lines.top} · ${clip.lines.name} ${clip.lines.line}`, location, watching.meta.runId) }, {
    onClose: () => { ready.destroy(); watching.bar.hide(false); watching.r.skipTo(Infinity); watching.ended = false; endWatch(); },
    onSent: () => counter?.count("share", "clip"),
  });
}
function syncWatch() { // no lab screens while watching: the canvas is the screen; the loader goes once the art is in
  readInput.enabled = false;
  if (assetsReady) document.getElementById("dl-loader")?.remove();
}
if (watch) bootWatch();
// ---- the orientation tank ----
let tut = null, notes = null, tutSkipped = false;
function finishTutorial() {
  tankCounter?.count("orient", tutSkipped ? "skip" : "done");
  lab.saveProfile({ ...lab.getProfile(), onboarded: true, coached: true });
  goCut(location.pathname + afterTank(location.search, { sim, firstVisit }));
}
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
if (retryToday && game.state === "briefing") startDive(); // DIVE AGAIN: the dossier was read before the first dive
if (tutorial) {
  ensureLabType();
  tut = startTutorial(game);
  notes = showTutorialNotes(document.body, { onSkip: () => { tutSkipped = true; toReport = true; sync(); } }); // skip: the same report, now
  tankCounter?.count("orient", "start"); // against done + skip: who left inside the tank
  const begin = () => (assetsReady ? startLoop() : setTimeout(begin, 50)); // the tank's clock waits for the art, like the daily's first screen
  begin();
}
resize();
sync();
if (dev || (PLAYTEST && !client)) import("./dev.js").then((m) => m.showDevKit(document.body, { game: liveGame, sync, startLoop, onReset, toggleMeter: () => { meter = !meter; return meter; } }));
if (sim) { window.__game = game; window.__start = startLoop; window.__frame = frame; window.__challenges = import("./challenges.js"); import("./harness.js").then((m) => { window.__simulateRun = m.simulateRun; }); }
else if (game.world) startLoop();

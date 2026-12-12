// Result screen (the autopsy report: a typed sheet on a clipboard, layout docs/mockups/2026-10-28-lab-screens/boards/Autopsy*.dc.html)
// and the shareable text. No DOM access at import time.
import { getAugment } from "../augments.js";
import { BOSS_LAYERS, bossForDay } from "../bosses.js";
import { AUGMENT_ELEMENT_MAP, ELEMENTS, calculateDamage } from "../elements.js";
import { REACTIONS } from "../reactions.js";
import { foundByPct } from "../rarity.js";
import { hash } from "../rng.js";
import { FINAL_TIER } from "../waves.js";
import { formatTime, iconEl } from "./lab.js";
import { WEAPON_NAMES } from "../shots.js";
import { getSheet } from "../render/assets.js";
import { playReelLock, playReelTick, playStamp } from "../audio.js";
import { createScene } from "./scene.js";
import { bindTransmit } from "./transmit.js";
import { msUntilNextDay } from "../journey.js";
import { countdownLabel } from "./home.js";
import { labDepth } from "../depth.js";
import { POINTS } from "../career.js";
import { SUITS } from "../suits.js";
import { countUp } from "./fx.js";
import { tallyModel, showTally, TALLY_ROW_MS, TALLY_ROLL_MS } from "./tally.js";
import { histogramEl, rivalEl } from "./board.js";

export { formatTime };

export const STRAIN_NAMES = {
  sentinel: "THE SENTINEL",
  hive_mother: "THE HIVE MOTHER",
  prism_core: "THE PRISM CORE",
  dread_maw: "THE DREAD MAW",
  pyroclast: "THE PYROCLAST",
  vector: "THE VECTOR",
  rime_stalker: "THE RIME STALKER",
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// The day's boss, its layers, the intended counter (strong element for each of the first two layers)
// and the elements the player drafted, most-drafted first. Kinetic is not an element here.
export function autopsy(result) {
  const strainId = bossForDay(result.key);
  const layers = BOSS_LAYERS[strainId];
  const counter = layers.slice(0, 2).map((layer) =>
    Object.values(ELEMENTS).find((el) => calculateDamage(el, layer, 1).isStrong));
  const counts = new Map();
  for (const id of result.build) {
    const el = AUGMENT_ELEMENT_MAP[id];
    if (el && el !== ELEMENTS.KINETIC) counts.set(el, (counts.get(el) || 0) + 1);
  }
  const drafted = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a));
  return { strain: STRAIN_NAMES[strainId], layers: layers.map(cap), counter: counter.map(cap), drafted: drafted.map(cap) };
}

export function autopsyText(result) {
  const a = autopsy(result);
  const drafted = !a.drafted.length ? "no elements" : a.drafted.length === 1 ? `pure ${a.drafted[0]}` : a.drafted.join(" + ");
  return [
    "EXPERIMENT TERMINATED.",
    `Today's Boss was ${a.strain}: ${a.layers.join(" → ")}.`,
    `Intended Counter: ${a.counter.join(" + ")}.`,
    `You drafted ${drafted}.`,
  ].join("\n");
}

// Share text: plain text and geometric blocks only, no emojis (Mathew 2026-10-28). One block per floor: filled up to the floor reached.
const floorBar = (reached) => "■".repeat(Math.min(FINAL_TIER, reached)) + "□".repeat(Math.max(0, FINAL_TIER - reached));
// The depth each boss layer first read VULNERABLE, in boss order (hit-word deduction D3): "▲2 ▲3 ·" (a dot: never cracked). Names no layer.
export const crackLine = (cracked) => (cracked?.length ? `layers  ${cracked.map((d) => (d == null ? "·" : `▲${d}`)).join(" ")}` : "");

// Victory card: no strain, counter or build, so it can be posted before others have played.
function solvedText(result) {
  const lines = [`DAILY LAB #${result.dive ?? result.key} · LAB DEPTH ${labDepth(result)}`, `${floorBar(FINAL_TIER)}  solved in ${formatTime(result.clearTime ?? 0)}`, crackLine(result.cracked)].filter(Boolean);
  if (result.endless) {
    const { bosses } = result.endless;
    lines.push(`Endless: ${bosses} boss${bosses === 1 ? "" : "es"} beaten`);
  }
  return lines.join("\n");
}

// The dare (viral loop V2; Wordle's grid invites a reply, Spelunky's daily a comparison): how it ended, never what killed you by name when
// that names today's strain, then one question back at the reader. Old results without a killer still read.
const ENEMY_WORDS = { swarmer: "a swarmer", runner: "a runner", lunger: "a lunger", marked: "the marked one", spitter: "a spitter", eel: "an eel", puffer: "a puffer", bloater: "a bloater", shieldbearer: "a shield-bearer", brood: "a brood" };
// A death shows no time: depth is its score (the board ranks a death by depth).
export function endLine(result) {
  if (result.endedBy?.boss) return `the boss took me on layer ${Math.min(3, (result.layersBroken ?? 0) + 1)} of 3`;
  const who = ENEMY_WORDS[result.endedBy?.type];
  return who ? `killed by ${who} on deck ${result.tierReached}` : "terminated";
}
export function dareLine(result) {
  if (result.cleared) return result.endless ? `go deeper than +${Math.max(0, result.endless.tier - FINAL_TIER)}?` : `beat ${formatTime(result.clearTime ?? 0)}?`;
  return result.tierReached >= FINAL_TIER ? "can you break it?" : "can you get deeper?";
}

// result = { key, build: id[], tierReached, cleared, clearTime?, endless?: { tier, bosses }, reactions?: string[], path?: pickLog, dive?: number, stats? }
export function shareText(result) {
  const a = result.anomaly;
  const line = a ? `\nAnomaly class ${["I", "II", "III", "IV", "V"][a.cls - 1]} · 1 in ${a.oneIn.toLocaleString("en-US")}` : "";
  if (result.cleared) return solvedText(result) + line + "\n" + dareLine(result);
  const n = result.build.length;
  return `DAILY LAB #${result.dive ?? result.key} · LAB DEPTH ${labDepth(result)}\n${floorBar(result.tierReached)}  ${endLine(result)}${result.cracked ? "\n" + crackLine(result.cracked) : ""}\nBuild: ${n ? `${n} item${n === 1 ? "" : "s"}` : "no items"}${line}\n${dareLine(result)}`;
}

// Each boss layer with the drafted elements that beat it (empty: the layer resisted the whole build).
export function layerVerdicts(result) {
  const counts = new Set(result.build.map((id) => AUGMENT_ELEMENT_MAP[id]).filter((el) => el && el !== ELEMENTS.KINETIC));
  return BOSS_LAYERS[bossForDay(result.key)].map((layer) => ({ layer: cap(layer), by: [...counts].filter((el) => calculateDamage(el, layer, 1).isStrong).map(cap) }));
}

// A shared file ends with the page it came from, so whoever reads it can dive the same day (Wordle's grid travelled with
// its link). Only a deployed https page has one: a local server or a test has none, and the text goes out as it is.
// A ranked run's link carries its id (viral loop V3: ?r= opens that run's replay once the reader has dived the day).
export function withLink(text, loc = globalThis.location, runId = null) {
  const local = !loc || loc.protocol !== "https:" || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(loc.hostname) || /\.(localhost|test)$/.test(loc.hostname);
  return local ? text : `${text}\n${loc.origin}${loc.pathname}${runId ? `?r=${encodeURIComponent(runId)}` : ""}`;
}

// Returns "shared" | "copied" | "cancelled" | "failed". Native share first, then clipboard, then execCommand.
export const defaultShare = (plain, runId = null) => shareOut(withLink(plain, globalThis.location, runId));
// The same, for text that already carries its link (a lab invite, ui/lab-board.js).
export async function shareOut(text) {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return "shared";
    } catch (err) {
      if (err && err.name === "AbortError") return "cancelled"; // user closed the share sheet
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch { /* fall through */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    if (ok) return "copied";
  } catch { /* fall through */ }
  return "failed";
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ROMAN = ["I", "II", "III", "IV", "V"];
const NEW_TO_SCIENCE_PCT = 5; // rarity note §3.3
const sentence = (s) => s[0] + s.slice(1).toLowerCase();
const strongVs = (layer) => Object.values(ELEMENTS).find((el) => el !== ELEMENTS.KINETIC && calculateDamage(el, layer, 1).isStrong);

// Dr. Vey's sign-off, one per day (hash of the key): three for a death, three for a clear.
const SIGNOFF_LOSS = [
  "you got further than the last one. same time tomorrow.",
  "i'm still here. the door's still shut. tomorrow, then.",
  "don't take it hard. most of them never reach me at all.",
];
const SIGNOFF_CLEAR = [
  "you got through. i heard it from in here.",
  "you broke it. i watched the whole thing.",
  "that's the one. stay where you are.",
];

// One thing per death (S8; Dead Cells names the killer, Hades says one line after each death): a newcomer killed on floors 2-5
// has no layer lesson in the margin, so the margin teaches the one move that beats what killed them. Dr. V's hand: lowercase, no "tip".
export const DEATH_LESSONS = {
  swarmer: "packs come straight on. swim round the edge, not through the middle.",
  runner: "runners nick and run. keep moving and they miss.",
  lunger: "a lunger glows before it throws itself. step sideways, not back.",
  marked: "the marked one bites when cornered. give it room.",
  spitter: "spitters glow before they spit. move when they light up.",
  eel: "an eel fires down the line it locked. step off the line.",
  puffer: "a puffer bursts in a ring. be elsewhere when it swells.",
  bloater: "a bloater bursts after it dies. back off, or kill it in the pack.",
  shieldbearer: "a shield-bearer stops darts from the front. circle behind it.",
  brood: "a brood hatches swarmers until it dies. swim to it and kill it.",
};

// opts: { subject, discoveries, table?, metBoss?, killer? } (killer: postmortem's killerOf, for the death lesson) (metBoss: any saved run has reached the final tier). Old saved results (no layersBroken / reactionIds / stats) still read.
export function reportModel(result, { subject, table = null, metBoss = false, killer = null, anomaly: showAnomaly = true, reactions: showReactions = true } = {}) { // viral loop V7: the class waits for a first clear, reaction names for dive 3
  const st = result.stats ?? {};
  const [, m, d] = result.key.split("-");
  const layers = BOSS_LAYERS[bossForDay(result.key)];
  const verdicts = layerVerdicts(result);
  const broken = result.layersBroken ?? (result.cleared ? 3 : 0);
  const met = result.cleared || result.tierReached >= FINAL_TIER; // a layer can only resist a subject that reached the specimen
  const layerRows = layers.map((layer, i) => ({
    name: cap(layer), state: i < broken ? "countered" : met && i === broken ? "resisted" : "not reached", by: verdicts[i].by,
  }));
  const need = !result.cleared && broken < 3 ? strongVs(layers[broken]) : null;
  const at = need && layers[broken].toLowerCase();
  // Not reached: what the first layer falls to (tomorrow's lesson, no blame). Reached with the counter drafted: it held. Else what was missing.
  const lesson = result.cleared ? "all three. textbook." : result.tierReached === 1 ? "keep swimming. standing still is how they reach you." : !need ? "" : !met ? `the ${at} falls to ${need.toLowerCase()}`
    : verdicts[broken].by.length ? `the ${at} held` : `needed ${need.toLowerCase()} for the ${at}`;
  const layersOnSheet = metBoss || result.tierReached >= FINAL_TIER || !!result.cleared;
  const layerLesson = !layersOnSheet && !result.cleared && result.tierReached >= 2; // a newcomer's sheet has no layer lesson: it sits with the layers in the full file
  const margin = layerLesson ? (!killer?.boss && DEATH_LESSONS[killer?.type]) || "" : lesson;
  const ids = result.reactionIds ?? REACTIONS.filter((r) => (result.reactions ?? []).includes(r.name)).map((r) => r.id);
  const lines = result.cleared ? SIGNOFF_CLEAR : SIGNOFF_LOSS;
  return {
    stamp: result.cleared ? "NEUTRALISED" : "TERMINATED",
    header: { dive: result.practice ? null : result.dive ?? null, label: result.practice ? "Practice dive" : `Dive ${String(result.dive ?? "").padStart(3, "0")}`, date: `${Number(d)} ${MONTHS[Number(m) - 1]}`, subject },
    strain: STRAIN_NAMES[bossForDay(result.key)],
    fields: [
      ["Lab depth", labDepth(result)],
      ...(result.cracked ? [["Layers cracked", result.cracked.map((d) => (d == null ? "–" : `depth ${d}`)).join(" · ")]] : []), // D3: where each layer first read VULNERABLE
      ...(result.cleared ? [["Outcome", "Specimen down"]] : []),
      ["Time in water", formatTime(st.time ?? result.clearTime ?? 0)],
      ...(result.endless ? [["Endless survived", formatTime(result.endless.time ?? st.endlessTime ?? (st.time - (result.clearTime ?? 0)))]] : []),
      ["Confirmed kills", st.kills != null ? String(st.kills) : "–"],
      ["Issued weapon", sentence(WEAPON_NAMES[st.weapon] ?? WEAPON_NAMES.pistol)],
    ],
    layers: layerRows,
    layersOnSheet,
    margin,
    fileLesson: layerLesson ? lesson : "",
    mutations: [...result.build],
    levels: st.levels ?? {},
    reactions: !showReactions ? [] : ids.map((id) => ({ name: (REACTIONS.find((r) => r.id === id)?.name ?? id).toUpperCase(), newToScience: table ? foundByPct(id, table) < NEW_TO_SCIENCE_PCT : false })),
    anomaly: showAnomaly && result.anomaly ? { name: result.anomaly.name.toUpperCase(), cls: ROMAN[result.anomaly.cls - 1], oneIn: result.anomaly.oneIn } : null,
    signoff: `${lines[hash(result.key) % lines.length]} — Dr. V`,
  };
}

// The CRT's inks (Gemini's diagnostics terminal, 2026-11-11): phosphor text, a dim label, amber, the stamp red, violet.
const CRT = { text: "#B8F2D6", dim: "#6FA892", amber: "#F4C542", red: "#FF4058", green: "#5FE08A", violet: "#C9A8FF", line: "#3E6B5C" };
const CSS = `
.rp-sheet{box-sizing:border-box;padding:10px 12px 10px;display:flex;flex-direction:column;font-family:VT323,monospace;color:${CRT.text};font-size:18px;line-height:1.08;overflow-x:hidden;
  text-shadow:0 0 4px #5FE0A855;scrollbar-width:none}
.rp-sheet::-webkit-scrollbar{display:none}
.rp-lead{flex:1;border-bottom:2px dotted ${CRT.line};margin:0 6px 4px}
.rp-row{display:flex;align-items:flex-end}
.rp-h{margin-top:9px;font-family:'Allerta Stencil',monospace;font-size:12px;letter-spacing:.1em;color:${CRT.dim}}
.rp-hand{font-family:'Gochi Hand',cursive;color:#FF8A9A;text-shadow:none}
.rp-stamp{font-family:'Allerta Stencil',monospace;letter-spacing:.08em;text-shadow:0 0 6px currentColor;animation:rp-thump .18s ease-out both}
@keyframes rp-thump{from{transform:rotate(-11deg) scale(1.6);opacity:0}to{transform:rotate(-11deg) scale(1);opacity:.9}}
.rp-act{flex:1;height:46px;display:flex;align-items:center;justify-content:center;background:transparent}
.rp-act:active{background:#FFFFFF14}
.rp-step{animation:rp-type .22s steps(4) both}
@keyframes rp-type{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.rp-step .rp-sticker{animation:rp-slap .16s ease-out both}
.rp-grant{font-family:'Allerta Stencil',monospace;letter-spacing:.08em;animation:rp-grant .18s 1.1s ease-out both}
@keyframes rp-grant{from{transform:rotate(-3deg) scale(1.6);opacity:0}to{transform:rotate(-3deg) scale(1);opacity:.9}}
.rp-receipt{color:${CRT.amber}}
.rp-receipt .rp-h{color:${CRT.amber}}
.rp-receipt .rp-row{font-size:17px;line-height:1.05}
.rp-notes{margin-top:3px;display:flex;flex-wrap:wrap;gap:1px 12px;font-family:'Allerta Stencil',monospace;font-size:12px;letter-spacing:.08em}
@keyframes rp-fill{from{width:var(--from)}to{width:var(--to)}}
.rp-fill{height:100%;width:var(--to);animation:rp-fill .9s .25s ease-out both;box-shadow:0 0 8px currentColor}
@keyframes rp-slap{from{scale:1.5;opacity:0}to{scale:1;opacity:1}}
.rp-sticker{padding:2px;background:#E8F4EE;box-shadow:1px 2px 0 #07060F66}
.rp-sticker .dl-ic.s1{width:24px;height:24px;border-width:2px}.rp-sticker .dl-ic.s1 img{width:18px;height:18px}
.rp-polaroid{position:relative;flex:none;width:96px;height:112px;background:url(assets/ui/parts/polaroid.png) 0 0/96px 112px no-repeat;image-rendering:pixelated;text-shadow:none}
.rp-scan{pointer-events:none;background:repeating-linear-gradient(180deg,#00000000 0 2px,#0000002E 2px 3px);animation:rp-flick 4s steps(1) infinite}
@keyframes rp-flick{0%,96%{opacity:1}97%{opacity:.6}98%{opacity:1}99%{opacity:.75}}
.rp-crt-on{animation:rp-on .32s ease-out both}
@keyframes rp-on{0%{transform:scaleY(.02);filter:brightness(4)}60%{transform:scaleY(1.02);filter:brightness(1.6)}100%{transform:none;filter:none}}
.rp-key{border:0;padding:0;background:transparent;font-family:VT323,monospace;font-size:18px;line-height:1;color:${CRT.text};text-shadow:0 0 6px ${CRT.green}}
.rp-blink{animation:rp-blink 1s steps(1) infinite}
@keyframes rp-blink{50%{opacity:.25}}
.rp-arrive{animation:rp-arrive .28s ease-out both}
@keyframes rp-arrive{from{opacity:0}}
.rp-debrief{background:url(assets/ui/scenes/debrief.png) 0 0/390px 844px no-repeat;image-rendering:pixelated}
.rp-screen{position:absolute;box-sizing:border-box;font-family:VT323,monospace;color:${CRT.text};text-shadow:0 0 4px #5FE0A855}
.rp-socket{position:absolute;border:0;padding:0;background:transparent;font-family:'Allerta Stencil',monospace;font-size:15px;letter-spacing:.06em;line-height:1.1;color:#07060F;text-shadow:0 1px 0 #FFFFFF66;transition:transform .05s}
.rp-socket:active{transform:translateY(3px);filter:brightness(.8)}
.rp-knob{position:absolute;border:0;padding:0;background:transparent;border-radius:50%;transition:transform .2s}
.rp-knob:active{transform:rotate(-40deg)}
@media (prefers-reduced-motion: reduce){.rp-step,.rp-crt-on,.rp-blink,.rp-scan,.rp-arrive{animation:none}}`; // nine stickers fit one row
let styled = false;
function ensureCss() { if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

function el(tag, cls, text, style) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (style) e.style.cssText = style;
  return e;
}

// The day's specimen in a paper-clipped polaroid, named in handwriting; crossed out in red pen after a clear.
function polaroid(strain, cleared) {
  const p = el("div", "rp-polaroid"); // Gemini's tilted instant photo (ui/parts/polaroid.png); the picture and caption sit in its frame
  const photo = el("div", "", null, "position:absolute;left:15px;top:13px;width:68px;height:68px;transform:rotate(8deg);background:#0E0C26;background-repeat:no-repeat;background-position:center;image-rendering:pixelated");
  photo.setAttribute("role", "img");
  photo.setAttribute("aria-label", `Photo of today's specimen, ${strain.toLowerCase()}${cleared ? ", crossed out" : ""}`);
  const strainKey = Object.entries(STRAIN_NAMES).find(([, name]) => name.toLowerCase() === strain.toLowerCase())?.[0] || "hive_mother";
  const bossSheetMap = {
    sentinel: "mutants/boss_warden_idle",
    hive_mother: "mutants/boss_amalgam_idle",
    prism_core: "mutants/boss_lens_idle",
    dread_maw: "mutants/boss_dread_maw_idle",
    pyroclast: "mutants/boss_pyroclast_idle",
    vector: "mutants/boss_vector_idle",
    rime_stalker: "mutants/boss_rime_stalker_idle",
  };
  const sh = getSheet(bossSheetMap[strainKey] || "mutants/boss_amalgam_idle");
  if (sh?.img?.src) Object.assign(photo.style, { backgroundImage: `url(${sh.img.src})`, backgroundSize: `${(sh.img.width / sh.frameW) * 64}px 64px`, backgroundPosition: "left center", filter: cleared ? "grayscale(0.6)" : "" });
  p.appendChild(photo);
  p.appendChild(el("div", "rp-hand", strain.toLowerCase().replace(/^the (\w)/, (_, c) => "the " + c.toUpperCase()), "position:absolute;left:2px;width:84px;top:90px;text-align:center;font-size:12px;line-height:1;color:#2A2340;white-space:nowrap;transform:rotate(8deg)"));
  if (cleared) p.insertAdjacentHTML?.("beforeend", `<svg width="96" height="112" viewBox="0 0 96 112" aria-hidden="true" style="position:absolute;left:0;top:0"><path d="M10 8 L86 100 M86 10 L10 98" stroke="${CRT.red}" stroke-width="4" stroke-linecap="round" opacity=".85"/></svg>`);
  return p;
}

// The subject's intake signature, small, in blue ink (strokes are in the 252x92 signature box).
function signature(strokes) {
  const d = strokes.map((s) => "M" + s.map((pt) => pt[0] + " " + pt[1]).join(" L")).join(" ");
  const box = el("span", "", null, "position:absolute;right:18px;top:20px;width:72px;height:26px;transform:rotate(-4deg)");
  box.innerHTML = `<svg width="72" height="26" viewBox="0 0 252 92" aria-label="Diver signature"><path d="${d}" fill="none" stroke="${CRT.text}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return box;
}

// opts: { subject, signature, discoveries, table, onShare, onBack, onReset, transmit = true, share = defaultShare, rankLine, onClaim }
// rankLine: a promise of { text, top, guest } (ui/board.js resultRankLine) for the daily board's line; absent with the board off.
// The line is re-read once after recheckMs (r.recheck), so a verdict that arrives late still shows.
// onPractice(): a practice dive straight from the debrief (a bordered line under the countdown).
// onBoard(): the daily board's page (polish P3): a BOARD button by TRANSMIT, and the placing line opens it too.
// onClaim(done): a guest's "Claim a name" button; the caller opens the claim sheet and calls done() after a successful claim.
// onName(done): the same for a given name (viral loop V1): "pick your name" renames it once.
// The line that closes the file (cycle 8; Wordle's result card shows the streak and the time to the next puzzle). UI clock only.
// The Clearance receipt (career design §5) from storage.awardDive's answer, or null without one (practice).
// rows: lines that paid, plus DEPTH REACHED always. notes: a new rank title, each feat first met and each suit issued on this dive. bar: the level the dive ends in, filled from..to (0..1); a level-up fills from empty.
export function receiptModel(award) {
  if (!award) return null;
  const { receipt, before, after } = award;
  const pct = (v) => (v.need ? Math.min(1, v.into / v.need) : 1);
  const rows = receipt.lines.filter((l) => l.points > 0 || l.id === "depth").map((l) => (l.id === "streak"
    ? { label: `STREAK · DAY ${l.count}`, count: `+${Math.round(Math.min(POINTS.streakCap, l.count * POINTS.streakDay) * 100)}%`, points: l.points }
    : { label: l.label, count: String(l.count), points: l.points }));
  const levelUp = after.level > before.level;
  const featIds = new Set((award.feats ?? []).map((f) => f.id));
  const issued = SUITS.filter((s) => (s.feat ? featIds.has(s.feat) : s.level > before.level && s.level <= after.level)); // a suit issued on this dive
  const notes = [...(award.rankTitle ? [`TITLE ISSUED · ${award.rankTitle}`] : []), ...(award.feats ?? []).map((f) => `FEAT RECORDED · ${f.title}`),
    ...issued.map((s) => `SUIT ISSUED · ${s.name}`)];
  return { rows, total: receipt.total, levelUp, notes, stamp: levelUp ? `CLEARANCE ${after.level} GRANTED` : null,
    bar: { level: after.level, from: levelUp ? 0 : pct(before), to: pct(after), text: after.need ? `${after.into} / ${after.need}` : `${after.into} over` } };
}

export const RECEIPT_ROW_MS = 110; // between receipt lines as they tick in
// Vey's note on the debrief console (Mathew approved 2026-11-11): friendly, with a second meaning (docs/2026-11-07-world-premise.md).
export const DEBRIEF_NOTE = { loss: "Specimen is still in there. See you tomorrow. — Dr. V", clear: "Closer than anyone has come. Tomorrow, then. — Dr. V" };
// The bay's three keys on ui/scenes/debrief.png, in the mock-up's colours.
const SOCKETS = { transmit: { x: 20, y: 690, w: 96, h: 108, c: "#3CFF6A" }, board: { x: 148, y: 690, w: 74, h: 108, c: "#9A5CFF" }, back: { x: 251, y: 690, w: 75, h: 108, c: "#FF9A2E" } };
const reducedMotion = () => !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
export const REVEAL_SECONDS = 0.6; // between steps of the file when the player doesn't tap
const VERDICT_FIELDS = new Set(["Lab depth", "Outcome"]); // on the first step; every other field folds into the full file
export const nextLine = (days, ms) => `streak ${days} day${days === 1 ? "" : "s"} · next specimen in ${countdownLabel(ms)}`;

// streakDays: the daily streak including today, or null (practice, the come-back-tomorrow view) for no line.
// reveal: false shows the whole file at once (a returning view of a file already read).
export function showResult(root, result, { subject = "0000", signature: sig = null, discoveries = [], table = null, onShare, onBack, onReset, transmit = true, share = defaultShare, streakDays = null, reveal = true, career = null, rankLine = null, onClaim = null, onName = null, onBoard = null, onPractice = null, onWatch = null, onWatchSent = null, recheckMs = 3000, postmortem = null, metBoss = false, anomaly = true, reactions = true, history = [], buzz = () => {}, shake = 1 } = {}) {
  ensureCss();
  const m = reportModel(result, { subject, discoveries, table, metBoss, killer: postmortem?.killer, anomaly, reactions });
  // Two pages in one scene (Mathew's mock-ups, 2026-11-11): the autopsy on the diagnostics terminal, then the debrief console with the buttons.
  const scene = createScene(root, { art: "ui/scenes/autopsy.png", label: "Autopsy report" });
  if (reveal) scene.stage.parentNode?.classList?.add("rp-arrive"); // out of the death beat, the terminal fades up rather than cutting in
  const sheet = el("div", "rp-sheet");
  sheet.style.overflowY = "auto";
  scene.place(sheet, { x: 44, y: 84, w: 332, h: 572 }); // the terminal's screen
  sheet.append(el("div", "", "STATION 4 · CONTAINMENT LAB", `font-family:'Allerta Stencil',monospace;font-size:12px;letter-spacing:.12em;color:${CRT.dim}`), el("div", "", "AUTOPSY REPORT", `margin-top:2px;font-family:'Allerta Stencil',monospace;font-size:24px;letter-spacing:.04em;color:${CRT.green};text-shadow:0 0 8px ${CRT.green}88`));
  const sub = el("div", "", `${m.header.label} · ${m.header.date} · Subject ${m.header.subject}`, `font-size:17px;color:${CRT.dim}`); // the lab's own report says subject (world premise)
  if (sig?.length) sheet.appendChild(signature(sig)); // signed beside the title
  sheet.appendChild(sub);

  // Each step is shown in turn (design 2026-11-04 §4, Balatro's count-up); a tap anywhere on the sheet shows them all.
  const steps = [];
  const step = (name, sound, page = sheet) => { const s = el("div", "rp-step"); s.step = name; s.sound = sound; if (reveal) s.style.display = "none"; steps.push(s); page.appendChild(s); return s; };

  const verdict = step("verdict", () => setTimeout(playStamp, 0)); // after the sheet is in the page, as before
  const top = el("div", "", null, "margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:10px");
  const ink = result.cleared ? CRT.green : CRT.red;
  top.append(el("div", "rp-stamp", m.stamp, `flex:none;padding:2px 8px;border:3px solid ${ink};color:${ink};font-size:22px`), polaroid(m.strain, result.cleared));
  verdict.appendChild(top);
  const fields = el("div", "", null, "margin-top:8px;display:flex;flex-direction:column;gap:2px");
  for (const [k, v] of m.fields.filter(([k]) => VERDICT_FIELDS.has(k))) { const r = el("div", "rp-row", null, "font-size:22px"); r.append(el("span", "", k), el("span", "rp-lead"), el("span", "", v, `color:${CRT.amber}`)); fields.appendChild(r); }
  verdict.appendChild(fields);
  const killer = !result.cleared && postmortem?.killer; // Dead Cells names what killed you (polish P5)
  if (killer) {
    const kl = el("div", "rp-killer", null, `margin-top:6px;display:flex;align-items:center;gap:8px;font-size:17px;color:${CRT.amber}`);
    const pic = el("div", "rp-kpic", null, `flex:none;width:34px;height:34px;border:2px solid #07060F;background:#E8F4EE url(assets/${killer.sprite}) 0 0/auto 100% no-repeat;image-rendering:pixelated`);
    kl.append(pic, el("span", "", `Terminated by ${killer.boss ? m.strain : killer.name} · lab depth ${killer.depth}`));
    verdict.appendChild(kl);
  }

  const layerRow = (l) => el("div", "", `[${l.state === "countered" ? "X" : "  "}] ${l.name} · ${l.state}${l.state === "countered" && l.by.length ? ", " + l.by.join(" + ") : ""}`, "margin-top:2px;white-space:pre");
  if (m.layersOnSheet) m.layers.forEach((l, i) => {
    const s = step("layer", () => playReelTick((i + 1) / m.layers.length, l.state === "countered"));
    if (i === 0) s.appendChild(el("div", "rp-h", "SPECIMEN LAYERS"));
    s.appendChild(layerRow(l));
  });
  if (m.margin) step("lesson").appendChild(el("div", "rp-hand", m.margin, "margin-top:8px;text-align:right;font-size:20px;line-height:1.15;transform:rotate(-2deg)"));

  const build = m.mutations.length || m.reactions.length ? step("build", () => playReelLock(0)) : null;
  if (m.mutations.length) {
    build.appendChild(el("div", "rp-h", `ITEMS LOGGED (${m.mutations.length})`));
    const row = el("div", "", null, "margin-top:5px;display:flex;flex-wrap:wrap;gap:3px");
    m.mutations.forEach((id, i) => {
      const a = getAugment(id); if (!a) return;
      const s = el("div", "rp-sticker", null, `transform:rotate(${[-3, 2, -1, 3, -2][i % 5]}deg);animation-delay:${(i * 0.07).toFixed(2)}s`);
      s.title = a.name;
      s.setAttribute("aria-label", a.name);
      s.appendChild(iconEl(id, a.tier, 1));
      row.appendChild(s);
    });
    build.appendChild(row);
  }

  if (m.reactions.length) {
    build.appendChild(el("div", "rp-h", "REACTIONS OBSERVED"));
    const list = el("div", "", null, "display:flex;flex-wrap:wrap;column-gap:14px;row-gap:8px;margin-top:9px");
    for (const r of m.reactions) {
      const line = el("div", "", null, "position:relative;display:flex;align-items:center;gap:10px");
      const name = el("span", "", r.name, "position:relative;padding:2px 6px");
      line.appendChild(name);
      if (r.newToScience) {
        name.appendChild(el("span", "", null, `position:absolute;left:-6px;right:-6px;top:-5px;bottom:-5px;border:2px solid ${CRT.red};border-radius:50%;transform:rotate(-4deg);pointer-events:none`));
        line.appendChild(el("span", "rp-hand", "new to science!", `font-size:16px;color:${CRT.red};transform:rotate(-3deg)`));
      }
      list.appendChild(line);
    }
    build.appendChild(list);
  }

  // The score tally (score design §3.2, S2): the run's ledger, its total rolling up on nixie tubes, burning on a new personal best.
  const tm = tallyModel(result, history);
  let finishTally = () => {};
  if (tm) {
    const s = step("score");
    s.appendChild(el("div", "rp-h", "SCORE"));
    const t = showTally(s, tm, { reveal, buzz, reduced: reducedMotion(), shake });
    s.appendChild(t.el);
    s.sound = () => { if (!reveal || reducedMotion()) { t.finish(); return; } s.hold = TALLY_ROW_MS * tm.rows.length + TALLY_ROLL_MS + 700; t.play(); };
    finishTally = t.finish;
  }

  const cm = receiptModel(career);
  let clearanceBar = null;
  const receiptTimers = [];
  let finishReceipt = () => {}, receiptDone = false;
  if (cm) { // the dive's Clearance receipt (career design §5): every dive pays out
    const s = step("clearance", () => playReelTick(1, cm.levelUp));
    const box = s.appendChild(el("div", "rp-receipt")); // tighter rows than the report's: the receipt is the last thing on a full sheet
    box.appendChild(el("div", "rp-h", "CLEARANCE RECEIPT"));
    const rowEls = cm.rows.map((r) => { const row = el("div", "rp-row"); row.append(el("span", "", r.label), el("span", "rp-lead"), el("span", "", r.count, "min-width:34px;text-align:right"), el("span", "", String(r.points), "min-width:38px;text-align:right")); box.appendChild(row); return row; });
    const sum = el("div", "rp-row", null, "margin-top:2px;justify-content:flex-end;font-size:16px");
    const totalEl = sum.appendChild(el("span", "rp-total", `+${cm.total}`, `border-top:2px solid ${CRT.amber};min-width:60px;text-align:right`));
    // Balatro's count-up (polish P5): the lines tick in one by one with a rising tick, then the total rolls up.
    s.sound = () => {
      if (!reveal || reducedMotion()) { playReelTick(1, cm.levelUp); return; }
      s.hold = RECEIPT_ROW_MS * rowEls.length + 600;
      rowEls.forEach((r) => { r.style.visibility = "hidden"; });
      totalEl.textContent = "+0";
      rowEls.forEach((r, i) => receiptTimers.push(setTimeout(() => { r.style.visibility = ""; playReelTick((i + 1) / rowEls.length, false); }, RECEIPT_ROW_MS * i)));
      receiptTimers.push(setTimeout(() => { countUp(totalEl, 0, cm.total, { ms: 500, format: (v) => `+${receiptDone ? cm.total : Math.round(v)}` }).then(() => { if (cm.levelUp && !receiptDone) playStamp(); }); }, RECEIPT_ROW_MS * rowEls.length));
    };
    finishReceipt = () => { receiptDone = true; receiptTimers.forEach(clearTimeout); receiptTimers.length = 0; rowEls.forEach((r) => { r.style.visibility = ""; }); totalEl.textContent = `+${cm.total}`; };
    box.appendChild(sum);
    // The level bar lives on the debrief console (the mock-up's CLEARANCE 1 · 87 / 100); it fills when the console comes on.
    clearanceBar = el("div", "", null, "display:flex;flex-direction:column;gap:6px");
    const head = el("div", "rp-row", null, `justify-content:space-between;font-family:'Allerta Stencil',monospace;font-size:17px;letter-spacing:.06em;color:${CRT.text}`);
    head.append(el("span", "rp-level", `CLEARANCE ${cm.bar.level}`), el("span", "", cm.bar.text, "font-family:VT323,monospace;font-size:22px"));
    const track = el("div", "", null, `height:14px;border:2px solid ${CRT.line};padding:2px;--from:${(cm.bar.from * 100).toFixed(1)}%;--to:${(cm.bar.to * 100).toFixed(1)}%`);
    track.appendChild(el("div", "rp-fill", null, `background:${CRT.green};color:${CRT.green}`));
    clearanceBar.append(head, track);
    if (cm.stamp) box.appendChild(el("div", "rp-grant", cm.stamp, `margin:7px auto 4px;width:max-content;padding:1px 8px;border:3px solid ${CRT.green};color:${CRT.green};font-size:15px`));
    if (cm.notes.length) { // side by side where they fit, so three notes don't cost three lines
      const notes = el("div", "rp-notes", null, `color:${CRT.green}`);
      for (const n of cm.notes) notes.appendChild(el("div", "rp-note", n));
      box.appendChild(notes);
    }
  }

  // The result card (daily cut step 6, docs/2026-11-25-daily-cut.md): the page a dive opens on. One screen: how deep and how long, what
  // killed you and the one move that beats it, the build, the board line (and the name prompt), the streak; the bay's TRANSMIT, BOARD, back.
  // Everything else (the typed autopsy, score, Clearance receipt, damage, watch, practice) is the full file, one key away.
  const console_ = el("div", "rp-screen rp-card dl-scroll", null, "left:42px;top:346px;width:314px;height:280px;padding:4px 6px;overflow-y:auto;scrollbar-width:none;font-size:18px;line-height:1.08");
  const fieldOf = (k) => m.fields.find(([f]) => f === k)?.[1];
  const head = el("div", "rp-head", null, "display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;column-gap:6px"); // one line where it fits: the card is 280 px tall and must hold the rank, the name prompt and the streak too
  head.append(el("div", "rp-big", `LAB DEPTH ${fieldOf("Lab depth")}`, `font-family:'Allerta Stencil',monospace;font-size:24px;letter-spacing:.02em;color:${CRT.amber};text-shadow:0 0 8px ${CRT.amber}66`),
    el("div", "rp-time", [fieldOf("Time in water") + " in the water", fieldOf("Endless survived") && `endless ${fieldOf("Endless survived")}`].filter(Boolean).join(" · "), `font-size:15px;white-space:nowrap;color:${CRT.dim}`));
  console_.appendChild(head);
  if (killer) {
    const kl = el("div", "rp-killer", null, `margin-top:6px;display:flex;align-items:center;gap:8px;font-size:17px;color:${CRT.amber}`);
    kl.append(el("div", "rp-kpic", null, `flex:none;width:30px;height:30px;border:2px solid #07060F;background:#E8F4EE url(assets/${killer.sprite}) 0 0/auto 100% no-repeat;image-rendering:pixelated`),
      el("span", "", `Terminated by ${killer.boss ? m.strain : killer.name}`));
    console_.appendChild(kl);
  }
  if (m.margin) console_.appendChild(el("div", "rp-hand", m.margin, "margin-top:4px;font-size:19px;line-height:1.1;transform:rotate(-1deg)"));
  if (m.mutations.length) {
    const row = el("div", "rp-cardbuild", null, "margin-top:4px;display:flex;flex-wrap:wrap;gap:2px");
    for (const id of m.mutations) { const a = getAugment(id); if (!a) continue; const s = el("div", "rp-sticker"); s.setAttribute("aria-label", a.name); s.appendChild(iconEl(id, a.tier, 1)); row.appendChild(s); }
    console_.appendChild(row);
  }
  const close = el("div", "rp-close");
  console_.appendChild(close);
  const keys = el("div", "rp-keys", null, "display:flex;gap:6px;margin-top:4px"); // DIVE AGAIN and FULL FILE share a row
  close.appendChild(keys);
  if (onPractice) { // the first thing a death wants (Spelunky's quick restart, Vampire Survivors' retry): today's seed again on the card itself; the board keeps the first dive
    const again = el("button", "rp-again", "DIVE AGAIN", `display:block;flex:1;min-width:0;min-height:38px;padding:0 2px;white-space:nowrap;border:2px solid ${CRT.green};background:${CRT.green}22;color:${CRT.green};font-family:'Allerta Stencil',monospace;font-size:18px;letter-spacing:.04em`);
    again.appendChild(el("span", "rp-againnote", " \u00b7 unranked", `font-family:VT323,monospace;font-size:15px;letter-spacing:.02em;color:${CRT.dim}`)); // one line: the card is 280 px tall and the rank, the name prompt and FULL FILE sit under it
    again.setAttribute("aria-label", result.practice ? "Dive again, unranked" : "Dive today's run again, unranked. Your first dive stays on the board");
    again.addEventListener("click", onPractice);
    keys.appendChild(again);
  }
  const more = el("div", "rp-more"); // the board's histogram, rival and top line: the full file's
  let alive = true, recheck = null;
  if (rankLine) { // filled in when the board answers; the empty line holds its place, nothing waits on it
    const slot = el("div", "rp-rank", null, `margin-top:4px;min-height:16px;display:flex;align-items:stretch;gap:6px;font-size:18px;line-height:1.1;color:${CRT.text}`);
    close.appendChild(slot);
    Promise.resolve(rankLine).then((r) => {
      if (!alive || !r) return;
      const first = el(onBoard ? "button" : "div", onBoard ? "rp-rankbtn" : "", r.text, onBoard ? `display:block;flex:1;min-width:0;min-height:30px;padding:2px 6px;text-align:left;background:transparent;border:2px solid ${CRT.violet};color:${CRT.violet};font-family:VT323,monospace;font-size:18px;cursor:pointer` : "");
      if (onBoard) { first.setAttribute("aria-label", `${r.text}. Open the daily board`); first.addEventListener("click", onBoard); }
      slot.appendChild(first);
      const hist = histogramEl(r.histogram), rival = rivalEl(r.rival); // score design §3.3 (S3): where today's scores sit, and the one name to beat
      if (hist) more.appendChild(hist);
      if (rival) more.appendChild(rival);
      if (r.recheck) recheck = setTimeout(() => { if (alive) first.textContent = r.recheck(); }, recheckMs);
      if (r.top) more.appendChild(el("div", "", r.top, `color:${CRT.dim}`));
      if ((r.guest && onClaim) || onName) { // a guest claims a name; a given name (Subject_1234, viral loop V1) is swapped once
        const b = el("button", "rp-act", onName ? "pick your name" : "Claim a name", `flex:none;min-height:40px;padding:0 8px;border:2px dashed ${CRT.dim};color:${CRT.text};font-family:VT323,monospace;font-size:18px`);
        b.addEventListener("click", () => (onName ?? onClaim)(() => b.remove()));
        slot.appendChild(b);
      }
    }).catch(() => {});
  }
  let tick = null;
  if (streakDays != null) {
    const next = el("div", "rp-next", nextLine(streakDays, msUntilNextDay(new Date())), `margin-top:4px;font-size:18px;letter-spacing:.04em;color:${CRT.green}`);
    tick = setInterval(() => { next.textContent = nextLine(streakDays, msUntilNextDay(new Date())); }, 30000);
    close.appendChild(next);
  }
  // The full file's last step: Clearance, Vey's note, the board's spread, practice, watch, then the folded rest.
  const tail = step("tail");
  if (clearanceBar) tail.appendChild(clearanceBar);
  tail.appendChild(el("div", "rp-vey", result.cleared ? DEBRIEF_NOTE.clear : DEBRIEF_NOTE.loss, `margin-top:10px;padding:6px 10px;border:2px solid ${CRT.line};border-style:none solid;font-size:20px;line-height:1.1;color:${CRT.text}`));
  tail.appendChild(more);
  if (onPractice) { // the daily is spent, the practice tank is not: one tap from the debrief (Spelunky 2 and Slay the Spire both leave a run open beside the daily)
    // Viral loop V2: the daily's own seed again, unranked (Spelunky's daily leaves you itching to retry; here you can, once it counts for nothing).
    const again = el("button", "rp-practice", result.practice ? "dive again \u203a" : "dive today again \u00b7 unranked \u203a", `display:block;width:100%;min-height:34px;margin-top:8px;padding:2px 6px;text-align:left;background:transparent;border:2px solid ${CRT.green};color:${CRT.green};font-family:VT323,monospace;font-size:19px;letter-spacing:.04em;cursor:pointer`);
    again.setAttribute("aria-label", result.practice ? "Dive again, unranked" : "Dive today's run again. It does not count");
    again.addEventListener("click", onPractice);
    tail.appendChild(again);
  }
  // Viral loop V3: watch your own dive back, and the run a friend sent you, which waited for this dive (Spelunky's daily: compare runs).
  for (const [go, label, aria] of [[onWatchSent, "watch the run you were sent \u203a", "Watch the run you were sent"], [onWatch, "watch your dive \u203a", "Watch your dive back"]]) {
    if (!go) continue;
    const b = el("button", "rp-watch", label, `display:block;width:100%;min-height:34px;margin-top:8px;padding:2px 6px;text-align:left;background:transparent;border:2px solid ${CRT.violet};color:${CRT.violet};font-family:VT323,monospace;font-size:19px;letter-spacing:.04em;cursor:pointer`);
    b.setAttribute("aria-label", aria);
    b.addEventListener("click", go);
    tail.appendChild(b);
  }

  // The full file: everything for the expert, folded so a newcomer never has to read it (quality plan P10).
  const file = el("details", "rp-file", null, "margin-top:8px");
  file.appendChild(el("summary", "", "full file", `cursor:pointer;font-size:17px;letter-spacing:.06em;color:${CRT.dim}`));
  const rest = el("div", "", null, "margin-top:4px;display:flex;flex-direction:column;gap:2px");
  for (const [k, v] of m.fields.filter(([k]) => !VERDICT_FIELDS.has(k))) { const r = el("div", "rp-row"); r.append(el("span", "", k), el("span", "rp-lead"), el("span", "", v)); rest.appendChild(r); }
  file.appendChild(rest);
  if (postmortem?.rows?.length) { // Vampire Survivors' weapon table (polish P5): where the run's damage came from
    file.appendChild(el("div", "rp-h", "DAMAGE BY SOURCE"));
    for (const r of postmortem.rows) {
      const row = el("div", "rp-row rp-dmg", null, "gap:6px;font-size:16px;align-items:center");
      const bar = el("div", "", null, `flex:1;height:7px;border:1.5px solid ${CRT.line}`);
      bar.appendChild(el("div", "", null, `height:100%;width:${(r.share * 100).toFixed(1)}%;background:${CRT.violet}`));
      row.append(el("span", "", r.label, "min-width:112px"), bar, el("span", "", `${Math.round(r.share * 100)}%`, "min-width:34px;text-align:right"));
      file.appendChild(row);
    }
  }
  if (m.anomaly) {
    const a = el("div", "", null, "margin-top:10px;display:flex;align-items:center;gap:12px");
    a.append(el("div", "", `${m.anomaly.name} · ${m.anomaly.cls}`, `flex:none;white-space:nowrap;padding:3px 10px;border:3px double ${CRT.violet};color:${CRT.violet};font-family:'Allerta Stencil',monospace;font-size:17px;letter-spacing:.06em;transform:rotate(-4deg)`));
    const t = el("div", "", null, "font-size:16px;line-height:1.1");
    t.append(`Anomaly class ${m.anomaly.cls}`, el("br"), `rarer than 1 in ${m.anomaly.oneIn.toLocaleString("en-US")} divers`);
    a.appendChild(t);
    file.appendChild(a);
  }
  if (!m.layersOnSheet) { // the layers a newcomer has not yet met: listed here, same text
    file.appendChild(el("div", "rp-h", "SPECIMEN LAYERS"));
    for (const l of m.layers) file.appendChild(layerRow(l));
    if (m.fileLesson) file.appendChild(el("div", "rp-hand", m.fileLesson, "margin-top:6px;font-size:16px;line-height:1.15"));
  }
  file.appendChild(el("div", "rp-hand", m.signoff, "margin-top:10px;font-size:15px;line-height:1.2;transform:rotate(-1deg)"));
  tail.appendChild(file);

  // The button bay: Gemini's three grey arcade keys, lit in the mock-up's colours by a glass layer; a key with nothing to do stays grey.
  const bay = el("div", "", null, "position:absolute;left:0;top:0;width:390px;height:844px;pointer-events:none");
  const acts = { appendChild: (b) => { const k = SOCKETS[b.key]; bay.append(el("div", "rp-glass", null, `position:absolute;left:${k.x}px;top:${k.y}px;width:${k.w}px;height:${k.h}px;background:${k.c};mix-blend-mode:color;box-shadow:0 0 16px ${k.c}88;pointer-events:none`));
    Object.assign(b.style, { left: `${k.x}px`, top: `${k.y}px`, width: `${k.w}px`, height: `${k.h}px`, pointerEvents: "auto" }); bay.appendChild(b); } };
  if (transmit) {
    const tx = el("button", "rp-socket", "SHARE"); tx.key = "transmit";
    tx.setAttribute("aria-label", "Transmit the file (share)");
    bindTransmit(tx, async () => {
      const text = shareText(anomaly ? result : { ...result, anomaly: null }); // the class waits for a first clear here too (V7)
      const outcome = await share(text, result.runId ?? null);
      if (outcome !== "failed" && outcome !== "cancelled" && onShare) onShare(text);
      return outcome;
    });
    acts.appendChild(tx);
  } else if (onPractice) { // an unranked dive has nothing to share: the big left key dives again, so no key sits dead and grey
    const ag = el("button", "rp-socket", "dive again"); ag.key = "transmit";
    ag.setAttribute("aria-label", "Dive again, unranked");
    ag.addEventListener("click", onPractice);
    acts.appendChild(ag);
  }
  if (onBoard) {
    const bd = el("button", "rp-socket", "BOARD"); bd.key = "board";
    bd.setAttribute("aria-label", "Open the daily board");
    bd.addEventListener("click", onBoard);
    acts.appendChild(bd);
  } else if (onPractice) { // no board to open (a practice dive, or the board is off): the middle key never sits dead and grey
    const again = transmit; // the left key already dives again on an unranked dive, so the middle one opens the full file there
    const ag = el("button", "rp-socket", again ? "dive again" : "full file"); ag.key = "board";
    ag.setAttribute("aria-label", again ? "Dive again, unranked" : "Open the full file");
    ag.addEventListener("click", again ? onPractice : () => goAutopsy());
    acts.appendChild(ag);
  }
  if (onBack) {
    const back = el("button", "rp-socket", "back to lab"); back.key = "back";
    back.addEventListener("click", onBack);
    acts.appendChild(back);
  }
  if (onReset) {
    const reset = el("button", "rp-knob", "Reset run", `left:338px;top:692px;width:54px;height:80px;padding-top:50px;font-family:'IBM Plex Mono',monospace;font-size:11px;line-height:1.05;color:${CRT.dim};pointer-events:auto`); // playtest only: the plate's knob
    reset.addEventListener("click", onReset);
    bay.appendChild(reset);
  }

  let next = 0, timer = null, following = true;
  for (const ev of ["pointerdown", "wheel"]) sheet.addEventListener(ev, () => { following = false; }, { passive: true });
  const showNext = () => {
    const s = steps[next++];
    s.style.display = "";
    if (following) sheet.scrollTo?.({ top: sheet.scrollHeight, behavior: reducedMotion() ? "auto" : "smooth" }); // a long report follows the reveal until the reader takes over
    s.sound?.();
    timer = next < steps.length ? setTimeout(showNext, s.hold ?? REVEAL_SECONDS * 1000) : null; // the receipt holds the file while it counts
    if (!timer) key.className = "rp-key rp-blink";
  };
  const showAll = () => { clearTimeout(timer); timer = null; while (next < steps.length) steps[next++].style.display = ""; finishTally(); finishReceipt(); key.className = "rp-key rp-blink"; };

  // The terminal's scanlines over the report, and its side monitor: the way on to the debrief.
  if (!reducedMotion()) scene.place(el("div", "rp-scan"), { x: 44, y: 84, w: 332, h: 572 });
  const key = el("button", "rp-key", "\u2039 BACK");
  key.setAttribute("aria-label", "Back to the result");
  scene.place(key, { x: 306, y: 702, w: 72, h: 64 });

  // The debrief page: Gemini's two-monitor console over the terminal (the mock-up's DEATH DEBRIEF; FIELD DEBRIEF after a clear).
  const deb = el("div", "rp-debrief");
  deb.style.display = "none";
  const monitor = el("div", "rp-screen", null, "left:48px;top:70px;width:298px;height:174px;padding:8px 10px;text-align:left");
  monitor.append(el("div", "", result.cleared ? "FIELD DEBRIEF" : "DEATH DEBRIEF", `font-family:'Allerta Stencil',monospace;font-size:24px;letter-spacing:.04em;color:${CRT.green};text-shadow:0 0 8px ${CRT.green}88`),
    el("div", "", `${m.header.label} · ${m.header.date} · Diver ${m.header.subject}`, `font-size:17px;color:${CRT.dim}`));
  const stampInk = result.cleared ? CRT.green : CRT.red;
  const row = el("div", "", null, "margin-top:2px;display:flex;align-items:center;justify-content:space-between");
  const snap = polaroid(m.strain, result.cleared);
  row.append(el("div", "rp-stamp", result.cleared ? "STRAIN DESTROYED" : "TERMINATED", `flex:none;padding:2px 8px;border:3px solid ${stampInk};color:${stampInk};font-size:${result.cleared ? 17 : 22}px`), snap);
  snap.style.margin = "-2px 0 -20px 0"; // full size: its handwritten caption stays at the 12 px floor (L5)
  monitor.appendChild(row);
  const reread = el("button", "rp-key rp-filekey", "FULL FILE \u203a", `display:block;flex:${onPractice ? "none" : 1};min-height:38px;padding:2px 6px;border:2px solid ${CRT.line};font-size:18px;white-space:nowrap`);
  reread.setAttribute("aria-label", "Open the full file: the autopsy, score and Clearance");
  keys.appendChild(reread); // beside DIVE AGAIN (alone on the row when there is no retry): everything else is one key away
  deb.append(monitor, console_, bay);
  scene.place(deb, { x: 0, y: 0, w: 390, h: 844 });
  if (!reducedMotion()) deb.appendChild(el("div", "rp-scan", null, "position:absolute;left:48px;top:70px;width:298px;height:174px"));

  let onDebrief = false;
  const goDebrief = () => {
    if (onDebrief) return; onDebrief = true;
    showAll();
    deb.style.display = "";
    if (!reducedMotion()) for (const e of [monitor, console_]) { const keep = e === console_ ? " rp-card dl-scroll" : ""; e.className = "rp-screen" + keep; void e.offsetWidth; e.className = "rp-screen rp-crt-on" + keep; } // the CRTs power on
  };
  let opened = false;
  const goAutopsy = () => { // the full file: typed out step by step the first time (a tap finishes it), whole after that
    onDebrief = false; deb.style.display = "none";
    if (opened) return; opened = true;
    if (reveal) { next = 0; for (const s of steps) s.style.display = "none"; showNext(); }
  };
  key.addEventListener("click", goDebrief);
  reread.addEventListener("click", goAutopsy);
  if (reveal) sheet.addEventListener("click", () => { if (next < steps.length) showAll(); });
  // The page opens on the card. Only the keys move between the card and the file: a file stays up for as long as it is being read.
  steps[0].sound(); deb.style.display = "";
  if (!reducedMotion()) for (const e of [monitor, console_]) { const keep = e === console_ ? " rp-card dl-scroll" : ""; e.className = "rp-screen" + keep; void e.offsetWidth; e.className = "rp-screen rp-crt-on" + keep; }
  onDebrief = true;
  return { destroy: () => { alive = false; clearTimeout(recheck); clearInterval(tick); clearTimeout(timer); receiptTimers.forEach(clearTimeout); scene.destroy(); } };
}

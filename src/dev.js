// Dev kit (?dev, localhost only; wired in main.js): preview builds and art without spending the daily attempt.
// devBuild(preset) is pure; showDevKit(root, { game, sync, startLoop }) builds a terminal-styled drawer and drives the live game and world.
import { AUGMENTS } from "./augments.js";
import { ensureStyle, h } from "./ui/lab.js";
import { startTier, startEndless, refreshStats } from "./world.js";
import { landPod, endlessPod } from "./pods.js";
import { podOffers } from "./offers.js";
import { CHALLENGE_TYPES, CHALLENGE_DEFS, challengeSchedule, startChallenge } from "./challenges.js";
import { applyDamage } from "./combat.js";
import { BOSS_LAYERS, setBossOverride } from "./bosses.js";
import { WEAPONS, WEAPON_NAMES } from "./shots.js";
import { STRAIN_NAMES } from "./ui/result.js";

export const DEV_PRESETS = ["Empty", "Stage 1", "Stage 2", "Stage 3", "All mythics L3"];
// Spread over every body slot (helmet, armR, back, legs, armL, aura), so hero pieces show on several parts. Stage N = the first 3 / 5 / 8.
const SPREAD = ["chain-gang-grin", "boing-bullets", "rage-juice", "fizzy-legs", "desperado-dose", "bloodlust-meter", "needle-nose", "daisy-zapper"];
const COUNT = { "Stage 1": 3, "Stage 2": 5, "Stage 3": 8 };

export function devBuild(preset) {
  if (preset === "All mythics L3") return new Map(AUGMENTS.filter((a) => a.tier === "mythic").map((a) => [a.id, 3]));
  return new Map(SPREAD.slice(0, COUNT[preset] ?? 0).map((id) => [id, 1]));
}

export function setGod(world, on) {
  world.bonusMaxHp = on ? 1e9 : 0;
  if (on) world.player.hp = 1e9; // refreshStats clamps hp to maxHp next frame
}

// The Play button: release the run, jump to the start tier (9 = endless, as after a real final clear), optionally god mode.
// boss / weapon (optional) replace the day's; the rest of the seed stays the day's.
export function devStart(game, { build, tier = 1, god = false, boss = null, weapon = null }) {
  setBossOverride(boss);
  if (weapon) game.day.weapon = weapon;
  game.dive();
  game.release(null);
  const w = game.world;
  if (!w) return null;
  for (const [id, lvl] of build) w.owned.set(id, lvl);
  refreshStats(w); w.player.hp = w.player.maxHp;
  if (tier === 9) { w.bossesBeaten = 1; w.clearTime = w.runTime; startEndless(w); game.state = "endless"; }
  else if (tier > 1) startTier(w, tier);
  if (god) setGod(w, true);
  return w;
}

const pt = (x, y) => ({ x, y });
const FALLBACK = {
  holdZone: { zone: { ...pt(180, 320), r: CHALLENGE_DEFS.holdZone.r } },
  hunt: { edge: 0, along: 0.5 },
  collector: { canisters: [pt(80, 160), pt(280, 160), pt(80, 480), pt(280, 480)] },
  elite: { kind: "runner", edge: 0, along: 0.5 },
  keepAway: { waypoints: [pt(100, 200), pt(260, 320), pt(120, 460)] },
};

function challengeSpec(world, type) {
  const found = [...world.challenges.flat(), ...challengeSchedule(world.day.seedKey).flat()].find((s) => s?.type === type);
  return { ...(found ?? { reward: "heal", at: 0, ...FALLBACK[type] }), type, tier: world.tier };
}

const CSS = `
.dl-devbtn{position:fixed;bottom:calc(6px + env(safe-area-inset-bottom));left:6px;z-index:60;pointer-events:auto;font:700 11px system-ui,sans-serif;padding:4px 8px;border-radius:6px;cursor:pointer;
  background:#0E0C26;color:#C9B8FF;border:1px solid #C9B8FF88}
.dl.dl-dev{position:fixed;inset:auto 0 0 0;z-index:59;max-height:58vh;overflow-y:auto;overflow-x:hidden;padding-top:6px;animation:none;font-size:12px}
.dl-dev[hidden]{display:none}
.dl-dev .row{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.dl-dev .dl-btn{min-width:0;min-height:30px;padding:5px 8px;font-size:12px;margin:0}
.dl-dev select,.dl-dev label{font:12px system-ui,sans-serif;color:var(--fg)}
.dl-dev select{background:var(--panel);border:1px solid var(--dim);border-radius:4px;padding:2px}
.dl-dev .pick{max-height:150px;overflow-y:auto;border:1px solid var(--dim);border-radius:4px;padding:2px 4px}
.dl-dev .pick div{display:flex;justify-content:space-between;align-items:center;gap:6px}
.dl-dev .pick span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`;

// onReset (optional) adds a "Reset run" button that forgets today's attempt and reloads.
export function showDevKit(root, { game, sync, startLoop, onReset, toggleMeter }) {
  ensureStyle();
  const st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);
  const world = () => game.world;
  const sel = (opts, val) => {
    const s = h("select");
    for (const [v, t] of opts) { const o = h("option", "", t); o.value = v; s.appendChild(o); }
    s.value = val;
    return s;
  };
  const btn = (label, fn) => { const b = h("button", "dl-btn", label); b.onclick = fn; return b; };
  const row = (...kids) => { const r = h("div", "row"); r.append(...kids); return r; };
  const note = h("div", "dl-hint", "");
  note.style.whiteSpace = "pre-wrap";
  const say = (t) => { note.textContent = t; };
  const live = (fn) => () => (world() ? (fn(world()), say("")) : say("Press Play first"));

  const levels = new Map();
  const pick = h("div", "pick");
  for (const a of AUGMENTS) {
    const s = sel([0, 1, 2, 3].map((n) => [n, "L" + n]), "0");
    s.onchange = push;
    levels.set(a.id, s);
    const r = h("div");
    r.append(h("span", "", `${a.name} (${a.tier[0]})`), s);
    pick.appendChild(r);
  }
  function build() {
    return new Map([...levels].filter(([, s]) => +s.value > 0).map(([id, s]) => [id, +s.value]));
  }
  function push() { // a live run shares game.owned with the world, so editing it in place changes the build immediately
    if (!game.owned) return;
    game.owned.clear();
    for (const [id, l] of build()) game.owned.set(id, l);
  }
  function preset(name) {
    const b = devBuild(name);
    for (const [id, s] of levels) s.value = String(b.get(id) ?? 0);
    push();
  }

  const tier = sel([...Array(8).keys()].map((i) => [i + 1, String(i + 1)]).concat([[9, "Endless"]]), "1");
  const type = sel(CHALLENGE_TYPES.map((t) => [t, CHALLENGE_DEFS[t].label]), CHALLENGE_TYPES[0]);
  const boss = sel([["", "Day's boss"], ...Object.keys(BOSS_LAYERS).map((id) => [id, STRAIN_NAMES[id]])], "");
  const gun = sel([["", "Day's gun"], ...Object.keys(WEAPONS).map((id) => [id, WEAPON_NAMES[id]])], "");
  const god = h("input");
  god.type = "checkbox";
  god.onchange = () => { if (world()) setGod(world(), god.checked); };
  const play = btn("Play", () => {
    if (game.state !== "lab" && game.state !== "briefing") return say(onReset ? "Already playing: Reset run first" : "Already playing");
    devStart(game, { build: build(), tier: +tier.value, god: god.checked, boss: boss.value || null, weapon: gun.value || null });
    sync();
    startLoop();
    say("");
  });

  const drawer = h("div", "dl dl-dev");
  drawer.hidden = true;
  drawer.append(
    h("div", "dl-hd", onReset ? "DEV KIT" : "DEV KIT (nothing is saved)"),
    row(...(onReset ? [btn("Reset run", onReset)] : []), ...(toggleMeter ? [btn("Frame meter", (e) => { e.target.textContent = toggleMeter() ? "Frame meter: on" : "Frame meter"; })] : [])),
    row(...DEV_PRESETS.map((p) => btn(p, () => preset(p)))),
    pick,
    row(h("label", "", "Boss "), boss, h("label", "", " Gun "), gun),
    row(h("label", "", "Start tier "), tier, h("label", "", " God "), god, play),
    row(
      btn("Spawn pod", live((w) => {
        const spec = { ...(w.pods.flat()[0] ?? endlessPod(w.day.seedKey, w.tier)), tier: w.tier };
        landPod(w, spec, podOffers(w.day, w.picks, w.tier, 0, w.owned));
        w.podNext = w.podSpecs.length; // the tier's natural pods must not replace it
      })),
      btn("Kill all", live((w) => { for (const e of [...w.enemies]) applyDamage(w, e, 1e12, { source: "augment" }); })),
      btn("Shot spec", () => { note.textContent = world() ? JSON.stringify(world().shotSpec, null, 2) : "Press Play first"; }),
    ),
    row(type, btn("Start challenge", live((w) => { w.vip = null; startChallenge(w, challengeSpec(w, type.value)); }))),
    note,
  );
  const toggle = h("button", "dl-devbtn", "DEV");
  toggle.onclick = () => { drawer.hidden = !drawer.hidden; };
  root.append(toggle, drawer);
  return { destroy: () => { toggle.remove(); drawer.remove(); st.remove(); } };
}

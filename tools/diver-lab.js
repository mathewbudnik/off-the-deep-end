// Diver lab (docs/2026-11-08-art-brief-diver-8dir.md M-10): steer a test diver on an empty deck to judge the body's facing,
// turns and run on a phone before any gameplay. Left thumb swims, right tap dashes (the game's own input). The aim target
// orbits the diver, follows the swim, or sits where you last tapped. Nothing here touches the sim's rules.
import { loadAssets, getSheet } from "../src/render/assets.js";
import { drawHero, heroFacing } from "../src/render/hero.js";
import { createInput } from "../src/input.js";
import { createWorld } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { WEAPONS, WEAPON_IDS } from "../src/shots.js";
import { PALETTE } from "../src/render/palette.js";

const SPEED = 140, DASH = 0.18, DASH_SPEED = 3.2, VIEW_W = 180; // world units, as in play
const cv = document.getElementById("cv"), ctx = cv.getContext("2d"), hud = document.getElementById("hud"), bar = document.getElementById("bar");
const day = buildDay("2026-10-24");
const w = createWorld(day, new Map(), rngFor(day.seedKey, "diver-lab"));
w.enemies = []; w.cue = null; w.state = "fight"; w.t = 0;
const p = w.player;
const state = { aim: "orbit", gun: 0, firing: true, target: { x: p.x + 60, y: p.y }, slow: false };
const readInput = createInput(cv);
// ?review shows sheets that are waiting for approval too, so new art can be judged here before it reaches the game.
const review = new URLSearchParams(location.search).has("review");

function button(label, on, fn) {
  const b = document.createElement("button");
  b.textContent = label; b.className = on ? "on" : "";
  b.addEventListener("pointerdown", (e) => { e.stopPropagation(); fn(b); });
  bar.appendChild(b); return b;
}
const aims = ["orbit", "swim", "tap"].map((m) => button(`aim: ${m}`, state.aim === m, () => { state.aim = m; aims.forEach((x) => x.className = x.textContent === `aim: ${m}` ? "on" : ""); }));
button(`gun: ${WEAPON_IDS[0]}`, false, (b) => { state.gun = (state.gun + 1) % WEAPON_IDS.length; b.textContent = `gun: ${WEAPON_IDS[state.gun]}`; });
button("fire", true, (b) => { state.firing = !state.firing; b.className = state.firing ? "on" : ""; });
button("slow-mo", false, (b) => { state.slow = !state.slow; b.className = state.slow ? "on" : ""; });
cv.addEventListener("pointerdown", (e) => { if (state.aim === "tap") state.target = toWorld(e.clientX, e.clientY); });

let scale = 2, cam = { x: p.x, y: p.y };
function resize() { const d = devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; scale = (cv.width / VIEW_W); }
addEventListener("resize", resize); resize();
const toWorld = (sx, sy) => { const d = devicePixelRatio || 1; return { x: cam.x + (sx * d - cv.width / 2) / scale, y: cam.y + (sy * d - cv.height / 2) / scale }; };

function step(dt) {
  w.t += dt;
  const input = readInput();
  const len = Math.hypot(input.mx, input.my);
  p.moving = len > 0;
  if (len > 0) w.moveFacing = [input.mx / len, input.my / len];
  if (input.dash && w.dashLeft <= 0) w.dashLeft = DASH;
  const dashing = w.dashLeft > 0;
  const k = SPEED * dt * (dashing ? DASH_SPEED : 1);
  const [dx, dy] = dashing ? w.moveFacing : [input.mx, input.my];
  if (dashing || len > 0) { p.x += dx * k; p.y += dy * k; }
  w.dashLeft = Math.max(0, w.dashLeft - dt);
  if (state.aim === "orbit") state.target = { x: p.x + Math.cos(w.t * 1.1) * 70, y: p.y + Math.sin(w.t * 1.1) * 70 };
  if (state.aim === "swim") state.target = { x: p.x + w.moveFacing[0] * 70, y: p.y + w.moveFacing[1] * 70 };
  const tx = state.target.x - p.x, ty = state.target.y - p.y, td = Math.hypot(tx, ty) || 1;
  w.facing = [tx / td, ty / td];
  p.backpedaling = p.moving && w.moveFacing[0] * w.facing[0] + w.moveFacing[1] * w.facing[1] < 0;
  w.weapon = WEAPON_IDS[state.gun];
  w.shotSpec = WEAPONS[w.weapon];
  if (state.firing && w.t - (w.lastShotT ?? -1) > 0.3) { w.shotN = (w.shotN || 0) + 1; w.lastShotT = w.t; }
  cam.x += (p.x - cam.x) * Math.min(1, dt * 16); cam.y += (p.y - cam.y) * Math.min(1, dt * 16);
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PALETTE.world.abyss; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(scale, 0, 0, scale, cv.width / 2 - cam.x * scale, cv.height / 2 - cam.y * scale);
  ctx.strokeStyle = PALETTE.world.edge; ctx.lineWidth = 1 / scale; ctx.globalAlpha = 0.5; // a deck grid so motion reads
  for (let x = Math.floor((cam.x - 200) / 20) * 20; x < cam.x + 200; x += 20) { ctx.beginPath(); ctx.moveTo(x, cam.y - 400); ctx.lineTo(x, cam.y + 400); ctx.stroke(); }
  for (let y = Math.floor((cam.y - 400) / 20) * 20; y < cam.y + 400; y += 20) { ctx.beginPath(); ctx.moveTo(cam.x - 200, y); ctx.lineTo(cam.x + 200, y); ctx.stroke(); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.danger; ctx.beginPath(); ctx.arc(state.target.x, state.target.y, 4, 0, Math.PI * 2); ctx.fill(); // the aim target
  drawHero(ctx, w);
  const f = heroFacing(w);
  const list = (a, ok) => ["s", "se", "e", "ne", "n"].filter((d) => { const s = getSheet(`hero/diver_${d}_${a}`); return s && !!s.approved === ok; }).join(",") || "-";
  const drawn = ["idle", "run", "dash", "hit"].map((a) => `${a}: ${list(a, true)} (awaiting review: ${list(a, false)})`).join("<br>");
  hud.innerHTML = `octant <b>${f.octant}</b> &rarr; sheet ${f.dir}${f.flip ? " (mirrored)" : ""}<br>${p.moving ? (p.backpedaling ? "backpedal" : "run") : "idle"} &middot; gun ${w.weapon}<br>approved sheets in play:<br>${drawn}${review ? "<br><i>preview: showing unapproved sheets</i>" : ""}`;
}

let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000) * (state.slow ? 0.25 : 1); last = now;
  step(dt); draw();
  requestAnimationFrame(tick);
}
loadAssets().then(() => {
  if (review) for (const d of ["s", "se", "e", "ne", "n"]) for (const a of ["idle", "run", "dash", "hit"]) { const s = getSheet(`hero/diver_${d}_${a}`); if (s) s.approved = true; }
  requestAnimationFrame(tick);
});

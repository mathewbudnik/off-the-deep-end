// sound-test.html: hear every recipe through the helmet's chain, and measure them offline. Silent until a click.
import { createChain } from "./chain.js";
import { createRenderer } from "./render.js";
import { RECIPES } from "./recipes.js";
import { SFX_GAIN } from "../audio.js";
import { measureRecipe } from "./measure.js";
import { loadTextures } from "./textures.js";

const $ = (s) => document.querySelector(s);
const KILL_TYPES = ["swarmer", "spitter", "puffer", "eel", "boss"];
let ctx = null, out = null, chain = null, renderer = null, rapidTimer = null, textures = {};
const useTextures = () => ($("#tex").checked ? textures : {});

function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = SFX_GAIN * Number($("#vol").value);
    out.connect(ctx.destination);
    chain = createChain(ctx, out, null);
    renderer = createRenderer(ctx, chain);
    loadTextures(ctx).then((t) => { textures = t; renderer.textures = useTextures(); $("#texCount").textContent = Object.keys(t).length; });
  }
  ctx.resume();
  return ctx;
}
const optsFor = (name) => (name === "kill" ? { type: $("#type").value } : name === "boom" ? { size: Number($("#size").value) } : {});
function play(name) {
  audio();
  renderer.play(RECIPES[name](optsFor(name), Math.random));
  $("#voices").textContent = renderer.active;
}

function buttons() {
  const box = $("#sounds");
  for (const name of Object.keys(RECIPES)) {
    const b = document.createElement("button");
    b.textContent = name;
    b.onclick = () => {
      clearInterval(rapidTimer);
      play(name);
      if ($("#rapid").checked) rapidTimer = setInterval(() => play(name), 1000 / 14);
    };
    box.append(b);
  }
  for (const t of KILL_TYPES) $("#type").append(new Option(t, t));
  $("#stop").onclick = () => clearInterval(rapidTimer);
  $("#vol").oninput = () => { if (out) out.gain.value = SFX_GAIN * Number($("#vol").value); };
  $("#muffle").oninput = () => { audio(); chain.setMuffle(Number($("#muffle").value), 0.2); $("#muffleVal").textContent = $("#muffle").value; };
  $("#measure").onclick = measureAll;
  $("#tex").onchange = () => { if (renderer) renderer.textures = useTextures(); };
}

// Every recipe (and every kill type) alone and at 14 per second; the table the plan's thresholds read from.
export async function measureAll() {
  if (!Object.keys(textures).length) textures = await loadTextures(new OfflineAudioContext(1, 1, 44100)); // measuring needs no tap
  const rows = [], tex = useTextures();
  const cases = Object.keys(RECIPES).flatMap((name) => (name === "kill" ? KILL_TYPES.map((type) => [name, { type }]) : [[name, {}]]));
  for (const [name, opts] of cases) {
    const one = await measureRecipe(name, opts, { textures: tex }), rapid = await measureRecipe(name, opts, { rapid: 14, textures: tex });
    rows.push({ name: opts.type ? `${name}:${opts.type}` : name, peak: one.peak, rapidPeak: rapid.peak, rms: one.rms, low: one.lowShare, phone: one.phoneShare, high: one.highShare });
  }
  const f = (x) => x.toFixed(3), pct = (x) => `${Math.round(x * 100)}%`;
  $("#table").innerHTML = "<tr><th>sound</th><th>peak</th><th>peak at 14/s</th><th>loudness</th><th>&lt;150 Hz</th><th>phone band</th><th>&gt;2 kHz</th></tr>"
    + rows.map((r) => `<tr><td>${r.name}</td><td>${f(r.peak)}</td><td>${f(r.rapidPeak)}</td><td>${f(r.rms)}</td><td>${pct(r.low)}</td><td>${pct(r.phone)}</td><td>${pct(r.high)}</td></tr>`).join("");
  window.__measure = rows;
  return rows;
}

buttons();

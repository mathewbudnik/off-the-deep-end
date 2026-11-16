// The share card: a thermal-printed specimen label taped onto a spotlit background, drawn on a canvas at 1080x1350
// (docs/mockups/2026-10-28-lab-screens/boards/ShareCard.dc.html at 2x). No build, item, reaction or boss-counter names.
//   cardModel(result, { subject, table }) -> model (pure, tested)
//   shareCard(result, opts) -> "shared" | "copied" | "downloaded" | "cancelled" | "failed"
import { labDepth } from "../depth.js";
import { AUGMENT_ELEMENT_MAP, ELEMENTS } from "../elements.js";
import { foundByPct } from "../rarity.js";
import { ELEMENT_COLOUR } from "../render/palette.js";
import { WEAPON_NAMES } from "../shots.js";
import { FINAL_TIER } from "../waves.js";
import { heroPortrait } from "../render/hero.js";
import { formatTime } from "./lab.js";
import { defaultShare, shareText, withLink } from "./result.js";
export { bindTransmit } from "./transmit.js";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const ROMAN = ["I", "II", "III", "IV", "V"];
const INKC = "#1A1626", PAPERC = "#F2EFE6", RED = "#C0283E", GREEN = "#2F7A4E";

export function cardModel(result, { subject, table = null, title = null }) { // title: the worn career title, shown beside the subject number
  const st = result.stats ?? {};
  const [y, m, d] = result.key.split("-");
  const dive = String(result.dive ?? 0).padStart(3, "0");
  const reached = Math.min(result.tierReached ?? 1, FINAL_TIER);
  const log = Array.from({ length: FINAL_TIER }, (_, i) =>
    result.cleared || i < reached - 1 ? "clear" : i === reached - 1 ? "died" : "none");
  const a = result.anomaly;
  const ids = result.reactionIds ?? [];
  const els = [...new Set(result.build.map((id) => AUGMENT_ELEMENT_MAP[id]).filter((el) => el && el !== ELEMENTS.KINETIC))];
  return {
    dive, date: `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`, subject, who: title ? `DIVER ${subject} · ${title}` : `DIVER ${subject}`,
    cls: a ? `${a.name.toUpperCase()} ${ROMAN[a.cls - 1]}` : null, oneIn: a?.oneIn ?? null,
    serial: `SPEC-${dive}-${subject}${a ? "-" + ROMAN[a.cls - 1] : ""}`,
    stamp: result.cleared ? "NEUTRALISED" : "TERMINATED",
    outcome: result.cleared && !result.endless ? "Specimen down" : `Lab depth ${labDepth(result)}`,
    layers: `${result.layersBroken ?? (result.cleared ? 3 : 0)} of 3`,
    time: formatTime(st.time ?? result.clearTime ?? 0),
    gun: (WEAPON_NAMES[st.weapon] ?? WEAPON_NAMES.pistol)[0] + (WEAPON_NAMES[st.weapon] ?? WEAPON_NAMES.pistol).slice(1).toLowerCase(),
    log, finds: ids.length, newFinds: table ? ids.filter((id) => foundByPct(id, table) < 5).length : 0,
    weapon: st.weapon ?? "pistol", // for the photo: the diver as drawn in the fight, holding the run's gun
    glow: (els.length ? els : ["nanites"]).slice(0, 2).map((el) => ELEMENT_COLOUR[el]), // the build's colours, never its names
  };
}

// A deterministic barcode from the serial (same label, same bars).
function bars(serial) {
  const out = [];
  let x = 0, h = 7;
  for (const ch of serial.repeat(3)) { h = (h * 31 + ch.charCodeAt(0)) % 997; const w = 1 + (h % 3); out.push([x, w]); x += w + 1 + ((h >> 2) % 3); if (x > 296) break; }
  return out;
}

function tinted(img, colour) {
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = colour;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

// Draws in the board's 540x675 design pixels; the caller scales the context (x2 for 1080x1350).
// backdrop: Gemini's spotlit examination table (assets/ui/share/backdrop.png, 2026-11-12), else a teal spotlight gradient.
export function drawShareCard(ctx, m, { silhouette, backdrop } = {}) {
  if (backdrop) { ctx.imageSmoothingEnabled = false; ctx.drawImage(backdrop, 0, 0, 540, 675); }
  else {
    const bg = ctx.createRadialGradient(270, 270, 10, 270, 300, 420);
    bg.addColorStop(0, "#2E5A56"); bg.addColorStop(0.5, "#12302E"); bg.addColorStop(1, "#07060F");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 540, 675);
  }
  ctx.save();
  ctx.translate(270, 338); ctx.rotate((-2 * Math.PI) / 180); ctx.translate(-206, -298); // the label: 412x596, centred
  ctx.fillStyle = "#07060F66"; ctx.fillRect(0, 10, 412, 596);
  // perforated top and bottom edges
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) ctx.lineTo((i / 40) * 412, i % 2 ? 0 : 7);
  for (let i = 40; i >= 0; i--) ctx.lineTo((i / 40) * 412, 596 - (i % 2 ? 0 : 7));
  ctx.closePath(); ctx.fillStyle = PAPERC; ctx.fill();
  ctx.fillStyle = "#12302E"; ctx.beginPath(); ctx.arc(206, 21, 7, 0, Math.PI * 2); ctx.fill(); // hole punch
  const L = 26, R = 386, W = R - L;
  const text = (s, x, y, font, colour = INKC, align = "left") => { ctx.font = font; ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = "alphabetic"; ctx.fillText(s, x, y); };
  const VT = (px) => `${px}px VT323, monospace`, ST = (px) => `${px}px "Allerta Stencil", monospace`;
  // vertical serial
  ctx.save(); ctx.translate(404, 190); ctx.rotate(Math.PI / 2); text(m.serial.split("").join(" "), 0, 0, VT(15), "#1A162680"); ctx.restore();

  ctx.fillStyle = INKC; ctx.fillRect(L, 40, W, 42);
  text("DAILY LAB", L + 12, 71, ST(26), PAPERC); text(`#${m.dive}`, R - 12, 72, VT(30), PAPERC, "right");
  text("SPECIMEN LABEL · STATION 4", L, 104, VT(19)); text(m.date, R, 104, VT(19), INKC, "right");
  ctx.fillRect(L, 109, W, 2);
  let y = 136;
  if (m.cls) {
    text(`${m.who} CLASSIFIED AS`, L, y, VT(21)); y += 44;
    text(m.cls, L, y, ST(46)); y += 26;
    text(`rarer than 1 in ${m.oneIn.toLocaleString("en-US")} divers`, L, y, VT(23)); y += 16;
  } else {
    text(m.who, L, y, VT(21)); y += 44;
    text(m.stamp === "NEUTRALISED" ? "SPECIMEN DOWN" : "ON FILE", L, y, ST(40)); y += 26;
  }
  // photo box with the silhouette edged in the build's colours, and the outcome stamp on the photo
  const py = y + 8;
  ctx.fillStyle = "#E4E0D3"; ctx.fillRect(L, py, 136, 166); ctx.strokeStyle = INKC; ctx.lineWidth = 2; ctx.strokeRect(L + 1, py + 1, 134, 164);
  if (silhouette) {
    ctx.imageSmoothingEnabled = false;
    const k = Math.min(112 / silhouette.width, 132 / silhouette.height); // fitted, never stretched
    const sw = silhouette.width * k, sh = silhouette.height * k, sx = L + 12 + (112 - sw) / 2, sy = py + 166 - 10 - sh;
    ctx.drawImage(tinted(silhouette, m.glow[0]), sx + 3, sy, sw, sh);
    ctx.drawImage(tinted(silhouette, m.glow[1] ?? m.glow[0]), sx - 3, sy, sw, sh);
    ctx.drawImage(silhouette, sx, sy, sw, sh);
  }
  ctx.save(); ctx.translate(L + 10, py + 166 - 30); ctx.rotate((-14 * Math.PI) / 180);
  const ink = m.stamp === "NEUTRALISED" ? GREEN : RED;
  ctx.font = ST(16); const sw = ctx.measureText(m.stamp).width + 14;
  ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.strokeRect(0, -18, sw, 24); text(m.stamp, 7, 0, ST(16), ink);
  ctx.restore();
  const fx = L + 152;
  [["OUTCOME", m.outcome], ["BOSS LAYERS", `${m.layers} broken`], ["TIME IN WATER", m.time], ["ISSUED", m.gun]].forEach(([k, v], i) => {
    const fy = py + 16 + i * 42;
    text(k, fx, fy, VT(16), "#1A1626B3"); text(v, fx, fy + 20, VT(21));
  });
  y = py + 166 + 22;
  text("DIVE LOG", L, y, VT(16), "#1A1626B3"); y += 6;
  const cw = (W - 5 * 5) / (5 + 1.4);
  m.log.forEach((c, i) => {
    const x = L + i * (cw + 5), w = i === 5 ? cw * 1.4 : cw;
    ctx.strokeStyle = INKC; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, 20);
    if (c !== "none") { ctx.fillStyle = INKC; ctx.fillRect(x + 1, y + 1, w - 2, 20); }
    if (c === "died") { ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 5, y + 4); ctx.lineTo(x + w - 5, y + 18); ctx.moveTo(x + w - 5, y + 4); ctx.lineTo(x + 5, y + 18); ctx.stroke(); }
    if (i === 5) text("BOSS", x + w / 2, y + 16, VT(16), c === "none" ? INKC : PAPERC, "center");
    else text(`F${i + 1}`, x, y + 36, VT(14), "#1A1626B3");
  });
  y += 44;
  ctx.setLineDash([6, 4]); ctx.strokeStyle = "#1A162655"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke(); ctx.setLineDash([]);
  y += 24;
  text("DISCOVERIES", L, y, VT(20));
  ctx.font = VT(20); let jx = L + ctx.measureText("DISCOVERIES").width + 10;
  for (let i = 0; i < Math.min(2, m.finds); i++) {
    ctx.fillStyle = INKC; ctx.fillRect(jx + 5, y - 22, 12, 4);
    ctx.fillStyle = i < m.newFinds ? "#FFD166" : "#E4E0D3"; ctx.fillRect(jx + 2, y - 18, 18, 22); ctx.strokeStyle = INKC; ctx.lineWidth = 2; ctx.strokeRect(jx + 2, y - 18, 18, 22);
    ctx.fillStyle = i < m.newFinds ? "#FF8A1A" : INKC; ctx.beginPath(); ctx.arc(jx + 11, y - 7, 4, 0, Math.PI * 2); ctx.fill();
    jx += 28;
  }
  text(m.finds ? `${m.finds} found${m.newFinds ? ` · ${m.newFinds} new to science` : ""}` : "none yet", jx + 4, y, VT(17));
  // barcode and footer flow under the discoveries (never over them), held clear of the perforated edge
  const barTop = Math.min(y + 14, 596 - 24 - 22 - 32);
  ctx.fillStyle = INKC;
  for (const [x, w] of bars(m.serial)) ctx.fillRect(L + (x / 300) * W, barTop, (w / 300) * W, 32);
  text("dailylab.app", L, barTop + 32 + 20, VT(18)); text(`same dive for everyone. beat ${m.subject}.`, R, barTop + 32 + 20, VT(18), INKC, "right");
  ctx.restore();
  tape(ctx);
  return { discoveriesY: y, barTop };
}

// Two strips of tape holding the label to the background.
function tape(ctx) {
  ctx.fillStyle = "#F4F1E8B3";
  for (const [x, yy, rot] of [[84, 26, -12], [368, 22, 10]]) { ctx.save(); ctx.translate(x + 45, yy + 13); ctx.rotate((rot * Math.PI) / 180); ctx.fillRect(-45, -13, 90, 26); ctx.restore(); }
}

const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

export async function renderCardBlob(model) {
  await Promise.all(['26px "Allerta Stencil"', "20px VT323"].map((f) => document.fonts?.load(f).catch(() => null)));
  const c = document.createElement("canvas");
  c.width = 1080; c.height = 1350;
  const ctx = c.getContext("2d");
  ctx.scale(2, 2);
  const [silhouette, backdrop] = await Promise.all([loadImg(heroPortrait(model.weapon) ?? "assets/ui/scenes/silhouette.png"), loadImg("assets/ui/share/backdrop.png")]);
  drawShareCard(ctx, model, { silhouette, backdrop });
  return new Promise((res) => c.toBlob(res, "image/png"));
}

// The image goes through the share sheet when the browser can share files, else the text version is shared or copied;
// if even that fails, the image is downloaded.
export async function shareCard(result, { subject, table = null, title = null, nav = globalThis.navigator, render = renderCardBlob, textShare = defaultShare } = {}) {
  const model = cardModel(result, { subject, table, title });
  const text = shareText(result);
  let blob = null;
  try { blob = await render(model); } catch { blob = null; }
  const file = blob ? new File([blob], `daily-lab-${model.dive}.png`, { type: "image/png" }) : null;
  if (file && nav?.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], text: withLink(text, globalThis.location, result.runId ?? null) }); return "shared"; } catch (err) { if (err?.name === "AbortError") return "cancelled"; }
  }
  const out = await textShare(text, result.runId ?? null);
  if (out !== "failed" || !file) return out;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return "downloaded";
}

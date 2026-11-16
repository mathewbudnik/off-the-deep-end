// Recording the clip (viral loop V4): the replay plays its best moment in real time while each frame is copied into a 720x1280 canvas
// with a title band and a foot line, and MediaRecorder turns that into a video. Browser only (MediaRecorder, captureStream); the layout
// and words are pure (src/clip.js, tested).
//   clipMime() -> a supported video type, or null (then no "save clip" is offered)
//   startClipRecorder(source, { lines, kicker }) -> { frame(), stop() -> Promise<Blob>, canvas, ext }
//   showClipBadge(root) -> { set(secondsLeft), destroy }
//   showClipReady(root, { file, text }, { onClose }) -> { destroy }   "share clip" (a fresh tap: the share sheet needs one) and "save clip"
import { clipLayout, CLIP_W, CLIP_H } from "../clip.js";
import { ensureLabType, CRT } from "./lab-type.css.js";

const TYPES = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"]; // Safari records mp4, Chrome and Firefox webm
export function clipMime() {
  if (typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement === "undefined" || !HTMLCanvasElement.prototype.captureStream) return null;
  return TYPES.find((t) => MediaRecorder.isTypeSupported?.(t)) ?? null;
}

const STENCIL = "'Allerta Stencil', monospace", MONO = "VT323, monospace";
export function startClipRecorder(source, { lines, kicker }) {
  const mime = clipMime();
  const cv = document.createElement("canvas");
  cv.width = CLIP_W; cv.height = CLIP_H;
  const ctx = cv.getContext("2d");
  const L = clipLayout();
  const rec = new MediaRecorder(cv.captureStream(30), { mimeType: mime, videoBitsPerSecond: 4e6 });
  const parts = [];
  rec.ondataavailable = (e) => { if (e.data?.size) parts.push(e.data); };
  const text = (s, x, y, font, color, align = "center") => { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y); };
  const frame = () => {
    ctx.fillStyle = "#07060F";
    ctx.fillRect(0, 0, CLIP_W, CLIP_H);
    const s = L.src(source.width, source.height);
    ctx.imageSmoothingEnabled = false; // pixel art stays crisp
    ctx.drawImage(source, s.sx, s.sy, s.sw, s.sh, L.dst.x, L.dst.y, L.dst.w, L.dst.h);
    ctx.textBaseline = "alphabetic";
    text(lines.top, CLIP_W / 2, 50, `30px ${STENCIL}`, "#F4E04D");
    text(lines.name, CLIP_W / 2, 104, `46px ${STENCIL}`, "#F4F1E8");
    text([lines.line, kicker].filter(Boolean).join(" · "), CLIP_W / 2, 150, `38px ${MONO}`, CRT);
    ctx.fillStyle = CRT; ctx.fillRect(0, L.dst.y - 3, CLIP_W, 3); ctx.fillRect(0, L.foot.y, CLIP_W, 3);
    text(lines.foot, CLIP_W / 2, L.foot.y + 56, `34px ${MONO}`, "#C9D6D2");
  };
  frame();
  rec.start(500);
  const stop = () => new Promise((done) => {
    rec.onstop = () => done(new Blob(parts, { type: mime.split(";")[0] }));
    rec.stop();
  });
  return { frame, stop, canvas: cv, ext: mime.startsWith("video/mp4") ? "mp4" : "webm" };
}

const CSS = `
.cl-badge{white-space:nowrap;position:fixed;left:50%;top:calc(8px + env(safe-area-inset-top));transform:translateX(-50%);z-index:32;padding:4px 10px;background:#07060FE6;border:2px solid #D8263C;color:#FFE8EC;font:16px 'Allerta Stencil',monospace;letter-spacing:.1em;pointer-events:none}
.cl-badge i{display:inline-block;width:10px;height:10px;margin-right:8px;border-radius:50%;background:#D8263C;animation:cl-blink 1s steps(2) infinite}
@keyframes cl-blink{50%{opacity:0}}
@media (prefers-reduced-motion: reduce){.cl-badge i{animation:none}}`;
let styled = false;
function ensureCss() { ensureLabType(); if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

export function showClipBadge(root) {
  ensureCss();
  const b = document.createElement("div");
  b.className = "cl-badge";
  b.setAttribute("role", "status");
  const dot = document.createElement("i"), label = document.createElement("span");
  b.append(dot, label);
  label.textContent = "CLIPPING";
  root.appendChild(b);
  return { set: (s) => { label.textContent = `CLIPPING · 0:${String(Math.max(0, Math.ceil(s))).padStart(2, "0")}`; }, destroy: () => b.remove() };
}

function download(file) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000); // Safari starts the download after click() returns
}

// The watch end card's look (ui/watch.js .wt-card): its CSS is already on the page when a clip is made.
export function showClipReady(root, { file, text }, { onClose, onSent }) { // onSent: the clip was shared or saved (V9 counts it)
  ensureCss();
  const card = document.createElement("div");
  card.className = "wt-card wt-end";
  const h = document.createElement("h3"); h.textContent = "CLIP READY";
  const sub = document.createElement("div"); sub.textContent = `${Math.round(file.size / 1024)} KB · ${file.name}`;
  card.append(h, sub);
  const btn = (label, cls, go) => { const b = document.createElement("button"); b.className = cls; b.textContent = label; b.addEventListener("click", go); return b; };
  const canShare = !!navigator.canShare?.({ files: [file] });
  const save = () => { download(file); onSent?.(); };
  card.appendChild(canShare ? btn("SHARE CLIP", "wt-go", () => navigator.share({ files: [file], text }).then(() => onSent?.(), () => {})) : btn("SAVE CLIP", "wt-go", save));
  const row = document.createElement("div"); row.className = "wt-row";
  if (canShare) row.appendChild(btn("save clip", "wt-btn", save));
  row.appendChild(btn("close", "wt-btn", () => onClose?.()));
  card.appendChild(row);
  root.appendChild(card);
  return { destroy: () => card.remove() };
}

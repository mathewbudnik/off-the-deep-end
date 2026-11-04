// Two fonts: Jersey 10 for display text (titles, buttons, canvas HUD), VT323 for small reading text. They replaced
// Pixelify Sans, whose C, G, 2 and fi read as O, Q, 8 and A on phones (2026-11-01 playtest).
// Plus the comic outline for canvas text. Colours come from PALETTE.
import { PALETTE } from "./palette.js";

export const FONT = '"Jersey 10", ui-monospace, monospace';
export const TEXT_FONT = '"VT323", ui-monospace, monospace'; // self-hosted (lab-type.css.js); needs about 1.35x the old Pixelify px
export const DISPLAY_SCALE = 1.3; // Jersey 10 draws smaller than Pixelify did: callers keep their old px sizes
export const font = (px, weight = 400) => `${weight} ${Math.round(px * DISPLAY_SCALE)}px ${FONT}`;

// Comic text: thick ink outline (miter joins), then the fill. The caller sets font, align and baseline.
export function outlined(ctx, text, x, y, fill, size) {
  ctx.lineJoin = "miter";
  ctx.lineWidth = size < 16 ? 2 : Math.max(3, size / 5); // small text keeps its letter gaps (2026-11-03: hard to read)
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

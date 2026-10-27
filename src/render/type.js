// One pixel font for the whole game, plus the comic outline for canvas text. Colours come from PALETTE.
import { PALETTE } from "./palette.js";

export const FONT = '"Pixelify Sans", ui-monospace, monospace';
export const font = (px, weight = 700) => `${weight} ${px}px ${FONT}`;

// Comic text: thick ink outline (miter joins), then the fill. The caller sets font, align and baseline.
export function outlined(ctx, text, x, y, fill, size) {
  ctx.lineJoin = "miter";
  ctx.lineWidth = Math.max(3, size / 5);
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

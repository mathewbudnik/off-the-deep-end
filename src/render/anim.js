// Sprite animation timing. frameAt maps seconds into an animation to a frame index.
export function frameAt(sheet, t) {
  const f = Math.floor(Math.max(0, t) * (sheet.fps || 1));
  return sheet.loop ? f % sheet.frames : Math.min(f, sheet.frames - 1);
}

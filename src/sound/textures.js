// The recorded texture kit (docs/2026-12-06-sound-direction.md, "Texture kit"): short CC0 clips layered where synthesis
// sounds thin (bubbles, breathing, the hull). Sample voices (blocks.js `sample`) name a clip; until it loads, or if it never
// does, their synth fallback plays, so a missing or slow clip never silences anything.
// TEXTURES lists the clips in audio/tex/ (mono .m4a, at most 1.5 s, peak -1 dBFS). Sources and licences: audio/tex/CREDITS.md.
export const TEXTURES = ["bubbles-small", "bubbles-mid", "bubbles-rush", "breath-in", "breath-out", "breath-strained",
  "creak-1", "creak-2", "groan", "metal-strike", "drip", "hiss"];
export const TEXTURE_DIR = "audio/tex/";

export async function loadTextures(ctx, names = TEXTURES, fetchFn = globalThis.fetch, dir = TEXTURE_DIR) {
  const out = {};
  await Promise.all(names.map(async (name) => {
    try {
      const res = await fetchFn(`${dir}${name}.m4a`);
      if (!res?.ok) return;
      out[name] = await ctx.decodeAudioData(await res.arrayBuffer());
    } catch {} // a clip that fails to arrive or decode leaves its sounds on their synth fallback
  }));
  return out;
}

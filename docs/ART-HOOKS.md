# Art hooks

Every visual the code draws as a **placeholder** (simple circles, rings and lines) has a sheet name here. Add a sprite with that name to `assets/manifest.json`, and the game draws it instead. No code change is needed.

- **Review them live:** run the dev server and open `/preview.html` (the visual review board). It shows every hook in every state, with the placeholder until a sprite exists, and the sprite after.
- **Who owns what:**
  - Mathew and the art agent own `assets/` and the art.
  - Claude owns the code and this list, and only ever draws placeholders.

## How a sprite plugs in

- **Manifest entry:** add `{ "file": "<sheet>.png", "frameW", "frameH", "frames", "anchor": [x, y], "fps" }` to `assets/manifest.json`. The sheet name is the file path without `.png`.
- **Scale:** 2 art px = 1 world unit (`SPRITE_K`).
- **Anchor:** the anchor pixel is placed on the point given below.
- **Frames:** looping sheets animate at `fps`.

## Hooks

| Sheet | What it is | Frame size | Anchor | Frames | Drawn at | States | Placeholder today |
|---|---|---|---|---|---|---|---|
| `vfx/bubble` | Beefcake Gland's bubble around the diver, while it is up (design §12.4) | 104×104 | 52, 52 (centre) | looping, about 4–8 at ~6 fps | 4 world units above the diver's centre | up only. The pop is a ring burst from the effects code, and the regrow meter stays a code-drawn arc. | the art agent's code-drawn bubble (radius 25 world units): sheen, glow, glint and two orbiting pearls |

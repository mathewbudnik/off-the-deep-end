# 36 px east idle trooper, drawn by Claude as a pixel grid (test, 2026-12-05)

Mathew asked for this test. No AI image model was used: every pixel is in `trooper_grid.py` as a character grid, using only the 17-colour palette.

- `trooper36_e_idle.png`: 4 frames, 80×80, feet on y=71. Frames 2–3 lower the upper body 1 px for breathing.
- `trooper36_e_idle_4x.gif`: the idle at 4 fps on the floor colour.
- `showcase_trooper36_{1x,4x}.png`: current `diver_e_idle`, trooper frame 0, trooper frame 1, trooper with the plasma rifle at about the size the game draws a held gun (about half). The rifle is shrunk for the preview only.

| Sprite | Colours | Mint % | Lone px % | Interior black % | Height px |
| --- | --- | --- | --- | --- | --- |
| live `diver_e_idle` | 79 | 16 | 28 | 27 | 58 |
| trooper 36 | 15 | 34 | 12 | 10 | 34 |

Audit:
- **Good:**
  - Clean, on palette, and every suit could recolour it: 34% mint, the most of any version.
  - It reads at a glance: a mint helmet, an orange visor with a glint, a lavender rebreather and tank, and a forward arm with a glove at the grip point.
  - The head is about 30% of the height.
- **Weak:**
  - It's simple and toy-like rather than a space marine: thin legs, little bulk, no armour detail.
  - The tank sits slightly apart from the back.
  - The glove is dark on dark, so it only reads because the gun covers it.
- **Size:** it's 34 px tall against the live 58. Enemies are sized for the live diver, so in the game it would either look small, or be drawn at 2× (68 px, still crisp) with bigger chunky pixels than the enemies.

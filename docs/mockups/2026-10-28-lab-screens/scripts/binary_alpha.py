# Makes the shipped scene PNGs pass the binary-alpha guardrail without losing their soft shadows:
# opaque scenes with stray translucent pixels are flattened onto the wall colour; overlay shadows become a checker dither.
# usage: python3 binary_alpha.py assets/ui/scenes
import sys, os
from PIL import Image

WALL = (7, 6, 15)
d = sys.argv[1]
for name in ("archive.png",):
    im = Image.open(os.path.join(d, name)).convert("RGBA")
    bg = Image.new("RGBA", im.size, WALL + (255,))
    Image.alpha_composite(bg, im).save(os.path.join(d, name))
for name in ("desk_top.png", "intake_top.png"):
    im = Image.open(os.path.join(d, name)).convert("RGBA")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if 0 < a < 255:
                # 2x2 cells keep the 2x pixel grid; alpha >= 50% fills more cells.
                cell = ((x // 2) + (y // 2)) % 2 == 0
                keep = a >= 192 or (a >= 64 and cell)
                px[x, y] = (r, g, b, 255) if keep else (0, 0, 0, 0)
    im.save(os.path.join(d, name))

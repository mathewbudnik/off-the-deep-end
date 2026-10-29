# Pixel-art CRT terminal casing for the Stats screen: 195x422, scaled 2x (nearest) to 390x844.
import sys, random
from PIL import Image, ImageDraw
OUT = sys.argv[1]
W, H = 195, 422
random.seed(5)
ink, case, case2, edge, sheen, dim = (7,6,15), (47,43,107), (38,35,92), (58,76,143), (90,110,180), (138,134,168)
im = Image.new("RGBA", (W, H), (21,19,58,255)); d = ImageDraw.Draw(im)
# casing with a thick bevel
d.rounded_rectangle((2, 4, 192, 418), radius=8, fill=case, outline=ink)
d.rounded_rectangle((5, 7, 189, 415), radius=6, outline=sheen)
for y in range(12, 412, 4): d.line((8, y, 186, y), fill=case2 if (y // 4) % 2 else case)
# screen recess and glass
d.rounded_rectangle((7, 26, 188, 364), radius=10, fill=ink)
d.rounded_rectangle((10, 29, 185, 361), radius=9, fill=(6, 20, 15))
# brand plate above the screen
d.rectangle((70, 10, 125, 21), fill=ink); d.rectangle((71, 11, 124, 20), fill=(26, 24, 68))
# control panel: speaker grille, two knobs, a power lamp
for x in range(16, 70, 4): d.line((x, 376, x, 404), fill=ink)
for cx in (112, 140):
    d.ellipse((cx - 9, 381, cx + 9, 399), fill=ink); d.ellipse((cx - 7, 383, cx + 7, 397), fill=dim)
    d.line((cx, 384, cx, 390), fill=ink)
d.ellipse((166, 386, 174, 394), fill=(91, 227, 138)); d.ellipse((164, 384, 176, 396), outline=ink)
for x, y in ((10, 14), (184, 14), (10, 408), (184, 408)): d.point((x, y), fill=sheen); d.point((x + 1, y + 1), fill=ink)
im.resize((W * 2, H * 2), Image.NEAREST).save(OUT); print("saved")

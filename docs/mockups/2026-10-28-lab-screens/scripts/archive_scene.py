# Pixel-art specimen archive: the hull wall with three empty shelves, 195x422 scaled 2x.
import sys, random
from PIL import Image, ImageDraw
OUT = sys.argv[1]
W, H = 195, 422
random.seed(11)
ink, plate, plate2, edge, sheen = (7,6,15), (35,32,85), (31,28,78), (47,43,107), (58,76,143)
hexc = lambda h: tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
im = Image.new("RGBA", (W, H), plate + (255,)); d = ImageDraw.Draw(im)
for x0 in range(-6, W, 40):
    d.rectangle((x0, 0, x0 + 39, H), fill=plate if (x0 // 40) % 2 else plate2)
    d.line((x0, 0, x0, H), fill=ink); d.line((x0 + 1, 0, x0 + 1, H), fill=edge)
# three empty shelves; the jars are drawn live by the game (src/ui/archive.js), so found/unfound is real
SHELVES = (104, 196, 288)
for sy in SHELVES:
    d.rectangle((6, sy, 189, sy + 5), fill=edge); d.line((6, sy, 189, sy), fill=sheen); d.line((6, sy + 6, 189, sy + 6), fill=ink)
    for bx in (16, 176): d.polygon([(bx, sy + 6), (bx + 4, sy + 6), (bx + 4, sy + 14)], fill=edge)
im.resize((W * 2, H * 2), Image.NEAREST).save(OUT); print("saved")

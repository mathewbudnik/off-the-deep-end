# Pixel-art steel desk with a clipboard, pen and coffee ring, drawn at 195x422 and scaled 2x (nearest) to 390x844.
import sys, random
from PIL import Image, ImageDraw
OUT = sys.argv[1]
W, H = 195, 422
random.seed(3)
ink, steel, steel2, edge, sheen = (7,6,15), (35,32,85), (31,28,78), (47,43,107), (58,76,143)
im = Image.new("RGBA", (W, H), steel + (255,)); d = ImageDraw.Draw(im)
# brushed steel: horizontal streaks and scratches
for y in range(0, H, 3): d.line((0, y, W, y), fill=steel2 if (y // 3) % 2 else steel)
for _ in range(60):
    x = random.randrange(W); y = random.randrange(H); l = random.randrange(4, 18)
    d.line((x, y, x + l, y + random.choice((-1, 0, 1))), fill=edge)
# desk lamp pool of light from the top left
light = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ld = ImageDraw.Draw(light)
for r, a in ((170, 10), (130, 12), (90, 14)): ld.ellipse((60 - r, 120 - r, 60 + r, 120 + r), fill=(217, 255, 243, a))
im.alpha_composite(light); d = ImageDraw.Draw(im)
# coffee ring, bottom right
for r, c in ((15, (80, 52, 40)), (14, (60, 40, 32))): d.ellipse((150 - r, 392 - r, 150 + r, 392 + r), outline=c)
# clipboard board
d.rounded_rectangle((9, 22, 186, 404), radius=4, fill=(77, 63, 99), outline=ink)
d.line((12, 25, 183, 25), fill=(104, 88, 130))
for x in (14, 181):
    for y in (30, 398): d.point((x, y), fill=sheen)
# the clip
d.rounded_rectangle((64, 12, 131, 34), radius=3, fill=(138, 134, 168), outline=ink)
d.line((67, 15, 128, 15), fill=(201, 196, 226)); d.rectangle((86, 6, 109, 14), fill=(110, 106, 140), outline=ink)
d.ellipse((93, 8, 102, 13), fill=ink)
im = im.resize((W * 2, H * 2), Image.NEAREST); im.save(OUT); print("saved", im.size)

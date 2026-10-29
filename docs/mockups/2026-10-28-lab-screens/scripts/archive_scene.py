# Pixel-art specimen archive: three shelves of jars (found reactions glow, unknown ones are dark), 195x422 scaled 2x.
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
# jars: (colour or None for unknown); 4 per shelf, 3 shelves; index 4 is the selected one
found = ["#ff7a45", None, "#ff8c42", "#a855f7", "#ffd166", None, "#ff4d6d", None, None, "#c084fc", None, "#ffb3c1"]
SHELVES = (104, 196, 288)
glowL = Image.new("RGBA", (W, H), (0, 0, 0, 0)); gl = ImageDraw.Draw(glowL)
for s, sy in enumerate(SHELVES):
    # shelf plank with brackets
    d.rectangle((6, sy, 189, sy + 5), fill=edge); d.line((6, sy, 189, sy), fill=sheen); d.line((6, sy + 6, 189, sy + 6), fill=ink)
    for bx in (16, 176): d.polygon([(bx, sy + 6), (bx + 4, sy + 6), (bx + 4, sy + 14)], fill=edge)
    for j in range(4):
        i = s * 4 + j; col = found[i]
        cx = 26 + j * 48; x0, x1, y0, y1 = cx - 13, cx + 13, sy - 42, sy - 1
        if col:
            c = hexc(col)
            gl.ellipse((cx - 22, sy - 52, cx + 22, sy + 8), fill=c + (34,))
        # lid
        d.rectangle((x0 + 2, y0 - 6, x1 - 2, y0), fill=(138, 134, 168) if col else (70, 66, 100)); d.rectangle((x0 + 2, y0 - 6, x1 - 2, y0), outline=ink)
        # glass
        glass = (30, 28, 70) if not col else tuple(int(v * 0.35 + 21 * 0.65) for v in hexc(col))
        d.rounded_rectangle((x0, y0, x1, y1), radius=4, fill=glass, outline=ink)
        if col:
            c = hexc(col)
            d.rounded_rectangle((x0 + 2, y0 + 10, x1 - 2, y1 - 2), radius=3, fill=tuple(int(v * 0.7) for v in c))
            d.ellipse((cx - 5, y0 + 18, cx + 5, y0 + 28), fill=c)  # the specimen
            d.point((cx - 2, y0 + 21), fill=(255, 255, 255))
            for _ in range(3): bx = random.randrange(x0 + 4, x1 - 4); by = random.randrange(y0 + 12, y1 - 4); d.point((bx, by), fill=(255, 255, 255))
        else:
            for _ in range(10): d.point((random.randrange(x0 + 2, x1 - 2), random.randrange(y0 + 2, y1 - 2)), fill=(45, 42, 92))  # dust
        d.line((x0 + 3, y0 + 3, x0 + 3, y1 - 4), fill=(217, 255, 243, 90) if col else (60, 58, 110))  # glass highlight
        # paper label on the jar
        d.rectangle((x0 + 4, y1 - 12, x1 - 4, y1 - 5), fill=(244, 241, 232) if col else (110, 106, 130))
im.alpha_composite(glowL); d = ImageDraw.Draw(im)
# lamp pool on the selected jar (index 4 = shelf 2, jar 1)
sel = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sel)
sd.polygon([(20, 110), (32, 110), (50, 196), (2, 196)], fill=(255, 240, 200, 26)); im.alpha_composite(sel)
im.resize((W * 2, H * 2), Image.NEAREST).save(OUT); print("saved")

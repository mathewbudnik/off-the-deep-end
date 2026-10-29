# Reference sheet for the simplified sprite style (Archero / Survivor.io readability): a chunky 24px diver with its
# whole animation set, and one bold silhouette per enemy. Drawn in code so the style is exact; Gemini copies it.
# usage: python3 2026-10-29-simple-style-sheet.py out.png
import sys
from PIL import Image, ImageDraw

INK = (7, 6, 15); MINT = (124, 245, 208); SHADE = (63, 201, 164); HI = (217, 255, 243)
VISOR = (255, 196, 61); PACK = (185, 164, 255); PACK_S = (139, 118, 217); WHITE = (255, 255, 255)
BG = (21, 19, 58); GRID = (31, 28, 78); TEXT = (201, 184, 255)
S = 6  # each sprite pixel drawn 6x on the sheet

def sprite(w, h):
    return Image.new("RGBA", (w, h), (0, 0, 0, 0))

def outline(im):
    """1px ink outline around every opaque pixel (the readability rule: everything gets a dark edge)."""
    out = im.copy(); px = im.load(); o = out.load()
    for y in range(im.height):
        for x in range(im.width):
            if px[x, y][3]: continue
            if any(0 <= x + dx < im.width and 0 <= y + dy < im.height and px[x + dx, y + dy][3] for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
                o[x, y] = INK + (255,)
    return out

def diver(bob=0, step=0, lean=0, squash=0, flash=False):
    """24x24, feet at y=22. Big helmet (2.5 heads tall overall), one visor bar, a pack nub, stub legs."""
    im = sprite(24, 24); d = ImageDraw.Draw(im)
    body = WHITE if flash else MINT; shade = WHITE if flash else SHADE
    top = 3 + bob + squash
    # pack nub behind the shoulders
    d.rectangle((6 + lean, top + 8, 8 + lean, top + 13), fill=(WHITE if flash else PACK))
    # helmet: a rounded block
    d.rounded_rectangle((8 + lean, top, 17 + lean, top + 9), radius=3, fill=body)
    d.rectangle((15 + lean, top + 2, 17 + lean, top + 8), fill=shade)
    d.rectangle((11 + lean, top + 4, 17 + lean, top + 5), fill=(WHITE if flash else VISOR))  # the visor bar, facing right
    # torso
    d.rectangle((9 + lean // 2, top + 10, 16 + lean // 2, top + 15 - squash), fill=body)
    d.rectangle((14 + lean // 2, top + 10, 16 + lean // 2, top + 15 - squash), fill=shade)
    # legs: two stubs; step = -1/0/1 swings them
    ly = top + 16 - squash
    d.rectangle((9 + step, ly, 11 + step, 22), fill=shade)
    d.rectangle((14 - step, ly, 16 - step, 22), fill=body)
    # the gun: a short dark bar held across the body
    d.rectangle((15 + lean // 2, top + 12, 21 + lean // 2, top + 13), fill=INK)
    return outline(im)

def blob(colour, shape):
    im = sprite(24, 24); d = ImageDraw.Draw(im); dark = tuple(int(c * 0.6) for c in colour)
    if shape == "swarmer":  # round blob, two eyes
        d.ellipse((4, 6, 20, 21), fill=colour); d.ellipse((4, 14, 20, 21), fill=dark); d.rectangle((9, 11, 10, 12), fill=WHITE); d.rectangle((14, 11, 15, 12), fill=WHITE)
    elif shape == "runner":  # small arrowhead
        d.polygon([(4, 20), (12, 4), (20, 20), (12, 15)], fill=colour); d.rectangle((11, 11, 12, 12), fill=WHITE)
    elif shape == "lunger":  # long, spiked back
        d.ellipse((2, 9, 22, 19), fill=colour); d.polygon([(6, 10), (8, 4), (10, 10), (12, 3), (14, 10), (16, 4), (18, 10)], fill=dark); d.rectangle((18, 12, 19, 13), fill=WHITE)
    elif shape == "spitter":  # round with a big mouth
        d.ellipse((4, 5, 20, 21), fill=colour); d.ellipse((9, 13, 15, 19), fill=INK); d.rectangle((9, 9, 10, 10), fill=WHITE); d.rectangle((14, 9, 15, 10), fill=WHITE)
    elif shape == "eel":  # wavy band
        for x in range(2, 22): y = 12 + int(3 * __import__("math").sin(x / 3)); d.rectangle((x, y - 2, x, y + 2), fill=colour)
        d.rectangle((19, 11, 20, 12), fill=WHITE)
    elif shape == "puffer":  # big spiky ball
        d.ellipse((4, 4, 20, 20), fill=colour)
        for p in [(12, 1), (12, 23), (1, 12), (23, 12), (4, 4), (20, 4), (4, 20), (20, 20)]: d.line((12, 12, p[0], p[1]), fill=dark, width=2)
        d.ellipse((6, 6, 18, 18), fill=colour); d.rectangle((10, 10, 11, 11), fill=WHITE); d.rectangle((13, 10, 14, 11), fill=WHITE)
    return outline(im)

ENEMIES = [("swarmer", (224, 78, 154)), ("runner", (255, 82, 82)), ("lunger", (158, 92, 255)),
           ("spitter", (182, 227, 74)), ("eel", (92, 124, 255)), ("puffer", (255, 140, 60))]
ROWS = [
    ("diver idle (4f, 1px bob)", [diver(bob=b) for b in (0, 0, 1, 1)]),
    ("diver walk (4f: legs swing, 1px bob)", [diver(step=s, bob=b) for s, b in ((-1, 0), (0, 1), (1, 0), (0, 1))]),
    ("diver dash (3f: squash, lean, stretch)", [diver(squash=1), diver(lean=2), diver(lean=1)]),
    ("diver hurt (1f: white)", [diver(flash=True)]),
    ("enemies: one bold colour each, white eyes", [blob(c, n) for n, c in ENEMIES]),
]
cell = 24 * S + 16
W = 16 + cell * 6; H = 40 + len(ROWS) * (cell + 34)
sheet = Image.new("RGB", (W, H), BG); g = ImageDraw.Draw(sheet)
g.text((16, 12), "Daily Lab: simple sprite style reference (24x24, 1px ink outline, 3-4 colours each)", fill=TEXT)
y = 40
for label, frames in ROWS:
    g.text((16, y), label, fill=TEXT); y += 18
    for i, f in enumerate(frames):
        x = 16 + i * cell
        g.rectangle((x, y, x + 24 * S + 7, y + 24 * S + 7), fill=GRID)
        sheet.paste(f.resize((24 * S, 24 * S), Image.NEAREST), (x + 4, y + 4), f.resize((24 * S, 24 * S), Image.NEAREST))
    y += cell + 16
labels = [n for n, _ in ENEMIES]
for i, n in enumerate(labels): g.text((16 + i * cell, y - 14), n, fill=TEXT)
sheet.save(sys.argv[1]); print("saved", sheet.size)

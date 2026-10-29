# Pixel-art lab scene for the home screen mockup, drawn at 195x422 and scaled 2x (nearest) to 390x844.
import sys, random
from PIL import Image, ImageDraw
OUT = sys.argv[1]
AFTER = len(sys.argv) > 2 and sys.argv[2] == "after"  # today's dive is done: drained tank, 8 tallies, clock, printer
W, H = 195, 422
random.seed(8)
C = dict(abyss=(11,10,31), deep=(21,19,58), plate=(35,32,85), edge=(47,43,107), sheen=(58,76,143), ink=(7,6,15),
         mint=(124,245,208), mintS=(63,201,164), hi=(217,255,243), danger=(244,224,77), siren=(255,64,88),
         paper=(244,241,232), lav=(185,164,255), dim=(138,134,168), green=(91,227,138), crt=(6,20,15), crt2=(30,90,60))
im = Image.new("RGBA", (W, H), C["deep"] + (255,)); d = ImageDraw.Draw(im)
def rect(b, c): d.rectangle(b, fill=c)
def rivet(x, y): d.point((x, y), fill=C["sheen"]); d.point((x+1, y+1), fill=C["ink"])

# --- wall: tall hull plates with seams and rivets, darker toward the floor
for x0 in range(-6, W, 40):
    rect((x0, 0, x0 + 39, 330), C["plate"] if (x0 // 40) % 2 else (31, 28, 78))
    d.line((x0, 0, x0, 330), fill=C["ink"]); d.line((x0 + 1, 0, x0 + 1, 330), fill=C["edge"])
    for y in (66, 300):
        rivet(x0 + 4, y); rivet(x0 + 34, y)
for y in (62, 296): d.line((0, y, W, y), fill=C["ink"]); d.line((0, y + 1, W, y + 1), fill=C["edge"])
# grime streaks
for _ in range(40):
    x = random.randrange(W); y = random.randrange(70, 290); l = random.randrange(6, 26)
    d.line((x, y, x, y + l), fill=(26, 24, 68))
# ceiling pipes
for y, t in ((8, 7), (20, 4)):
    rect((0, y, W, y + t), C["edge"]); d.line((0, y, W, y), fill=C["sheen"]); d.line((0, y + t, W, y + t), fill=C["ink"])
    for x in range(14, W, 52): rect((x, y - 1, x + 4, y + t + 1), C["sheen"]); d.line((x, y + t + 1, x + 4, y + t + 1), fill=C["ink"])
# ceiling lamp and its light cone over the tank
rect((84, 28, 110, 32), C["edge"]); rect((88, 32, 106, 34), C["hi"])
cone = Image.new("RGBA", (W, H), (0, 0, 0, 0)); cd = ImageDraw.Draw(cone)
cd.polygon([(88, 34), (106, 34), (150, 300), (44, 300)], fill=(124, 245, 208, 18))
cd.polygon([(92, 34), (102, 34), (128, 300), (66, 300)], fill=(217, 255, 243, 14))
im.alpha_composite(cone); d = ImageDraw.Draw(im)
# red emergency light top right
rect((176, 40, 184, 46), C["siren"]); d.line((176, 47, 184, 47), fill=C["ink"])
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
for r_, a_ in ((22, 8), (16, 12), (11, 18), (7, 26)): gd.ellipse((180 - r_, 43 - r_, 180 + r_, 43 + r_), fill=(255, 64, 88, a_))
im.alpha_composite(glow); d = ImageDraw.Draw(im); rect((176, 40, 184, 46), C["siren"])

# --- containment tank: pipes from the ceiling, top cap, glass, bottom cap and nameplate
TX0, TX1, TY0, TY1 = 62, 132, 104, 262
for x in (74, 120): rect((x, 25, x + 3, TY0 - 14), C["edge"]); d.line((x, 25, x, TY0 - 14), fill=C["sheen"])
rect((TX0 - 6, TY0 - 14, TX1 + 6, TY0 - 1), C["sheen"]); d.rectangle((TX0 - 6, TY0 - 14, TX1 + 6, TY0 - 1), outline=C["ink"])
d.line((TX0 - 5, TY0 - 13, TX1 + 5, TY0 - 13), fill=(90, 110, 180))
for x in range(TX0 - 2, TX1 + 4, 10): rivet(x, TY0 - 8)
glass = Image.new("RGBA", (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(glass)
g.rectangle((TX0, TY0, TX1, TY1), fill=(124, 245, 208, 26))
LV = TY0 + (128 if AFTER else 30)  # fluid level: drained after the dive
g.rectangle((TX0, LV, TX1, TY1), fill=(63, 201, 164, 34))
g.line((TX0, LV, TX1, LV), fill=(217, 255, 243, 90))
g.rectangle((TX0 + 5, TY0 + 2, TX0 + 8, TY1 - 2), fill=(217, 255, 243, 40))  # glass highlight
g.rectangle((TX1 - 6, TY0 + 2, TX1 - 5, TY1 - 2), fill=(217, 255, 243, 30))
for _ in range(4 if AFTER else 16):
    bx = random.randrange(TX0 + 4, TX1 - 4); by = random.randrange(LV + 4, TY1 - 4); r = random.choice((1, 1, 2))
    g.ellipse((bx - r, by - r, bx + r, by + r), outline=(217, 255, 243, 120))
# tally marks scratched into the glass: 7 days (one bundle of 5 plus 2)
sx, sy = TX0 + 14, TY0 + 8
for i in range(4): g.line((sx + i * 3, sy, sx + i * 3 + 1, sy + 12), fill=(244, 241, 232, 150))
g.line((sx - 2, sy + 9, sx + 12, sy + 2), fill=(244, 241, 232, 150))
for i in range(3 if AFTER else 2): g.line((sx + 18 + i * 3, sy, sx + 19 + i * 3, sy + 12), fill=(244, 241, 232, 150))
if AFTER:  # a crack where the subject broke out
    for seg in ((TX0 + 40, TY0 + 70, TX0 + 48, TY0 + 82), (TX0 + 48, TY0 + 82, TX0 + 44, TY0 + 96), (TX0 + 48, TY0 + 82, TX0 + 58, TY0 + 88), (TX0 + 44, TY0 + 96, TX0 + 50, TY0 + 108)):
        g.line(seg, fill=(217, 255, 243, 170))
im.alpha_composite(glass); d = ImageDraw.Draw(im)
d.line((TX0, TY0, TX0, TY1), fill=(124, 245, 208)); d.line((TX1, TY0, TX1, TY1), fill=(124, 245, 208))
rect((TX0 - 9, TY1 + 1, TX1 + 9, TY1 + 18), C["sheen"]); d.rectangle((TX0 - 9, TY1 + 1, TX1 + 9, TY1 + 18), outline=C["ink"])
d.line((TX0 - 8, TY1 + 2, TX1 + 8, TY1 + 2), fill=(90, 110, 180))
rect((TX0 + 12, TY1 + 6, TX1 - 12, TY1 + 13), C["ink"])  # nameplate (text in HTML)
for x in (TX0 - 5, TX1 + 4): rivet(x, TY1 + 9)

# --- clipboard hanging on the wall (left): the notebook
rect((10, 150, 44, 196), (77, 63, 99)); d.rectangle((10, 150, 44, 196), outline=C["ink"])
rect((14, 156, 40, 193), C["paper"])
for y in range(162, 192, 4): d.line((16, y, 38, y), fill=(190, 186, 200))
rect((21, 146, 33, 154), C["dim"]); d.rectangle((21, 146, 33, 154), outline=C["ink"]); d.point((27, 143), fill=C["sheen"])
d.line((27, 143, 27, 146), fill=C["dim"])
# --- CRT monitor on a bracket (right): stats
rect((148, 146, 188, 180), C["edge"]); d.rectangle((148, 146, 188, 180), outline=C["ink"])
rect((152, 150, 184, 174), C["crt"])
for y in range(150, 175, 2): d.line((152, y, 184, y), fill=(10, 30, 22))
for i, hgt in enumerate((6, 10, 14, 9, 16, 12, 18)): rect((155 + i * 4, 172 - hgt, 157 + i * 4, 172), C["green"])
rect((166, 181, 170, 190), C["edge"]); d.line((158, 190, 178, 190), fill=C["edge"])
# --- hatch door with sign (far right, lower): practice
rect((160, 214, 192, 296), (26, 24, 68)); d.rectangle((160, 214, 192, 296), outline=C["ink"])
d.rectangle((163, 217, 189, 293), outline=C["edge"]); d.ellipse((170, 236, 182, 248), outline=C["sheen"])
for i in range(0, 32, 6): d.line((160 + i, 296, 166 + i, 290), fill=C["danger"])

if AFTER:  # nixie countdown clock above the clipboard
    rect((8, 104, 58, 128), C["ink"]); d.rectangle((8, 104, 58, 128), outline=C["edge"])
    for i in range(4): rect((11 + i * 12, 107, 20 + i * 12, 125), (30, 12, 8))
    rect((30, 100, 36, 104), C["edge"])
    # printer slot on the console
# --- floor: hazard stripe edge, wet deck with reflections
rect((0, 300, W, H), C["abyss"])
for x in range(-12, W, 8): d.polygon([(x, 300), (x + 4, 300), (x + 8, 305), (x + 4, 305)], fill=C["danger"])
d.line((0, 306, W, 306), fill=C["ink"])
for y in range(312, 334, 6): d.line((20, y, 175, y), fill=(18, 17, 46))
refl = Image.new("RGBA", (W, H), (0, 0, 0, 0)); r = ImageDraw.Draw(refl)
r.rectangle((TX0 - 4, 308, TX1 + 4, 330), fill=(124, 245, 208, 16)); r.line((TX0, 312, TX1, 312), fill=(217, 255, 243, 30))
im.alpha_composite(refl); d = ImageDraw.Draw(im)

# --- console across the bottom: sloped desk, CRT readout, the big release button housing
d.polygon([(0, 334), (W, 334), (W, 352), (0, 352)], fill=C["edge"]); d.line((0, 334, W, 334), fill=C["sheen"])
rect((0, 352, W, H), (26, 24, 68)); d.line((0, 352, W, 352), fill=C["ink"])
for x in range(6, W, 30): rivet(x, 357)
rect((8, 362, 104, 400), C["ink"]); rect((10, 364, 102, 398), C["crt"])
for y in range(364, 399, 2): d.line((10, y, 102, y), fill=(9, 28, 20))
# button housing with a hazard collar (the button itself is HTML)
d.ellipse((122, 356, 182, 410), fill=C["ink"])
for a in range(0, 360, 30):
    import math
    x = 152 + 27 * math.cos(math.radians(a)); y = 383 + 24 * math.sin(math.radians(a))
    d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=C["danger"])
d.ellipse((128, 361, 176, 405), fill=(26, 24, 68))
if AFTER:
    rect((112, 336, 186, 341), C["ink"]); d.line((112, 342, 186, 342), fill=C["sheen"])
# sticky note on the console: how to play
note = Image.new("RGBA", (24, 22), C["danger"] + (255,)); nd = ImageDraw.Draw(note)
for y in (7, 11, 15): nd.line((3, y, 20, y), fill=(150, 130, 30))
note = note.rotate(8, expand=True); im.alpha_composite(note, (104, 403))

im = im.resize((W * 2, H * 2), Image.NEAREST)
im.save(OUT)
print("saved", im.size)

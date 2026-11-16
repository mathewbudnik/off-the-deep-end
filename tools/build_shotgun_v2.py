"""Builds the quad-barrel shotgun sprite from Mathew's Gemini art (2026-11-12).

Source: assets/hero_review/shotgun_v2/source.jpeg (2752x1536, magenta background; the closed gun on the left, the gun broken open on the right).
Output: assets/hero/hero_weapon_trench_shotgun.png, the closed gun, 56 px wide (the game draws it at the shotgun's span, like the pistol).
Steps: crop the closed gun, key the magenta, area-downscale, color lift (brighter and more vivid, no cyberpunk), binary alpha, small palette.
Prints the grip anchor and muzzle tip in output pixels, for the manifest and shots.js.

Usage: python3 tools/build_shotgun_v2.py [width]   (default 56)
"""
import sys
from pathlib import Path
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets/hero_review/shotgun_v2/source.jpeg"
OUT = ROOT / "assets/hero/hero_weapon_trench_shotgun.png"
CLOSED = (0, 450, 1400, 1250)  # the left gun, with margin, in source pixels
GRIP = (470, 900)  # where the hand closes: the trigger guard's back edge, in source pixels
MUZZLE = (1300, 765)  # the barrels' mouth, between the upper and lower pair
COLOURS = 36
LIFT = dict(contrast=1.45, colour=1.8, brightness=1.28)  # Mathew 2026-11-15: brighter and more vivid, keeping authentic style (no cyberpunk)


def magenta(r, g, b):
    return r > 150 and b > 150 and g < 110 and abs(r - b) < 90


def build(width=56):
    im = Image.open(SRC).convert("RGBA").crop(CLOSED)
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, _ = px[x, y]
            if magenta(r, g, b):
                px[x, y] = (0, 0, 0, 0)
    box = im.getbbox()
    im = im.crop(box)
    k = width / im.width
    h = round(im.height * k)
    small = im.resize((width, h), Image.Resampling.BOX, reducing_gap=None)
    alpha = small.getchannel("A").point(lambda a: 255 if a >= 110 else 0)

    rgb = small.convert("RGB")
    rgb = ImageEnhance.Brightness(rgb).enhance(LIFT["brightness"])
    rgb = ImageEnhance.Contrast(rgb).enhance(LIFT["contrast"])
    rgb = ImageEnhance.Color(rgb).enhance(LIFT["colour"])

    quant = rgb.quantize(colors=COLOURS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
    quant.putalpha(alpha)
    px = quant.load()
    for y in range(quant.height):
        for x in range(quant.width):
            if px[x, y][3] == 0:
                px[x, y] = (0, 0, 0, 0)
    at = lambda p: [round((p[0] - CLOSED[0] - box[0]) * k), round((p[1] - CLOSED[1] - box[1]) * k)]
    tip = at(MUZZLE)
    return quant, at(GRIP), [min(tip[0], width - 1), tip[1]]


if __name__ == "__main__":
    w = int(sys.argv[1]) if len(sys.argv) > 1 else 56
    img, grip, tip = build(w)
    img.save(OUT)
    print(OUT.relative_to(ROOT), img.size, "grip", grip, "tip", tip)

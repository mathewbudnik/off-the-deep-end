"""Builds the plasma rifle sprite from Mathew's new Gemini art (2026-11-15).

The old rifle sprite was a flat-shaded placeholder with almost no detail; this is a real
redraw, not a touch-up (compact bullpup carbine, red-dot sight, Picatinny rail).
Source: assets/hero_review/rifle_v2/source.jpeg (2912x1440, magenta background).
Output: assets/hero/hero_weapon_plasma_rifle.png, 56 px wide (the game scales the held gun by
`span` in shots.js, so native width doesn't change its on-screen size).
Steps: key the magenta, crop to the art, area-downscale, lift (brighter/more vivid), quantize to
a small palette, binary alpha.
Prints the grip anchor and muzzle tip in output pixels, for the manifest and shots.js.

Usage: python3 tools/build_rifle_v2.py [width]   (default 56)
"""
import sys
from pathlib import Path
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets/hero_review/rifle_v2/source.jpeg"
OUT = ROOT / "assets/hero/hero_weapon_plasma_rifle.png"
BG = (253, 0, 252)
BG_TOL = 60
GRIP = (620, 700)  # where the hand closes around the pistol grip, in source pixels
MUZZLE = (2860, 400)  # the muzzle brake's front edge, in source pixels
COLOURS = 36
LIFT = dict(contrast=1.25, colour=1.45, brightness=1.12)


def magenta(r, g, b):
    return (r - BG[0]) ** 2 + (g - BG[1]) ** 2 + (b - BG[2]) ** 2 < BG_TOL ** 2


def build(width=56):
    im = Image.open(SRC).convert("RGBA")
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
    at = lambda p: [round((p[0] - box[0]) * k), round((p[1] - box[1]) * k)]
    tip = at(MUZZLE)
    return quant, at(GRIP), [min(tip[0], width - 1), tip[1]]


if __name__ == "__main__":
    w = int(sys.argv[1]) if len(sys.argv) > 1 else 56
    img, grip, tip = build(w)
    img.save(OUT)
    print(OUT.relative_to(ROOT), img.size, "grip", grip, "tip", tip)

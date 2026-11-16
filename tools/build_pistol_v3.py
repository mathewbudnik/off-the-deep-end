"""Builds the plasma pistol sprite from Mathew's new cyberpunk-pistol Gemini art (2026-11-15).

Source: assets/hero_review/pistol_v3/source.jpeg (2752x1536, magenta background), replacing the
previous pistol design entirely (not a touch-up of it).
Output: assets/hero/hero_weapon_plasma_pistol.png, 56 px wide (the game scales the held gun by
`span` in shots.js, so native width doesn't change its on-screen size).
Steps: key the magenta, crop to the art, area-downscale, lift (brighter/more vivid), quantize to
a small palette, binary alpha.
Prints the grip anchor and muzzle tip in output pixels, for the manifest and shots.js.

Usage: python3 tools/build_pistol_v3.py [width]   (default 56)
"""
import sys
from pathlib import Path
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets/hero_review/pistol_v3/source.jpeg"
OUT = ROOT / "assets/hero/hero_weapon_plasma_pistol.png"
BG = (254, 0, 254)
BG_TOL = 60
GRIP = (480, 950)  # where the hand closes around the grip, in source pixels
MUZZLE = (2405, 530)  # the slide's front face, in source pixels
BEAM_CUT = (2115, 850, 2752, 980)  # the laser's light beam (not the lens itself), a render effect, not geometry
COLOURS = 36
LIFT = dict(contrast=1.25, colour=1.5, brightness=1.12)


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
    bx0, by0, bx1, by1 = BEAM_CUT
    for y in range(by0, by1):
        for x in range(bx0, bx1):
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

"""Builds the plasma pistol sprite from Mathew's new art (2026-11-11).

Source: assets/hero_review/pistol_v2/source.png (449x275, smooth render, ~14.6k colours).
Output: assets/hero/hero_weapon_plasma_pistol.png 56 px wide; the game scales the gun by its frame width (shots.js span), so it is drawn the same size as before, with more detail on dense screens.
Steps: crop to the art, area-downscale, lift (LIFT), snap to the source's palette, binary alpha (the art guardrails want binary alpha and few colours).

Usage: python3 tools/build_pistol_v2.py [width]   (default 56)
"""
import sys
from pathlib import Path
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets/hero_review/pistol_v2/source.png"
OUT = ROOT / "assets/hero/hero_weapon_plasma_pistol.png"
COLOURS = 32
LIFT = dict(contrast=1.3, colour=1.6, brightness=1.1)  # Mathew 2026-11-12: whites had gone grey and the blues dark navy


def build(width=56):
    im = Image.open(SRC).convert("RGBA")
    im = im.crop(im.getbbox())
    h = round(im.height * width / im.width)
    # Premultiplied area downscale, so transparent pixels don't bleed dark edges into the colour.
    small = im.resize((width, h), Image.Resampling.BOX, reducing_gap=None)
    alpha = small.getchannel("A").point(lambda a: 255 if a >= 110 else 0)
    # The area downscale mixes the thin whites and blue cables into the black ink, so lift contrast, saturation and brightness, then snap
    # to a palette taken from the (equally saturated) source, so the colours stay the art's own white and royal blue.
    rgb = small.convert("RGB")
    rgb = ImageEnhance.Contrast(rgb).enhance(LIFT["contrast"])
    rgb = ImageEnhance.Color(rgb).enhance(LIFT["colour"])
    rgb = ImageEnhance.Brightness(rgb).enhance(LIFT["brightness"])
    pal = ImageEnhance.Color(im.convert("RGB")).enhance(LIFT["colour"]).quantize(colors=COLOURS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = rgb.quantize(palette=pal, dither=Image.Dither.NONE).convert("RGBA")
    out.putalpha(alpha)
    # Fully transparent pixels carry no colour.
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            if px[x, y][3] == 0:
                px[x, y] = (0, 0, 0, 0)
    return out


if __name__ == "__main__":
    w = int(sys.argv[1]) if len(sys.argv) > 1 else 56
    img = build(w)
    img.save(OUT)
    print(OUT.relative_to(ROOT), img.size)

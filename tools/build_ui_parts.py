"""UI parts from Gemini's magenta sheet (Mathew, 2026-11-11; brief docs/2026-11-11-screen-plates-brief.md).

Source: assets/ui/review/plates_raw/p0.jpg. Each part is found by its bounding box (below, in source pixels), keyed
off the magenta (alpha 0 or 255), area-downscaled by the plates' own factor (844/2752) so its pixels match the
screens, and cut to a small palette. Frames are drawn with CSS border-image (9-slice), so they fit any content.
Mechanical clean-up only; nothing is painted.

Usage: python3 tools/build_ui_parts.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets/ui/review/plates_raw/p0.jpg"
OUT = ROOT / "assets/ui/parts"
K = 844 / 2752
PARTS = {  # name: (x0, y0, x1, y1) in the sheet
    "portrait_frame": (40, 60, 532, 520), "gun_card": (568, 64, 1236, 528), "lcd": (1276, 64, 2012, 292),
    "dive_bar_up": (0, 696, 1032, 1008), "dive_bar_down": (0, 1032, 1032, 1344),
    "file_btn_up": (1568, 772, 1996, 976), "file_btn_down": (1568, 1068, 1996, 1268),
    "file_btn_lit": (1080, 772, 1520, 976), "file_btn_lit_down": (1080, 1068, 1520, 1268),
    "intake_panel": (8, 1404, 672, 2040), "polaroid": (1484, 1408, 2036, 2040), "sig_plate": (704, 1500, 1468, 1928),
}


def magenta(r, g, b):  # the key and its darker shadow tint (the polaroid's drop shadow is a dim magenta)
    return r > 70 and b > 70 and g < 0.55 * min(r, b) and abs(r - b) < 0.45 * max(r, b)


def part(sheet, box):
    im = sheet.crop(box)
    a = Image.new("L", im.size)
    pa, pi = a.load(), im.load()
    for y in range(im.height):
        for x in range(im.width):
            pa[x, y] = 0 if magenta(*pi[x, y]) else 255
    w, h = max(1, round(im.width * K)), max(1, round(im.height * K))
    rgb = im.resize((w, h), Image.Resampling.BOX).quantize(colors=48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
    alpha = a.resize((w, h), Image.Resampling.BOX).point(lambda v: 255 if v >= 128 else 0)
    rgb.putalpha(alpha)
    px = rgb.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0: px[x, y] = (0, 0, 0, 0)
    return rgb.crop(rgb.getbbox())


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    sheet = Image.open(SRC).convert("RGB")
    for name, box in PARTS.items():
        p = part(sheet, box)
        p.save(OUT / f"{name}.png")
        print(name, p.size)

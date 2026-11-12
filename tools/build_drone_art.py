"""Drone art from Gemini (Mathew, 2026-11-11; prompts in ~/Desktop/daily-lab-gemini/3 - healer drone prompts.md).

Raw images: assets/review/drones_raw/. Each sheet is split into equal cells (one row, or two rows of effects), keyed off
its magenta (alpha 0 or 255), cropped to the frames' shared bounding box so the animation stays registered, scaled
down to the game size and cut to a small palette. Mechanical clean-up only; nothing is painted.

Usage: python3 tools/build_drone_art.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "assets/review/drones_raw"
OUT = ROOT / "assets"
# out path: (raw file, rows, row index, frames, cell size, mirror, alpha threshold)
JOBS = {
    "hero/healer_drone.png": ("healer_drone_strip.jpg", 1, 0, 4, 24, False, 128),
    "hero/hero_drone_companion.png": ("damage_drone_strip.jpg", 1, 0, 4, 32, True, 128),  # Gemini drew it facing left; the game's helper faces right
    "icons/icon_healer-drone.png": ("healer_drone_icon.jpg", 1, 0, 1, 32, False, 128),
    "icons/icon_mini-me-maker.png": ("damage_drone_icon.jpg", 1, 0, 1, 32, True, 128),
    "fx/drone_shield.png": ("fx_shield_heart.jpg", 2, 0, 5, 48, False, 72),
    "fx/drone_heart.png": ("fx_shield_heart.jpg", 2, 1, 5, 48, False, 72),
    "fx/drone_rally.png": ("fx_rally_fury.jpg", 2, 0, 5, 48, False, 72),
    "fx/drone_fury.png": ("fx_rally_fury.jpg", 2, 1, 5, 48, False, 72),
}


def magenta(r, g, b):  # the key and its darker or faded tints
    return r > 70 and b > 70 and g < 0.55 * min(r, b) and abs(r - b) < 0.45 * max(r, b)


def keyed(im):
    out = im.convert("RGBA")
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, _ = px[x, y]
            if magenta(r, g, b): px[x, y] = (0, 0, 0, 0)
    return out


def sheet(raw, rows, row, frames, size, mirror, thresh):
    im = Image.open(RAW / raw).convert("RGB")
    rh = im.height // rows
    band = keyed(im.crop((0, row * rh, im.width, (row + 1) * rh)))
    cw = band.width // frames
    cells = [band.crop((i * cw, 0, (i + 1) * cw, band.height)) for i in range(frames)]
    boxes = [c.getbbox() for c in cells if c.getbbox()]
    x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes)
    x1, y1 = max(b[2] for b in boxes), max(b[3] for b in boxes)
    side = max(x1 - x0, y1 - y0)
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2

    out = Image.new("RGBA", (size * frames, size), (0, 0, 0, 0))
    for i, c in enumerate(cells):
        sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        sq.alpha_composite(c.crop((cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side)))
        s = sq.convert("RGBa").resize((size - 2, size - 2), Image.Resampling.BOX).convert("RGBA")
        a = s.getchannel("A").point(lambda v: 255 if v >= thresh else 0)
        rgb = s.convert("RGB").quantize(colors=24, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
        rgb.putalpha(a)
        px = rgb.load()
        for y in range(rgb.height):
            for x in range(rgb.width):
                if px[x, y][3] == 0: px[x, y] = (0, 0, 0, 0)
        if mirror: rgb = rgb.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        out.alpha_composite(rgb, (i * size + 1, 1))
    return out


if __name__ == "__main__":
    for path, job in JOBS.items():
        dst = OUT / path
        dst.parent.mkdir(parents=True, exist_ok=True)
        sheet(*job).save(dst)
        print(path)

"""Screens round 2 from Gemini's art (Mathew, 2026-11-12; brief docs/2026-11-12-screens-art-audit.md, pack GEMINI-BRIEF.md).

Raw images: assets/ui/review/screens2_raw/
  g1 HUD parts (G7b), g2 dossier and radio parts (G7a), g3 share backdrop (G6), g4 boot splash (G5),
  g5 final-choice console (G4), g6 archive jars (G2b), g7 archive room (G2a), g8 stats terminal (G1).
Plates are cropped evenly at the sides to the phone's 390:844 shape and area-downscaled (as tools/build_screen_plates.py).
Parts are found by connected component on the magenta key, keyed (alpha 0 or 255), area-scaled and cut to a small
palette (as tools/build_menu_parts.py). Mechanical clean-up only; nothing is painted.

Usage: python3 tools/build_screens2.py
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "assets/ui/review/screens2_raw"
OUT = ROOT / "assets/ui"
W, H = 390, 844

PLATES = {"g8": "scenes/stats.png", "g7": "scenes/archive.png", "g4": "scenes/boot.png"}


def plate(src, w=W, h=H, colours=96):
    im = Image.open(src).convert("RGB")
    if im.width / im.height > w / h:
        cw = round(im.height * w / h); x0 = (im.width - cw) // 2
        im = im.crop((x0, 0, x0 + cw, im.height))
    else:
        ch = round(im.width * h / w); y0 = (im.height - ch) // 2
        im = im.crop((0, y0, im.width, y0 + ch))
    im = im.resize((w, h), Image.Resampling.BOX)
    return im.quantize(colors=colours, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")


def magenta_mask(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return (r > 70) & (b > 70) & (g < 0.55 * np.minimum(r, b)) & (np.abs(r - b) < 0.45 * np.maximum(r, b))


def parts(src, min_area=2000):
    """The sheet's parts as (box, keyed RGBA crop), sorted top to bottom then left to right (rows by 200 px)."""
    im = Image.open(src).convert("RGB")
    a = np.asarray(im).astype(int)
    mag = magenta_mask(a)
    lab, _ = ndimage.label(~mag)
    out = []
    for i, s in enumerate(ndimage.find_objects(lab)):
        x0, y0, x1, y1 = s[1].start, s[0].start, s[1].stop, s[0].stop
        if (x1 - x0) * (y1 - y0) < min_area: continue
        out.append((x0, y0, x1, y1))
    out.sort(key=lambda b: (b[1] // 200, b[0]))
    return im, mag, out


def keyed(im, mag, box):
    x0, y0, x1, y1 = box
    rgba = im.crop(box).convert("RGBA")
    al = np.where(mag[y0:y1, x0:x1], 0, 255).astype(np.uint8)
    rgba.putalpha(Image.fromarray(al))
    return rgba


def shrink(im, w, h=None, colours=32):
    if h is None: h = max(1, round(im.height * w / im.width))
    s = im.convert("RGBa").resize((w, h), Image.Resampling.BOX).convert("RGBA")
    a = s.getchannel("A").point(lambda v: 255 if v >= 128 else 0)
    rgb = s.convert("RGB").quantize(colors=colours, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
    rgb.putalpha(a)
    px = rgb.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0: px[x, y] = (0, 0, 0, 0)
    return rgb


def save(im, rel):
    dst = OUT / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst)
    print(rel, im.size)


def union(*boxes):
    return (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))


if __name__ == "__main__":
    for key, rel in PLATES.items():
        save(plate(RAW / f"{key}.jpg"), rel)
    save(plate(RAW / "g3.jpg", 270, 337, 128), "share/backdrop.png")  # drawn at 4x on the 1080x1350 card

    # G4 console: one part, 340 wide.
    im, mag, bs = parts(RAW / "g5.jpg")
    save(shrink(keyed(im, mag, bs[0]), 340), "final/console.png")

    # G2b jars: dark, lit, the open jar's lid + body, the tag. The sheet's rows: [lid], [dark, lit, open body], [tag].
    im, mag, bs = parts(RAW / "g6.jpg")
    lid = next(b for b in bs if b[3] - b[1] < 400 and b[1] < 300)
    tag = next(b for b in bs if b[1] > 1600)
    jars = sorted((b for b in bs if b[3] - b[1] > 1000), key=lambda b: b[0])
    dark, lit, body = jars
    JH = 104  # jar height in art px; the open jar keeps the same scale (its body is shorter, the lid floats above)
    k = JH / (dark[3] - dark[1])
    save(shrink(keyed(im, mag, dark), round((dark[2] - dark[0]) * k), JH), "archive/jar_dark.png")
    save(shrink(keyed(im, mag, lit), round((lit[2] - lit[0]) * k), JH), "archive/jar_lit.png")
    ob = union(lid, body)
    save(shrink(keyed(im, mag, ob), round((ob[2] - ob[0]) * k), round((ob[3] - ob[1]) * k)), "archive/jar_open.png")
    save(shrink(keyed(im, mag, tag), 150), "archive/tag.png")

    # G7a: sealed canister, two slot plates (shut, open), radio strip, Vey, two pips (off, on).
    im, mag, bs = parts(RAW / "g2.jpg")
    sealed = max(bs, key=lambda b: (b[2] - b[0]) * (b[3] - b[1]) if b[1] < 300 else 0)
    slots = sorted((b for b in bs if b[0] > 1000 and b[3] - b[1] < 300), key=lambda b: b[1])
    vey = next(b for b in bs if b[0] > 1200 and b[3] - b[1] > 400)
    pips = sorted((b for b in bs if b[3] - b[1] < 300 and b[0] < 1000 and b[1] > 1000), key=lambda b: b[0])
    radio = next(b for b in bs if b[2] - b[0] > 1500)
    save(shrink(keyed(im, mag, sealed), 62), "dossier/sealed.png")
    save(shrink(keyed(im, mag, slots[0]), 90), "dossier/slot_shut.png")
    save(shrink(keyed(im, mag, slots[1]), 90), "dossier/slot_open.png")
    save(shrink(keyed(im, mag, pips[0]), 14, 14), "dossier/pip_off.png")
    save(shrink(keyed(im, mag, pips[1]), 14, 14), "dossier/pip_on.png")
    save(shrink(keyed(im, mag, radio), 358), "radio/frame.png")
    save(shrink(keyed(im, mag, vey), 44), "radio/vey.png")

    # G7b HUD: only the pause button is used. The hearts stay code-drawn (at ~12 px a downscaled 16 px sprite blurs; the code
    # heart is already crisp pixel art in the same red), and the boss bar frame came back a thick 4:1 plate, not a thin bar.
    im, mag, bs = parts(RAW / "g1.jpg")
    top = sorted((b for b in bs if b[1] < 700), key=lambda b: b[0])
    save(shrink(keyed(im, mag, top[2]), 44, 44), "hud/pause_up.png")
    save(shrink(keyed(im, mag, top[3]), 44, 44), "hud/pause_down.png")

    # Register every output in assets/manifest.json (one frame each), and drop the old stats CRT this replaces.
    import json
    man = ROOT / "assets/manifest.json"
    m = json.loads(man.read_text())
    sp = m["sprites"]
    sp.pop("ui/scenes/crt.png", None)
    for rel in ["scenes/stats.png", "scenes/archive.png", "scenes/boot.png", "share/backdrop.png", "final/console.png",
                "archive/jar_dark.png", "archive/jar_lit.png", "archive/jar_open.png", "archive/tag.png",
                "dossier/sealed.png", "dossier/slot_shut.png", "dossier/slot_open.png", "dossier/pip_off.png", "dossier/pip_on.png",
                "radio/frame.png", "radio/vey.png", "hud/pause_up.png", "hud/pause_down.png"]:
        w, h = Image.open(OUT / rel).size
        key = f"ui/{rel}"
        sp[key] = {**sp.get(key, {}), "file": key, "name": sp.get(key, {}).get("name", f"UI: {rel[:-4].replace('/', ' ')}"), "frameW": w, "frameH": h, "frames": 1}
    man.write_text(json.dumps(m, indent=2))

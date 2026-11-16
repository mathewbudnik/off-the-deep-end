#!/usr/bin/env python3
"""
build_pixellab_diver.py
Builds the default diver's sheets from the raw PixelLab art in assets/hero_review/pixellab_raider/ (kept as provenance):
  east  idle, run             from aim_run_e/<n>.png   (84x84, a V3 custom run with the front arm raised to hold the gun;
                               Mathew 2026-11-11: use the arms-up frames. Run = frames 3-7, idle = frame 6 breathing)
  east  dash, hit              from <anim>/<n>.png      (96x96 animation frames)
  south idle                   from rotations/south.png (64x64 standing view, with a breathing bob)
  south run                    from run_s/<n>.png       (96x96 animation frames)
  north idle                   from rotations/north.png (standing view, with a breathing bob)
  north run                    from run_n/<n>.png       (96x96 animation frames)
West-facing aims mirror east (src/render/facing.js); dash and hit facing south or north use that direction's idle.

Mechanical clean-up only, as in docs/2026-11-08-art-brief-diver-8dir.md section 2.3:
  1. place each frame in the game's 80x80 with the feet on row 70 (whole frames move, never parts);
  2. binary alpha (0 or 255);
  3. drop stray specks not connected to the body (the grey wisp in idle frame 0);
  4. recolour (Mathew 2026-11-11: mint where it was yellow, lighter and greener overall, keep the detail):
     yellow and pale yellow -> the diver's mint ramp (the colours src/suits.js recolours, so wardrobe suits keep working),
     olive pack and belt    -> mint,
     dark mask and joints   -> lavender, as on the old mint diver (Mathew: whimsical, still detailed),
     blue-grey armour       -> slate lifted and tinted toward teal.
     The dark outline, the red lenses and the rest are left as drawn.
It then writes the sheets, per-frame slot points (the gun's grip is the front hand), and updates assets/manifest.json.

Run:  python3 tools/build_pixellab_diver.py
"""
import colorsys
import json
import os
from collections import deque
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
RAW = os.path.join(ROOT, "assets", "hero_review", "pixellab_raider")
OUT = os.path.join(ROOT, "assets", "hero")
MANIFEST = os.path.join(ROOT, "assets", "manifest.json")

CROP = (8, 7, 88, 87)  # 96x96 animation frame -> 80x80; the feet of a standing frame land on row 70, so the anchor is [40, 71]
ANCHOR = [40, 71]
AIM_CROP = (2, 0, 82, 80)  # 84x84 arms-up frame -> 80x80, feet on row 70
AIM_RUN, AIM_IDLE = [3, 4, 5, 6, 7], 6  # the frames of aim_run_e with the arm up; 0-2 still have it low
FEET = 70
H = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
DEEP, SHADE, MAIN, HI = H("#1B3E45"), H("#3FC9A4"), H("#7CF5D0"), H("#D9FFF3")  # src/suits.js MINT ramp
MID = H("#2E8C7A")  # between DEEP and SHADE, for the darker olive and yellow shadows
GREY_LIFT, GREY_TINT, GREY_HUE = 1.14, 0.11, 0.5
HEAD = 0.36  # the top of the body counted as helmet, for the black accents
FACE_PAD = 3
PACK_E = 10  # the side view's pack: this many pixels from the back edge
VIEW = "e"  # the direction being built
HOSE = 0.42  # olive above this line is the respirator hose, not the pack
LAV_HUE = 0.71  # the old mint diver's lavender (#8B76D9, #B9A4FF)

# (dir, anim): (frames, fps, loop)
SHEETS = {
    ("e", "idle"): (4, 4, True), ("e", "run"): (5, 10, True), ("e", "dash"): (6, 30, False), ("e", "hit"): (6, 30, False),
    ("s", "idle"): (4, 4, True), ("s", "run"): (8, 12, True),
    ("n", "idle"): (4, 4, True), ("n", "run"): (8, 12, True),
}


def recolour(r, g, b, bright=False):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    if 0.06 <= h <= 0.2 and ((s > 0.4 and v > 0.2) or (s > 0.2 and v > 0.6)):  # yellow, pale yellow highlights
        if v >= 0.9:
            return HI if s < 0.45 else MAIN
        if v >= 0.7:
            return MAIN
        return SHADE if v >= 0.45 else MID
    if 0.18 < h <= 0.34 and s > 0.15 and v > 0.25:  # olive pack and belt
        return MAIN if v >= 0.55 else (SHADE if v >= 0.45 else MID)
    if 0.11 <= v < 0.45 and s < 0.45 and (0.5 <= h <= 0.75 or s < 0.1):  # dark mask, joints and undersuit: the old diver's lavender
        lift = (1.3, 0.45) if bright else (1.9, 0.1)  # bright on the respirator and pack, still shaded (Mathew 2026-11-12)
        return tuple(round(c * 255) for c in colorsys.hsv_to_rgb(LAV_HUE, 0.45, min(1, v * lift[0] + lift[1])))
    if 0.18 <= v < 0.95 and s < 0.33 and (0.5 <= h <= 0.75 or s < 0.1):  # blue-grey armour: lighter, a touch of teal
        return tuple(round(c * 255) for c in colorsys.hsv_to_rgb(GREY_HUE, min(0.5, s * 0.6 + GREY_TINT), min(1, v * GREY_LIFT + 0.03)))
    return (r, g, b)


def drop_specks(px, w, h):
    """Keep only the largest 8-connected blob of opaque pixels (small loose blobs go)."""
    seen, blobs = set(), []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 255 and (x, y) not in seen:
                q, blob = deque([(x, y)]), []
                seen.add((x, y))
                while q:
                    cx, cy = q.popleft()
                    blob.append((cx, cy))
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            nx, ny = cx + dx, cy + dy
                            if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in seen and px[nx, ny][3] == 255:
                                seen.add((nx, ny))
                                q.append((nx, ny))
                blobs.append(blob)
    blobs.sort(key=len, reverse=True)
    for blob in blobs[1:]:
        if len(blob) < 40:
            for x, y in blob:
                px[x, y] = (0, 0, 0, 0)
    return sum(len(b) for b in blobs[1:] if len(b) < 40)


WISP = {("e", "idle", 0): 64}  # raw x from which pixels are erased; east idle frame 0 has a grey wisp floating off the hand


def is_lens(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    return (h < 0.03 or h > 0.95) and s > 0.6 and v > 0.5


def is_olive(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    return 0.18 < h <= 0.34 and s > 0.15 and v > 0.25


def accent(r, g, b):
    """Helmet hardware (the front mount, the band over the ear, the earmuffs) keeps the raw art's gunmetal shading."""
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    if 0.11 <= v < 0.97 and s < 0.45 and (0.5 <= h <= 0.75 or s < 0.1):
        return (r, g, b)  # Mathew 2026-11-12: the raw gunmetal as drawn (white glints, greys, near-black), not a flat black
    return None


def in_pack(x, y, bb):
    """The backpack: behind the body on the side view, the middle of the back on the north view."""
    if not bb:
        return False
    w, h = bb[2] - bb[0], bb[3] - bb[1]
    if VIEW == "e":
        return x < bb[0] + PACK_E and bb[1] + h * 0.2 <= y < bb[1] + h * 0.72
    if VIEW == "n":
        cx = (bb[0] + bb[2]) / 2
        return abs(x - cx) <= w * 0.3 and bb[1] + h * 0.38 <= y < bb[1] + h * 0.72
    return False


def clean(im):
    px = im.load()
    bb = im.split()[3].point(lambda a: 255 if a >= 128 else 0).getbbox()
    head = bb[1] + round((bb[3] - bb[1]) * HEAD) if bb else 0
    hose = bb[1] + round((bb[3] - bb[1]) * HOSE) if bb else 0
    # The face (lenses and respirator) keeps its lavender: a box from the red lenses, widened, down to the head line.
    red = {(x, y) for y in range(bb[1] if bb else 0, head) for x in range(im.width) if px[x, y][3] >= 128 and is_lens(*px[x, y][:3])}
    lens = []  # the eyes are red blobs of 4+ pixels; the pack's 1-2 pixel lights are not
    while red:
        blob, q = [], [red.pop()]
        while q:
            cx, cy = q.pop()
            blob.append((cx, cy))
            for n in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                if n in red:
                    red.discard(n)
                    q.append(n)
        if len(blob) >= 4:
            lens += blob
    face = (min(x for x, _ in lens) - FACE_PAD, min(y for _, y in lens) - FACE_PAD, max(x for x, _ in lens) + FACE_PAD) if lens else None
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a < 128:
                px[x, y] = (0, 0, 0, 0)
                continue
            on_face = face and face[0] <= x <= face[2] and y >= face[1]
            black = accent(r, g, b) if y < head and not on_face else None
            if y < hose and is_olive(r, g, b):
                black = (r, g, b)  # the hose from the respirator to the pack keeps its drawn colour, like the helmet hardware
            bright = (on_face and y < hose) or in_pack(x, y, bb)
            px[x, y] = (*(black or recolour(r, g, b, bright)), 255)
    return im, drop_specks(px, im.width, im.height)


def anim_frame(path, key):
    im = Image.open(path).convert("RGBA")
    if key in WISP:
        raw = im.load()
        for y in range(im.height):
            for x in range(WISP[key], im.width):
                raw[x, y] = (0, 0, 0, 0)
    return clean(im.crop(CROP))


def standing(path):
    """A 64x64 standing view placed in 80x80: centred on x 40, feet on row FEET."""
    im = Image.open(path).convert("RGBA")
    x0, y0, x1, y1 = im.split()[3].point(lambda a: 255 if a >= 128 else 0).getbbox()
    out = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
    out.paste(im, (40 - (x0 + x1) // 2, FEET + 1 - y1), im)
    return clean(out)


def breathe(im, k):
    """Idle breath: on frames 1 and 2 everything above the belt sinks 1px (the legs stay planted)."""
    if k not in (1, 2):
        return im
    x0, y0, x1, y1 = im.getbbox()
    belt = y0 + round((y1 - y0) * 0.6)
    out = im.copy()
    top = im.crop((0, 0, 80, belt))
    out.paste((0, 0, 0, 0), (0, 0, 80, belt))
    out.alpha_composite(top, (0, 1))
    return out


def frames_for(d, anim, n):
    if d == "e" and anim in ("idle", "run"):
        aim = lambda k: clean(Image.open(os.path.join(RAW, "aim_run_e", f"{k}.png")).convert("RGBA").crop(AIM_CROP))
        if anim == "run":
            return [aim(k) for k in AIM_RUN]
        still, dropped = aim(AIM_IDLE)
        return [(breathe(still, k), dropped if k == 0 else 0) for k in range(n)]
    if d == "e":
        files = sorted(os.listdir(os.path.join(RAW, anim)), key=lambda f: int(f.split(".")[0]))
        assert len(files) == n, f"e {anim}: expected {n} frames, found {len(files)}"
        return [anim_frame(os.path.join(RAW, anim, f), ("e", anim, i)) for i, f in enumerate(files)]
    if anim == "run" and d in ("s", "n"):
        return [anim_frame(os.path.join(RAW, f"run_{d}", f"{i}.png"), (d, anim, i)) for i in range(n)]
    still, dropped = standing(os.path.join(RAW, "rotations", {"s": "south", "n": "north"}[d] + ".png"))
    return [(breathe(still, k), dropped if k == 0 else 0) for k in range(n)]


def slots(im, raised=False):
    """Where the pieces and the gun hang on this frame, from the body's bounding box. The grip is the front hand:
    the rightmost body pixel in the hand band (below the shoulders, above the thighs; for the raised arm, shoulder to
    chest), moved in to the palm."""
    x0, y0, x1, y1 = im.getbbox()
    px = im.load()
    head_xs = [x for y in range(y0, y0 + 12) for x in range(x0, x1) if px[x, y][3]]
    cx = round(sum(head_xs) / len(head_xs)) if head_xs else (x0 + x1) // 2
    h = y1 - y0
    band = range(y0 + round(h * 0.3), y0 + round(h * 0.55)) if raised else range(y0 + round(h * 0.48), y0 + round(h * 0.64))
    fist = max(((max((x for x in range(x0, x1) if px[x, y][3]), default=-1), y) for y in band), key=lambda p: (p[0], -p[1]))
    return {
        "helmet": [cx, y0 + 7],
        "armL": [x0 + 8, y0 + round(h * 0.45)],
        "armR": [x1 - 7, y0 + round(h * 0.5)],
        "back": [x0 + 4, y0 + round(h * 0.4)],
        "legs": [(x0 + x1) // 2, y1 - 8],
        "aura": [(x0 + x1) // 2, y0 + h // 2],
        "grip": [fist[0] - (4 if raised else 1), fist[1] + (2 if raised else 1)],
    }


def main():
    manifest = json.load(open(MANIFEST, encoding="utf-8"))
    sprites = manifest["sprites"]
    global VIEW
    for (d, anim), (n, fps, loop) in SHEETS.items():
        VIEW = d
        sheet = Image.new("RGBA", (80 * n, 80), (0, 0, 0, 0))
        slot_list, specks = [], 0
        for i, (im, dropped) in enumerate(frames_for(d, anim, n)):
            specks += dropped
            bb = im.getbbox()
            assert bb[0] > 0 and bb[2] < 80, f"{d} {anim} frame {i} touches the edge"
            sheet.paste(im, (80 * i, 0))
            slot_list.append(slots(im, raised=d == "e" and anim in ("idle", "run")))
            slot_list[-1]["_top"] = bb[1]
        # The gun is held steady: one grip per sheet (the median fist, relative to the helmet top), riding the body's bob.
        med = lambda v: sorted(v)[len(v) // 2]
        gx, gy = med([s["grip"][0] for s in slot_list]), med([s["grip"][1] - s["_top"] for s in slot_list])
        for s in slot_list:
            s["grip"] = [gx, s.pop("_top") + gy]
        sheet.save(os.path.join(OUT, f"diver_{d}_{anim}.png"))
        slots_path = os.path.join(OUT, f"diver_{d}_{anim}_slots.png")
        if os.path.exists(slots_path):
            os.remove(slots_path)  # the old marker sheet belonged to the code-drawn art; the slots now live in the manifest
        key = f"hero/diver_{d}_{anim}.png"
        entry = sprites.get(key, {})
        entry.update({"file": key, "name": f"Default diver {d} {anim} (PixelLab, mint recolour)", "frameW": 80, "frameH": 80,
                      "frames": n, "fps": fps, "loop": loop, "anchor": ANCHOR, "slots": slot_list, "approved": True})
        entry.pop("durations", None)  # the old per-frame timing belonged to the old art
        sprites[key] = entry
        print(f"diver_{d}_{anim}: {n} frames, {specks} stray pixels dropped")
    json.dump(manifest, open(MANIFEST, "w", encoding="utf-8"), indent=2)


if __name__ == "__main__":
    main()

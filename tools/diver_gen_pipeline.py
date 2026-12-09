#!/usr/bin/env python3
"""Mechanical clean-up and measurement for Gemini-generated diver sheets (CLAUDE.md item 8, docs/2026-11-22-diver-cleanup-pass.md).

Never draws or reshapes: it keys out the magenta background, samples the generated pixel grid at cell centres
(nearest neighbour), snaps colours to the §3 palette, places whole frames so the feet sit on [40, 71], and measures.

  python3 tools/diver_gen_pipeline.py swatch OUT.png
  python3 tools/diver_gen_pipeline.py frame RAW.png OUT.png [--pitch P] [--keep-red] [--foot X,Y]   # one generated frame -> 80x80
  python3 tools/diver_gen_pipeline.py strip OUT.png F1.png F2.png ...                     # 80x80 frames -> strip
  python3 tools/diver_gen_pipeline.py measure SHEET.png [FRAMES]
  python3 tools/diver_gen_pipeline.py slots SHEET.png OUT_slots.png                       # #FF8000 grip pixel on the front glove, per frame
"""
import sys, json
from collections import Counter
from PIL import Image, ImageDraw

PAL = {  # docs/2026-11-21-diver-artist-brief.md §3
    "suit": ["#D9FFF3", "#7CF5D0", "#3FC9A4", "#1B3E45"],
    "accent": ["#B9A4FF", "#8B76D9", "#54469E"],
    "visor": ["#FF4500", "#C42B00", "#FFFFFF"],
    "undersuit": ["#3B3456", "#2A253E", "#1F1B30"],
    "outline": ["#0B0A1F", "#151324"],
    "metal": ["#8A93A6", "#5A6070"],
}
RED_EYE = ["#FF2A2A", "#A81020"]  # off-palette, only for the red-eye variant (does not recolour with suits)
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
FW = FH = 80
ANCHOR = (40, 71)  # the manifest anchor
FOOT = (37, 69)    # where the live e_idle actually stands: bottom row 69, feet centred on x=37

def palette(keep_red=False):
    cols = [hx(c) for k in PAL for c in PAL[k]]
    return cols + ([hx(c) for c in RED_EYE] if keep_red else [])

def is_bg(p):
    r, g, b = p[:3]
    return r > 150 and b > 150 and g < 110 and abs(r - b) < 90  # magenta and its JPEG fringe

def lin(c):  # rough perceptual weighting
    return c
def nearest(p, pal):
    r, g, b = p[:3]
    return min(pal, key=lambda q: 2 * (r - q[0]) ** 2 + 4 * (g - q[1]) ** 2 + 3 * (b - q[2]) ** 2)

def edges_profile(im, axis):
    px = im.load(); W, H = im.size
    n = W if axis == 0 else H
    prof = [0] * n
    for y in range(1, H):
        for x in range(1, W):
            a = px[x, y]; b = px[x - 1, y] if axis == 0 else px[x, y - 1]
            if sum(abs(a[i] - b[i]) for i in range(3)) > 60:
                prof[x if axis == 0 else y] += 1
    return prof

def best_grid(prof, lo=6.0, hi=24.0):
    """Pitch and offset of the generated pixel grid: the lattice whose lines land on the most colour edges."""
    n = len(prof); mean = sum(prof) / n
    best = (-1, None, None)
    p = lo
    while p <= hi:
        for o in range(int(p * 4)):
            off = o / 4
            idx = [int(round(off + k * p)) for k in range(int((n - off) / p) + 1)]
            idx = [i for i in idx if 0 <= i < n]
            score = sum(prof[i] for i in idx) / len(idx) - mean
            if score > best[0]: best = (score, p, off)
        p += 0.01
    return best[1], best[2]

def frame(raw_path, out_path, pitch=None, keep_red=False, foot_at=FOOT):
    im = Image.open(raw_path).convert("RGB")
    W, H = im.size; px = im.load()
    xs = [x for x in range(W) for y in range(0, H, 2) if not is_bg(px[x, y])]
    ys = [y for y in range(H) for x in range(0, W, 2) if not is_bg(px[x, y])]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    crop = im.crop((x0, y0, x1 + 1, y1 + 1))
    if pitch:
        px_ = py_ = pitch; ox = oy = 0
    else:
        px_, ox = best_grid(edges_profile(crop, 0)); py_, oy = best_grid(edges_profile(crop, 1))
        print(f"grid pitch x={px_:.2f}+{ox} y={py_:.2f}+{oy}")
    pal = palette(keep_red); cp = crop.load(); cw, ch = crop.size
    nx, ny = int((cw - ox) / px_), int((ch - oy) / py_)
    cells = Image.new("RGBA", (nx, ny), (0, 0, 0, 0)); cl = cells.load()
    for j in range(ny):
        for i in range(nx):
            sx, sy = int(ox + (i + 0.5) * px_), int(oy + (j + 0.5) * py_)
            p = cp[min(sx, cw - 1), min(sy, ch - 1)]
            if not is_bg(p): cl[i, j] = nearest(p, pal) + (255,)
    bb = cells.getbbox(); cells = cells.crop(bb)
    print(f"figure {cells.size[0]}x{cells.size[1]} px (target ~28x54)")
    out = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    # whole-frame placement only: bottom row and the centre of the bottom 6 rows match the live sheet
    cw2, ch2 = cells.size; c2 = cells.load()
    foot = [x for y in range(max(0, ch2 - 6), ch2) for x in range(cw2) if c2[x, y][3]]
    fx = round(sum(foot) / len(foot))
    out.paste(cells, (foot_at[0] - fx, foot_at[1] - (ch2 - 1)), cells)
    out.save(out_path)
    return out

def strip(out_path, frames):
    ims = [Image.open(f).convert("RGBA") for f in frames]
    s = Image.new("RGBA", (FW * len(ims), FH), (0, 0, 0, 0))
    for i, im in enumerate(ims): s.paste(im, (i * FW, 0))
    s.save(out_path)

def measure(path, frames=None):
    im = Image.open(path).convert("RGBA"); W, H = im.size
    frames = frames or W // FW
    suit = {hx(c) for c in PAL["suit"]}; outl = {hx(c) for c in PAL["outline"]}
    allowed = set(palette(True))
    res = []
    for f in range(frames):
        fr = im.crop((f * FW, 0, f * FW + FW, FH)); p = fr.load()
        fig = {(x, y): p[x, y][:3] for x in range(FW) for y in range(FH) if p[x, y][3] == 255}
        semi = sum(1 for x in range(FW) for y in range(FH) if 0 < p[x, y][3] < 255)
        n = len(fig)
        nb = lambda x, y: [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        lone = sum(1 for (x, y), c in fig.items() if all(fig.get(q) != c for q in nb(x, y)))
        edge = {(x, y) for (x, y) in fig if any(q not in fig for q in nb(x, y))}
        interior_black = sum(1 for k, c in fig.items() if c in outl and k not in edge)
        edge_dark = sum(1 for k in edge if fig[k] in outl | {hx(PAL['undersuit'][2]), hx(PAL['suit'][3])})
        bbox = fr.getbbox()
        res.append(dict(frame=f, px=n, colours=len(set(fig.values())), off_palette=sum(1 for c in fig.values() if c not in allowed),
                        semi_alpha=semi, mint=round(100 * sum(1 for c in fig.values() if c in suit) / n, 1),
                        lone=round(100 * lone / n, 1), interior_black=round(100 * interior_black / n, 1),
                        outline_dark=round(100 * edge_dark / max(1, len(edge)), 1),
                        bbox=bbox, height=bbox[3] - bbox[1], width=bbox[2] - bbox[0]))
    if frames > 1:  # frame-to-frame consistency: share of figure pixels that change between neighbours
        fr = [im.crop((f * FW, 0, f * FW + FW, FH)) for f in range(frames)]
        for f in range(frames):
            a, b = fr[f].load(), fr[(f + 1) % frames].load()
            d = sum(1 for x in range(FW) for y in range(FH) if a[x, y] != b[x, y])
            res[f]["diff_next"] = round(100 * d / max(1, res[f]["px"]), 1)
    total_cols = len({im.getpixel((x, y))[:3] for x in range(W) for y in range(H) if im.getpixel((x, y))[3] == 255})
    print(json.dumps(dict(sheet=path, colours=total_cols, frames=res), indent=1))

def find_fist(fr):
    """Centre of the front glove: the dark (undersuit/outline) pixels within 8 px of the figure's front edge, y 28-50."""
    p = fr.load(); dark = {hx(c) for c in PAL["undersuit"] + PAL["outline"]}
    band = [(x, y) for x in range(FW) for y in range(28, 50) if p[x, y][3]]
    if not band: return None
    xmax = max(x for x, _ in band)
    pts = [(x, y) for (x, y) in band if x > xmax - 8 and p[x, y][:3] in dark]
    return (round(sum(x for x, _ in pts) / len(pts)), round(sum(y for _, y in pts) / len(pts))) if pts else None

def slots(sheet, out):
    im = Image.open(sheet).convert("RGBA"); n = im.width // FW
    s = Image.new("RGBA", im.size, (0, 0, 0, 0)); grips = []
    for f in range(n):
        g = find_fist(im.crop((f * FW, 0, f * FW + FW, FH))); grips.append(g)
        if g: s.putpixel((f * FW + g[0], g[1]), (255, 128, 0, 255))
    s.save(out); print("grip per frame:", grips)

def swatch(out):
    rows = list(PAL.items())
    im = Image.new("RGB", (560, 40 * len(rows) + 10), (255, 0, 255)); d = ImageDraw.Draw(im)
    for r, (name, cols) in enumerate(rows):
        d.text((8, 40 * r + 18), name.upper(), fill=(255, 255, 255))
        for i, c in enumerate(cols):
            d.rectangle((120 + i * 110, 40 * r + 6, 120 + i * 110 + 100, 40 * r + 40), fill=hx(c))
            d.text((124 + i * 110, 40 * r + 44 - 14), c, fill=(255, 255, 255) if sum(hx(c)) < 380 else (0, 0, 0))
    im.save(out)

if __name__ == "__main__":
    a = sys.argv[1:]
    if a[0] == "swatch": swatch(a[1])
    elif a[0] == "frame":
        pitch = float(a[a.index("--pitch") + 1]) if "--pitch" in a else None
        foot = tuple(int(v) for v in a[a.index("--foot") + 1].split(",")) if "--foot" in a else FOOT
        frame(a[1], a[2], pitch, "--keep-red" in a, foot)
    elif a[0] == "strip": strip(a[1], a[2:])
    elif a[0] == "slots": slots(a[1], a[2])
    elif a[0] == "measure": measure(a[1], int(a[2]) if len(a) > 2 else None)


def align(frame_path, live_sheet, idx, out_path=None, r=10):
    """Place a processed frame at the integer offset whose silhouette best overlaps the live frame. Moves pixels only."""
    import numpy as np
    fr = np.array(Image.open(frame_path).convert("RGBA"))
    live = np.array(Image.open(live_sheet).convert("RGBA"))[:, idx * 80:(idx + 1) * 80]
    A, L = fr[:, :, 3] > 0, live[:, :, 3] > 0
    best = (-1, 0, 0)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            s = np.roll(np.roll(A, dy, 0), dx, 1)
            iou = (s & L).sum() / max(1, (s | L).sum())
            if iou > best[0]:
                best = (iou, dx, dy)
    iou, dx, dy = best
    out = np.zeros_like(fr)
    ys, xs = np.nonzero(A)
    ny, nx = ys + dy, xs + dx
    ok = (ny >= 0) & (ny < 80) & (nx >= 0) & (nx < 80)
    out[ny[ok], nx[ok]] = fr[ys[ok], xs[ok]]
    Image.fromarray(out).save(out_path or frame_path)
    print(f"align dx={dx} dy={dy} iou={iou:.2f}")


if __name__ == "__main__" and sys.argv[1:2] == ["align"]:
    align(sys.argv[2], sys.argv[3], int(sys.argv[4]))

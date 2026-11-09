#!/usr/bin/env python3
"""Checks an 8-direction diver sheet against docs/2026-11-08-art-brief-diver-8dir.md section 2.4 before anyone reviews it.

usage: python3 tools/check_diver.py assets/hero/diver_e_run.png [--model PATH] [--no-model]

The sheet's name says its direction and animation (hero/diver_<dir>_<anim>). Frame size, frames and contact frames come from
assets/manifest.json when the sheet is registered (else 80x80 frames). With --model, each frame is compared to that
direction's pose on the approved model sheet, docs/art-ref/diver-model-sheet.png by default (batch D-0: 5 poses side by side in
s, se, e, ne, n order, 80x80 each). Without that sheet the identity of the character can't be checked, so the sheet FAILS;
--no-model skips the comparison for experiments only.
Exit code 0 = PASS, 1 = FAIL. Mechanical checks only: it never edits art.

A PASS is the floor, not approval: only Mathew's look at the review GIFs approves a sheet. Three checks exist because a
drop once passed by drawing the diver in Python and dithering it to beat the detail score (2026-11-09):
  - dither: regular checkerboard texture on the body (the drawn diver sits at ~0.02, the dithered drop at 0.07-0.24);
  - provenance: the image model's own output must be kept next to the review pack, assets/hero_review/diver_<d>_<anim>/raw.png
    (the model sheet's at docs/art-ref/diver-model-sheet.raw.png): an unprocessed picture with hundreds of colours;
  - approval order: the model sheet must match the hash in docs/art-ref/diver-model-sheet.approved (written by Claude only
    after Mathew approves D-0), and run/dash/hit sheets need that direction's idle approved in the manifest first.
"""
import hashlib, json, os, re, sys
from PIL import Image

PALETTE = {(0x0B, 0x0A, 0x1F), (0x15, 0x13, 0x24), (0x2A, 0x25, 0x3E), (0x1B, 0x3E, 0x45), (0x3F, 0xC9, 0xA4), (0x7C, 0xF5, 0xD0),
           (0xB9, 0xA4, 0xFF), (0x8B, 0x76, 0xD9), (0x8B, 0x85, 0xB8), (0xFF, 0x45, 0x00), (0xC4, 0x2B, 0x00), (0xFF, 0xFF, 0xFF)}
# The diver's edge is a selective dark outline: its four darkest colours (measured on the approved art: ~88% of edge pixels).
OUTLINE = {(0x0B, 0x0A, 0x1F), (0x15, 0x13, 0x24), (0x2A, 0x25, 0x3E), (0x1B, 0x3E, 0x45)}
DIRS = ["s", "se", "e", "ne", "n"]
ANCHOR = (40, 72)
STAND_HEIGHT, HEIGHT_TOL = 54, 2
GRIP = (255, 128, 0)
LIMITS = {
    "outline_gaps": 0.15,   # share of edge pixels that may be lighter than the dark outline (the approved art sits at ~12%)
    "identity_hist": 0.35,  # helmet+visor colour histogram distance (0 same .. 2 disjoint)
    "silhouette_idle": 0.60, "silhouette_other": 0.40,  # overlap with the model pose (intersection / union)
    "idle_legs_change": 6,  # pixels that may change in the legs between idle frames (the body breathes; feet stay planted)
    "seam_ratio": 1.6,      # last->first frame change vs the largest ordinary step
    "detail": 0.45,         # share of neighbouring body pixels that differ in colour: the drawn diver sits at ~0.57,
                            # flat code-drawn blocks at 0.22-0.35 (measured 2026-11-08)
    "dither": 0.05,         # share of 2x2 body blocks that are a checkerboard: drawn diver ~0.02, code dither 0.07-0.24 (2026-11-09)
    "raw_colours": 256,     # an image model's unprocessed output has hundreds of colours; a code-drawn sprite has ~12
}

def dither(im, pts):
    px = im.load(); n = hits = 0
    for (x, y) in pts:
        if (x + 1, y) in pts and (x, y + 1) in pts and (x + 1, y + 1) in pts:
            a, b, c, d = px[x, y][:3], px[x + 1, y][:3], px[x, y + 1][:3], px[x + 1, y + 1][:3]
            n += 1; hits += a == d and b == c and a != b
    return hits / max(1, n)

def raw_ok(path, fails, what):
    if not os.path.exists(path):
        fails.append(f"provenance: {os.path.relpath(path)} is missing. Keep the image model's unprocessed output for {what}; sprites drawn by code are not accepted"); return
    im = Image.open(path).convert("RGB"); im.thumbnail((256, 256))
    n = len(set(im.getdata()))
    if n < LIMITS["raw_colours"]: fails.append(f"provenance: {os.path.relpath(path)} has {n} colours, not an image model's unprocessed output (>= {LIMITS['raw_colours']})")

def detail(im, pts):
    px = im.load(); pairs = diff = 0
    for (x, y) in pts:
        for q in ((x + 1, y), (x, y + 1)):
            if q in pts: pairs += 1; diff += px[x, y][:3] != px[q][:3]
    return diff / max(1, pairs)

def frames_of(path, fw, fh):
    im = Image.open(path).convert("RGBA")
    return [im.crop((i * fw, 0, (i + 1) * fw, fh)) for i in range(im.width // fw)]

def opaque(im):
    w, h = im.size; px = im.load()
    return {(x, y) for y in range(h) for x in range(w) if px[x, y][3]}

SPECK = 12  # pixels: a detached blob this small is a bubble or a spark, not the diver

def body(pts):
    """The diver without detached bubbles or sparks: every 8-connected blob bigger than a speck."""
    left, keep = set(pts), set()
    while left:
        seed = left.pop(); comp, stack = {seed}, [seed]
        while stack:
            x, y = stack.pop()
            for q in ((x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                if q in left: left.remove(q); comp.add(q); stack.append(q)
        if len(comp) > SPECK: keep |= comp
    return keep or set(pts)

def bbox(pts):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)

def hist(im, pts):
    px = im.load(); n = max(1, len(pts)); out = {}
    for p in pts: c = px[p][:3]; out[c] = out.get(c, 0) + 1 / n
    return out

def changed(a, b):
    pa, pb = a.load(), b.load(); w, h = a.size
    return {(x, y) for y in range(h) for x in range(w) if pa[x, y] != pb[x, y]}

def main():
    args = sys.argv[1:]
    if not args: print(__doc__); return 2
    path = args[0]
    default_model = os.path.join(os.path.dirname(__file__), "..", "docs", "art-ref", "diver-model-sheet.png")
    model = args[args.index("--model") + 1] if "--model" in args else (None if "--no-model" in args else default_model)
    m = re.search(r"diver_(s|se|e|ne|n)_([a-z]+)\.png$", path)
    if not m: print(f"FAIL name: expected .../diver_<s|se|e|ne|n>_<anim>.png, got {path}"); return 1
    d, anim = m.group(1), m.group(2)
    entry = {}
    man = os.path.join(os.path.dirname(__file__), "..", "assets", "manifest.json")
    if os.path.exists(man):
        entry = json.load(open(man)).get("sprites", {}).get(f"hero/diver_{d}_{anim}.png", {})
    fw, fh = entry.get("frameW", 80), entry.get("frameH", 80)
    frs = frames_of(path, fw, fh)
    fails, notes = [], []
    if entry.get("frames") and entry["frames"] != len(frs): fails.append(f"frames: manifest says {entry['frames']}, sheet has {len(frs)}")
    if entry.get("anchor") and list(entry["anchor"]) != list(ANCHOR): fails.append(f"anchor: {entry['anchor']} (must be {list(ANCHOR)})")
    if entry and "durations" in entry and len(entry["durations"]) != len(frs): fails.append("durations: one per frame")
    if anim == "run" and entry and entry.get("contact") is None: fails.append('contact: run sheets need "contact": [0, 4] in the manifest')
    root = os.path.join(os.path.dirname(__file__), "..")
    raw_ok(os.path.join(root, "assets", "hero_review", f"diver_{d}_{anim}", "raw.png"), fails, "this sheet")
    if anim != "idle" and not (os.path.exists(man) and json.load(open(man)).get("sprites", {}).get(f"hero/diver_{d}_idle.png", {}).get("approved")):
        fails.append(f"order: hero/diver_{d}_idle is not approved yet. Make the idle first and wait for Mathew's approval before {anim}")

    ref = None
    if model and not os.path.exists(model):
        fails.append(f"model sheet: {os.path.relpath(model)} not found. The identity can't be checked until batch D-0 is approved (or pass --no-model to experiment)")
        model = None
    if model:
        if model == default_model:
            pin = model[:-4] + ".approved"; raw_ok(model[:-4] + ".raw.png", fails, "the model sheet")
            got = hashlib.sha256(open(model, "rb").read()).hexdigest()
            want = open(pin).read().strip() if os.path.exists(pin) else None
            if want != got: fails.append("model sheet: not the approved D-0 (" + ("no approval yet" if want is None else "changed since approval") + "). Only Mathew approves it")
        mfr = frames_of(model, 80, 80)
        if len(mfr) < 5: fails.append("model sheet: needs 5 poses (s, se, e, ne, n)")
        else:
            ref = mfr[DIRS.index(d)]
            for j, pose in enumerate(mfr[:5]):  # the model is only a lock if it is the drawn diver itself
                pp = body(opaque(pose))
                if not pp: fails.append(f"model sheet: pose {DIRS[j]} is empty"); continue
                if detail(pose, pp) < LIMITS["detail"]: fails.append(f"model sheet: pose {DIRS[j]} is flat shapes ({detail(pose, pp):.2f}), not the drawn diver: redo D-0")
                if dither(pose, pp) > LIMITS["dither"]: fails.append(f"model sheet: pose {DIRS[j]} is dithered ({dither(pose, pp):.2f} > {LIMITS['dither']}): texture added by code, not the drawn diver")

    for i, f in enumerate(frs):
        px = f.load(); pts = opaque(f)
        if not pts: fails.append(f"frame {i}: empty"); continue
        bad_alpha = sum(1 for y in range(fh) for x in range(fw) if 0 < px[x, y][3] < 255)
        if bad_alpha: fails.append(f"frame {i}: {bad_alpha} semi-transparent pixels (alpha must be 0 or 255)")
        off = {px[p][:3] for p in pts} - PALETTE
        if off: fails.append(f"frame {i}: colours outside the 12-colour palette: " + ", ".join("#%02X%02X%02X" % c for c in sorted(off)[:6]))
        edge = [p for p in pts if any((p[0] + dx, p[1] + dy) not in pts for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        gaps = sum(1 for p in edge if px[p][:3] not in OUTLINE) / max(1, len(edge))
        if gaps > LIMITS["outline_gaps"]: fails.append(f"frame {i}: {gaps:.0%} of the edge is lighter than the dark outline (#0B0A1F, #151324, #2A253E, #1B3E45)")
        x0, y0, x1, y1 = bbox(body(pts))
        dens = detail(f, body(pts))
        if dens < LIMITS["detail"]: fails.append(f"frame {i}: flat shapes ({dens:.2f} < {LIMITS['detail']}): looks drawn by code, not the drawn diver")
        dith = dither(f, body(pts))
        if dith > LIMITS["dither"]: fails.append(f"frame {i}: checkerboard dither ({dith:.2f} > {LIMITS['dither']}): texture added by code; the diver is shaded in clusters, not dithered")
        lift = 3 if anim in ("run", "dash") else 0  # a stride's push-off frame may leave the floor a little
        if not (ANCHOR[1] - 2 - lift <= y1 <= ANCHOR[1] + 1): fails.append(f"frame {i}: feet at y={y1}, must touch y={ANCHOR[1]} (move the whole frame)")
        if anim in ("idle", "run") and abs((y1 - y0 + 1) - STAND_HEIGHT) > HEIGHT_TOL + (2 if anim == "run" else 0):
            fails.append(f"frame {i}: height {y1 - y0 + 1}px, the diver is {STAND_HEIGHT}px (+-{HEIGHT_TOL})")
        if ref is not None:
            rpts = opaque(ref)
            if rpts:
                iou = len(pts & rpts) / max(1, len(pts | rpts))
                need = LIMITS["silhouette_idle"] if anim == "idle" else LIMITS["silhouette_other"]
                if iou < need: fails.append(f"frame {i}: silhouette overlap with the model pose {iou:.2f} < {need} (proportions drifted?)")
                ry0, ry1 = bbox(rpts)[1], bbox(rpts)[3]
                top = lambda P, a, b: {p for p in P if p[1] <= a + 0.4 * (b - a)}
                h1, h2 = hist(f, top(pts, y0, y1)), hist(ref, top(rpts, ry0, ry1))
                dist = sum(abs(h1.get(c, 0) - h2.get(c, 0)) for c in set(h1) | set(h2))
                if dist > LIMITS["identity_hist"]: fails.append(f"frame {i}: helmet/visor colours differ from the model ({dist:.2f} > {LIMITS['identity_hist']}): a different helmet?")

    steps = [len(changed(frs[i], frs[i + 1])) for i in range(len(frs) - 1)]
    if anim == "idle" and len(frs) > 1:
        pts0 = opaque(frs[0]); y0, y1 = bbox(pts0)[1], bbox(pts0)[3]; legs_from = y0 + 0.65 * (y1 - y0)
        worst = max(sum(1 for p in changed(frs[i], frs[(i + 1) % len(frs)]) if p[1] >= legs_from) for i in range(len(frs)))
        if worst > LIMITS["idle_legs_change"]: fails.append(f"boiling: {worst} leg pixels change between idle frames (feet must stay planted)")
    if len(frs) > 2 and steps:
        seam = len(changed(frs[-1], frs[0]))
        if seam > LIMITS["seam_ratio"] * max(steps): fails.append(f"seam: the loop jumps ({seam} px) vs at most {max(steps)} px per step")
        if anim == "idle" and 0 in steps: notes.append("two idle frames are identical (fine if intended as a hold)")

    slots = path[:-4] + "_slots.png"
    if os.path.exists(slots):
        sfr = frames_of(slots, fw, fh)
        for i, s in enumerate(sfr):
            sp = s.load()
            if not any(sp[x, y][:3] == GRIP and sp[x, y][3] > 128 for y in range(fh) for x in range(fw)):
                fails.append(f"slots frame {i}: no grip point (orange #FF8000 pixel where the gun's handle sits)")
    else:
        fails.append(f"slots: {os.path.basename(slots)} is missing (helmet, armL, armR, back, legs, aura and grip per frame)")

    name = f"hero/diver_{d}_{anim}"
    if fails:
        print(f"FAIL {name} ({len(frs)} frames)"); [print("  - " + x) for x in fails]
    else:
        print(f"PASS {name} ({len(frs)} frames)")
    for n in notes: print("  note: " + n)
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(main())

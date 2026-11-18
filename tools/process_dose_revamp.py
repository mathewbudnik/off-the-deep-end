#!/usr/bin/env python3
"""Cut Mathew's Gemini DOSE revamp sheets (2026-11-18) into the dispensary's sprites.

Usage: python3 tools/process_dose_revamp.py <front.jpeg> <parts.jpeg>
  front: the machine front. parts: capsules and element badges on magenta.
Writes assets/dose/{front,carrier,bsl1,badges,badges_small}.png. Pure PIL, deterministic.
"""
import sys
from collections import deque
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "assets" / "dose"


def is_key(r, g, b):
    return r > g + 45 and b > g + 45


def components(im, step=4):
    """Bounding boxes of opaque regions, largest first, found on a coarse grid so JPEG specks never split a sprite."""
    w, h = im.size
    px = im.load()
    gw, gh = w // step, h // step
    solid = [[not is_key(*px[x * step, y * step][:3]) for x in range(gw)] for y in range(gh)]
    seen = [[False] * gw for _ in range(gh)]
    labels = [[-1] * gw for _ in range(gh)]
    out = []
    for sy in range(gh):
        for sx in range(gw):
            if not solid[sy][sx] or seen[sy][sx]:
                continue
            q = deque([(sx, sy)])
            seen[sy][sx] = True
            label = len(out)
            x0, y0, x1, y1, n = sx, sy, sx, sy, 0
            while q:
                x, y = q.popleft()
                labels[y][x] = label
                n += 1
                x0, y0, x1, y1 = min(x0, x), min(y0, y), max(x1, x), max(y1, y)
                for dx in (-2, -1, 0, 1, 2):
                    for dy in (-2, -1, 0, 1, 2):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < gw and 0 <= ny < gh and solid[ny][nx] and not seen[ny][nx]:
                            seen[ny][nx] = True
                            q.append((nx, ny))
            out.append((n, (x0 * step, y0 * step, (x1 + 1) * step, (y1 + 1) * step), label))
    ranked = sorted(out, key=lambda c: -c[0])
    return [c[1] for c in ranked], [c[2] for c in ranked], labels


def keyed(crop, glass=False, glow=False):
    """Magenta to transparent. glass: magenta seen through the capsule becomes tinted glass. glow: the halo is unmixed from the magenta."""
    im = crop.convert("RGBA")
    px = im.load()
    w, h = im.size
    outside = [[False] * w for _ in range(h)]
    q = deque((x, y) for x in range(w) for y in (0, h - 1))
    q.extend((x, y) for y in range(h) for x in (0, w - 1))
    while q:
        x, y = q.popleft()
        if not (0 <= x < w and 0 <= y < h) or outside[y][x] or not is_key(*px[x, y][:3]):
            continue
        outside[y][x] = True
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            if not is_key(r, g, b):
                continue
            if glow:
                a = min(255, int(g / 235 * 255))
                px[x, y] = (190, 240, 255, a if a > 40 else 0)
            elif glass and not outside[y][x]:
                px[x, y] = (62, 112, 112, 255)  # glass stays opaque: sprites use binary alpha
            else:
                px[x, y] = (0, 0, 0, 0)
    return im


def shrink(im, size):
    """Premultiplied box filter, then hard pixel edges."""
    w, h = im.size
    pre = Image.new("RGBA", (w, h))
    src, dst = im.load(), pre.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = src[x, y]
            dst[x, y] = (r * a // 255, g * a // 255, b * a // 255, a)
    small = pre.resize(size, Image.BOX)
    px = small.load()
    for y in range(size[1]):
        for x in range(size[0]):
            r, g, b, a = px[x, y]
            if a < 70:
                px[x, y] = (0, 0, 0, 0)
                continue
            k = 255 / a
            if a <= 205 and (x + y) % 2:  # soft edges and halos become a dither: sprites use binary alpha
                px[x, y] = (0, 0, 0, 0)
                continue
            px[x, y] = (min(255, int(r * k)), min(255, int(g * k)), min(255, int(b * k)), 255)
    return small


def scaled(im, scale):
    return shrink(im, (max(1, round(im.width * scale)), max(1, round(im.height * scale))))


def sheet(frames, fw, fh, anchors=None):
    """Frames side by side, each centred on x and resting on the bottom (or at its own anchor x)."""
    out = Image.new("RGBA", (fw * len(frames), fh), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        ax = anchors[i] if anchors else f.width / 2
        out.alpha_composite(f, (i * fw + round(fw / 2 - ax), fh - f.height))
    return out


def parts(path):
    im = Image.open(path).convert("RGB")
    W, H = im.size
    boxes = components(im)[0]
    caps = sorted([b for b in boxes if b[3] < H * 0.42 and (b[3] - b[1]) > H * 0.25], key=lambda b: b[0])
    badges = sorted([b for b in boxes if H * 0.38 < b[1] < H * 0.48 and (b[2] - b[0]) > W * 0.12], key=lambda b: b[0])
    assert (len(caps), len(badges)) == (3, 5), (len(caps), len(badges))
    closed = keyed(im.crop(caps[0]), glass=True)
    glow = keyed(im.crop((caps[1][0] - 20, caps[1][1], caps[1][2] + 20, caps[1][3])), glow=True)
    opened = keyed(im.crop(caps[2]), glass=True)
    scale = 40 / closed.height
    c, g, o = scaled(closed, scale), scaled(glow, scale), scaled(opened, scale)
    blur = Image.new("RGBA", c.size)
    for dy, a in ((-4, 70), (-2, 120), (0, 255)):
        layer = c.copy()
        lp = layer.load()
        for y in range(layer.height):  # the smear is a dither too
            for x in range(layer.width):
                if a < 255 and (x + y) % (2 if a > 100 else 3):
                    lp[x, y] = (0, 0, 0, 0)
        blur.alpha_composite(layer, (0, max(0, dy)))
    cushion = shrink(closed, (c.width + 1, c.height - 1))
    squash = shrink(closed, (c.width + 3, c.height - 4))
    carrier = sheet([c, blur, cushion, squash, g], 32, 42)
    bsl1 = sheet([c, g, o, o], 36, 48)
    big = [scaled(keyed(im.crop(b)), 24 / (b[3] - b[1])) for b in badges]
    tiny = [scaled(keyed(im.crop(b)), 13 / (b[3] - b[1])) for b in badges]
    return {"carrier": carrier, "bsl1": bsl1, "badges": sheet(big, 26, 26), "badges_small": sheet(tiny, 14, 14)}


def main():
    front_path, parts_path = sys.argv[1:3]
    Image.open(front_path).convert("RGB").resize((225, 400), Image.BOX).convert("RGBA").save(OUT / "front.png")
    for name, im in parts(parts_path).items():
        im.save(OUT / f"{name}.png")
    print("wrote", sorted(p.name for p in OUT.glob("*.png")))


if __name__ == "__main__":
    main()

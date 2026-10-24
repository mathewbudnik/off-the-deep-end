"""Cut a magenta-background sprite sheet capture into clean, small pixel sprites.

usage: python3 cut_sprites.py <sheet.png> <out_prefix> <height | h1,h2,...> [min_area]

- keys out the magenta background (and the dark rounded corners of a screen capture)
- finds each sprite as a connected blob, left to right
- downsamples every sprite with ONE shared scale so relative sizes are kept
- quantizes colors and snaps alpha to 0/255 so the result is real pixel art
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage  # noqa: F401  (only if available; fallback below)


def is_bg(rgb):
    r, g, b = rgb[..., 0].astype(int), rgb[..., 1].astype(int), rgb[..., 2].astype(int)
    magenta = (r > 170) & (b > 170) & (g < 110) & (abs(r - b) < 90)
    return magenta


def label(mask):
    try:
        from scipy import ndimage as nd
        lab, n = nd.label(mask, structure=np.ones((3, 3)))
        return lab, n
    except Exception:
        h, w = mask.shape
        lab = np.zeros((h, w), int)
        n = 0
        for y in range(h):
            for x in range(w):
                if mask[y, x] and not lab[y, x]:
                    n += 1
                    stack = [(y, x)]
                    lab[y, x] = n
                    while stack:
                        cy, cx = stack.pop()
                        for dy in (-1, 0, 1):
                            for dx in (-1, 0, 1):
                                ny, nx = cy + dy, cx + dx
                                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not lab[ny, nx]:
                                    lab[ny, nx] = n
                                    stack.append((ny, nx))
        return lab, n


def main():
    # third arg: one height for a shared scale, or a comma list of per-sprite heights
    src, prefix = sys.argv[1], sys.argv[2]
    heights = sys.argv[3] if "," in sys.argv[3] else None
    target_h = int(sys.argv[3].split(",")[0])
    min_area = int(sys.argv[4]) if len(sys.argv) > 4 else 400
    im = Image.open(src).convert("RGB")
    a = np.array(im)
    fg = ~is_bg(a)
    # drop the near-black frame of the screen capture (rounded image corners)
    dark = a.sum(axis=2) < 40
    edge = np.zeros_like(fg)
    edge[:6, :] = edge[-6:, :] = edge[:, :6] = edge[:, -6:] = True
    lab, n = label(fg)
    boxes = []
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(ys) < min_area:
            continue
        if (edge[ys, xs] & dark[ys, xs]).any() and dark[ys, xs].mean() > 0.6:
            continue
        boxes.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1, i))
    # merge boxes that overlap horizontally a lot (detached bits like ink drops)
    boxes.sort()
    merged = []
    for b in boxes:
        if merged and b[0] < merged[-1][2] - 4:
            m = merged[-1]
            merged[-1] = (min(m[0], b[0]), min(m[1], b[1]), max(m[2], b[2]), max(m[3], b[3]), m[4])
        else:
            merged.append(b)
    tallest = max(b[3] - b[1] for b in merged)
    per = [int(v) for v in heights.split(",")] if heights else None
    for k, (x0, y0, x1, y1, _) in enumerate(merged):
        scale = per[k] / (y1 - y0) if per else target_h / tallest
        crop = a[y0:y1, x0:x1]
        mask = fg[y0:y1, x0:x1]
        w = max(1, round((x1 - x0) * scale))
        h = max(1, round((y1 - y0) * scale))
        rgba = np.dstack([crop, (mask * 255).astype(np.uint8)])
        small = Image.fromarray(rgba, "RGBA").resize((w, h), Image.BOX)
        s = np.array(small)
        alpha = (s[..., 3] > 110).astype(np.uint8) * 255
        rgb = Image.fromarray(s[..., :3]).quantize(colors=14, method=Image.MEDIANCUT).convert("RGB")
        out = np.dstack([np.array(rgb), alpha])
        # 1px ink outline around the silhouette so sprites stay crisp on any floor
        out = np.pad(out, ((1, 1), (1, 1), (0, 0)))
        solid = out[..., 3] > 0
        grown = solid.copy()
        grown[1:, :] |= solid[:-1, :]
        grown[:-1, :] |= solid[1:, :]
        grown[:, 1:] |= solid[:, :-1]
        grown[:, :-1] |= solid[:, 1:]
        ring = grown & ~solid
        out[ring] = (14, 14, 14, 255)
        Image.fromarray(out, "RGBA").save(f"{prefix}{k + 1}.png")
        print(f"{prefix}{k + 1}.png {w}x{h}")


if __name__ == "__main__":
    main()

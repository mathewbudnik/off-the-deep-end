#!/usr/bin/env python3
"""L4 art drafts: turn one raw Gemini image into a game sheet. It never draws: it only keys out the magenta background,
finds the frames, scales them (nearest neighbour), snaps colours to a palette taken from reference sheets, and forces
alpha to exactly 0 or 255 (docs/art-spec.md section 3).

  python3 tools/l4_process.py <raw.png> <out.png> --frames N --size WxH [--cells] [--ref a.png --ref b.png] [--colors K] [--fill 0.9]

Frames are found as the N widest gaps between opaque columns (Gemini's cells are rarely exactly equal). Every frame is
scaled by the same factor, so the animation keeps its proportions, and is centred in its cell. --fill is how much of the
cell the largest frame may take. Prints the sheet's size, colour count and alpha check.
"""
import argparse
from PIL import Image

KEY = (255, 0, 255)


def keyed(img, tol=110):
    img = img.convert("RGBA")
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            # magenta and the pinkish fringe Gemini leaves round it: strong red and blue, weak green
            if a < 128 or (abs(r - KEY[0]) + abs(g - KEY[1]) + abs(b - KEY[2]) < tol) or (r - g > 40 and b - g > 40):
                px[x, y] = (0, 0, 0, 0)
            else:
                px[x, y] = (r, g, b, 255)
    return img


def frame_boxes(img, n, cells=False):
    w, h = img.size
    if cells:  # equal cells: each frame is its cell's opaque bounding box
        out = []
        for i in range(n):
            x0, x1 = i * w // n, (i + 1) * w // n
            bb = img.crop((x0, 0, x1, h)).getbbox()
            out.append((x0 + bb[0], bb[1], x0 + bb[2], bb[3]))
        return out
    a = img.getchannel("A")
    cols = [any(a.getpixel((x, y)) for y in range(0, h, 2)) for x in range(w)]
    runs, start = [], None
    for x, on in enumerate(cols + [False]):
        if on and start is None: start = x
        if not on and start is not None: runs.append([start, x]); start = None
    runs = [r for r in runs if r[1] - r[0] > 2]  # specks
    while len(runs) > n:  # merge across the narrowest gap until n remain
        gaps = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]
        i = gaps.index(min(gaps))
        runs[i:i + 2] = [[runs[i][0], runs[i + 1][1]]]
    if len(runs) != n: raise SystemExit(f"found {len(runs)} frames, wanted {n}")
    boxes = []
    for x0, x1 in runs:
        bb = img.crop((x0, 0, x1, h)).getbbox()
        boxes.append((x0, bb[1], x1, bb[3]))
    return boxes


def palette_of(paths, k):
    cols = []
    for p in paths:
        im = Image.open(p).convert("RGBA")
        cols += [c[:3] for c in im.getdata() if c[3] == 255]
    pal = Image.new("RGB", (len(cols), 1))
    pal.putdata(cols)
    return pal.quantize(colors=k, method=Image.Quantize.MEDIANCUT)


def palette_of_img(img, k):  # the draft's own k main colours, when no reference palette fits
    cols = [c[:3] for c in img.getdata() if c[3] == 255]
    pal = Image.new("RGB", (len(cols), 1)); pal.putdata(cols)
    return pal.quantize(colors=k, method=Image.Quantize.MEDIANCUT)


def snap(img, pal):
    rgb = img.convert("RGB").quantize(palette=pal, dither=Image.Dither.NONE).convert("RGB")
    out = Image.new("RGBA", img.size)
    out.putdata([(*c, 255 if a[3] == 255 else 0) for c, a in zip(rgb.getdata(), img.getdata())])
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("raw"); ap.add_argument("out")
    ap.add_argument("--frames", type=int, required=True)
    ap.add_argument("--size", required=True)
    ap.add_argument("--ref", action="append", default=[])
    ap.add_argument("--colors", type=int, default=12)
    ap.add_argument("--fill", type=float, default=0.9)
    ap.add_argument("--cells", action="store_true", help="split the raw image into N equal cells instead of finding gaps")
    o = ap.parse_args()
    fw, fh = map(int, o.size.lower().split("x"))
    img = keyed(Image.open(o.raw))
    boxes = frame_boxes(img, o.frames, o.cells)
    k = o.fill * min(fw / max(b[2] - b[0] for b in boxes), fh / max(b[3] - b[1] for b in boxes))  # one scale for every frame, fitting the cell both ways
    sheet = Image.new("RGBA", (fw * o.frames, fh), (0, 0, 0, 0))
    for i, b in enumerate(boxes):
        fr = img.crop(b)
        fr = fr.resize((max(1, round(fr.width * k)), max(1, round(fr.height * k))), Image.NEAREST)
        sheet.alpha_composite(fr, (i * fw + (fw - fr.width) // 2, (fh - fr.height) // 2))
    sheet = snap(sheet, palette_of(o.ref, o.colors) if o.ref else palette_of_img(sheet, o.colors))
    a = set(sheet.getchannel("A").getdata())
    sheet.save(o.out)
    print(f"{o.out}: {sheet.size}, {o.frames}x {fw}x{fh}, {len(set(c[:3] for c in sheet.getdata() if c[3]))} colours, alpha {sorted(a)}")


if __name__ == "__main__":
    main()

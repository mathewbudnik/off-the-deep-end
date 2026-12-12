# Split Gemini sheet 5 into per-frame full-res RGBA crops.
# Barrels of one frame touch the next frame's backpack, so: open the mask with a
# tall vertical line (removes thin barrels), label the bodies, then give each thin
# pixel to the rightmost body that starts left of it (guns point right).
import sys, os; from PIL import Image; import numpy as np; from scipy import ndimage
src, out = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert('RGB')).astype(int)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
fg = ~((r > 150) & (b > 150) & (g < 130) & (r - g > 60))
fg = ndimage.binary_opening(fg, iterations=1)
rows = {'idle': (40, 790), 'run': (880, 1660)}
for name, (y0, y1) in rows.items():
    m = fg[y0:y1]
    body = ndimage.binary_opening(m, structure=np.ones((int(sys.argv[3]) if len(sys.argv)>3 else 70, 1)))
    lab, n = ndimage.label(body)
    sl = ndimage.find_objects(lab)
    big = sorted([(s[1].start, i + 1) for i, s in enumerate(sl)
                  if (s[0].stop - s[0].start) > 300], key=lambda t: t[0])
    lefts = [x for x, _ in big]
    keep = {lid: k for k, (_, lid) in enumerate(big)}
    owner = np.full(m.shape, -1)
    for lid, k in keep.items(): owner[lab == lid] = k
    ys, xs = np.nonzero(m & (owner < 0))
    for y, x in zip(ys, xs):
        cand = [k for k, lx in enumerate(lefts) if lx <= x]
        owner[y, x] = cand[-1] if cand else 0
    for k in range(len(lefts)):
        mk = owner == k
        lab2, n2 = ndimage.label(mk)
        if n2 > 1:  # drop specks not attached to the main body
            sizes = ndimage.sum(mk, lab2, range(1, n2 + 1))
            mk = np.isin(lab2, [i + 1 for i, s in enumerate(sizes) if s > 400])
        yy, xx = np.nonzero(mk)
        a0, a1, b0, b1 = yy.min(), yy.max() + 1, xx.min(), xx.max() + 1
        rgba = np.zeros((a1 - a0, b1 - b0, 4), np.uint8)
        rgba[..., :3] = im[y0 + a0:y0 + a1, b0:b1]
        rgba[..., 3] = mk[a0:a1, b0:b1] * 255
        Image.fromarray(rgba).save(os.path.join(out, f'{name}_{k}_full.png'))
        print(name, k, 'x', b0, b1, 'y', y0 + a0, y0 + a1)

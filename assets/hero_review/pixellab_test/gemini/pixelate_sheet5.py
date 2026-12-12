# Snap the full-res crops to a pixel grid with one shared palette.
# usage: pixelate_sheet5.py <cell_px> <tag>   (8.8 = Gemini's own grid; bigger = smaller sprite)
import sys, os; from PIL import Image; import numpy as np
from scipy.cluster.vq import kmeans2
cell = float(sys.argv[1]); tag = sys.argv[2]; K = 32
names = [f'idle_{k}' for k in range(4)] + [f'run_{k}' for k in range(5)]
crops = [np.array(Image.open(f'sheet5/{n}_fixed_full.png')) for n in names]
# shared palette from all opaque pixels
allpx = np.concatenate([c[c[..., 3] > 0][:, :3] for c in crops]).astype(float)
rng = np.random.default_rng(0)
cent, _ = kmeans2(allpx[rng.choice(len(allpx), 60000, replace=False)], K, minit='++', seed=1)
def quant(rgb):
    d = ((rgb[..., None, :] - cent[None, None]) ** 2).sum(-1); return d.argmin(-1)
def fit_phase(gray, axis):
    g = np.abs(np.diff(gray, axis=axis)).sum(1 - axis)
    best = max(((g[np.round(np.arange(ph, len(g) - 1, cell)).astype(int)].mean(), ph)
                for ph in np.arange(0, cell, 0.25)))
    return best[1] + 0.5  # grid line sits between source pixels
out = []
for n, c in zip(names, crops):
    rgb = c[..., :3].astype(float); a = c[..., 3] > 0
    q = quant(rgb)
    if abs(cell - 8.8) < 0.3:
        gray = rgb.mean(-1); px, py = fit_phase(gray, 1), fit_phase(gray, 0)
    else:  # coarser grid: anchor on the feet (bottom) edge
        px, py = 0, c.shape[0] % cell
    xs = np.arange(px - cell, c.shape[1] + cell, cell); ys = np.arange(py - cell, c.shape[0] + cell, cell)
    H, W = len(ys) - 1, len(xs) - 1
    art = np.zeros((H, W, 4), np.uint8)
    for j in range(H):
        y0, y1 = int(max(0, round(ys[j]))), int(min(c.shape[0], round(ys[j + 1])))
        for i in range(W):
            x0, x1 = int(max(0, round(xs[i]))), int(min(c.shape[1], round(xs[i + 1])))
            if y1 <= y0 or x1 <= x0: continue
            aa = a[y0:y1, x0:x1]
            if aa.mean() < 0.5: continue
            vals = q[y0:y1, x0:x1][aa]
            art[j, i, :3] = cent[np.bincount(vals, minlength=K).argmax()].round()
            art[j, i, 3] = 255
    # drop JPEG magenta fringe and specks not attached to the body
    rr, gg, bb = [art[..., i].astype(int) for i in range(3)]
    art[(rr - gg > 60) & (bb - gg > 60), 3] = 0
    from scipy import ndimage
    lab, nl = ndimage.label(art[..., 3] > 0)
    if nl > 1:
        sizes = ndimage.sum(art[..., 3] > 0, lab, range(1, nl + 1))
        art[lab != (sizes.argmax() + 1), 3] = 0
    art[art[..., 3] == 0] = 0
    # trim
    ys_, xs_ = np.nonzero(art[..., 3]); art = art[ys_.min():ys_.max() + 1, xs_.min():xs_.max() + 1]
    Image.fromarray(art).save(f'sheet5/{n}_art_{tag}.png'); out.append(art)
    print(n, art.shape[:2])

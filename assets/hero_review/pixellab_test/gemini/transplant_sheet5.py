# Copy the master frame's (idle_1) helmet antenna and earpiece onto every frame,
# lined up on the top-left corner of the red visor. Works on the full-res crops,
# writes *_fixed_full.png; pixelate_sheet5.py then reads those.
from PIL import Image; import numpy as np
names = [f'idle_{k}' for k in range(4)] + [f'run_{k}' for k in range(5)]
def visor(a):
    r, g, b = [a[..., i].astype(int) for i in range(3)]
    red = (r > 180) & (g < 110) & (b < 90) & (a[..., 3] > 0)
    ys, xs = np.nonzero(red[:300]); return xs.min(), ys.min()
m = np.array(Image.open('sheet5/idle_1_full.png')); mvx, mvy = visor(m)
DX0, DX1, DY0, DY1 = -128, -50, -102, 58
patch = m[mvy + DY0:mvy + DY1, mvx + DX0:mvx + DX1]
for n in names:
    t = np.array(Image.open(f'sheet5/{n}_full.png'))
    if n != 'idle_1':
        vx, vy = visor(t)
        pad = 140  # room for the antenna above / behind the helmet
        T = np.zeros((t.shape[0] + pad, t.shape[1] + pad, 4), np.uint8); T[pad:, pad:] = t
        y0, x0 = vy + pad + DY0, vx + pad + DX0
        reg = T[y0:y0 + patch.shape[0], x0:x0 + patch.shape[1]]
        on = patch[..., 3] > 0
        reg[on] = patch[on]
        ys, xs = np.nonzero(T[..., 3]); t = T[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    Image.fromarray(t).save(f'sheet5/{n}_fixed_full.png')
    print(n, 'done')

# Lay the pixelated frames into strips (feet on one line, visor x locked so the
# head doesn't jitter), then build showcases next to the live diver_e_idle.
import sys; from PIL import Image; import numpy as np
BG = (0x15, 0x13, 0x3A, 255)
def visor_x(a):
    r, g, b = [a[..., i].astype(int) for i in range(3)]
    red = (r > 180) & (g < 110) & (b < 90) & (a[..., 3] > 0)
    return np.nonzero(red[:int(a.shape[0] * 0.4)])[1].min()
def strip(tag, names, size, feet, vxat):
    out = Image.new('RGBA', (size * len(names), size), (0, 0, 0, 0)); frames = []
    for k, n in enumerate(names):
        im = Image.open(f'sheet5/{n}_art_{tag}.png'); a = np.array(im)
        x = vxat - visor_x(a); y = feet + 1 - im.height
        assert x >= 0 and x + im.width <= size and y >= 0, (n, x, y, im.size)
        f = Image.new('RGBA', (size, size), (0, 0, 0, 0)); f.paste(im, (x, y), im)
        out.paste(f, (k * size, 0)); frames.append(f)
    return out, frames
idle = [f'idle_{k}' for k in range(4)]; run = [f'run_{k}' for k in range(5)]
res = {}
for tag, size, feet, vxat in (('game', 80, 71, 40), ('native', 96, 87, 46)):
    for nm, names in (('idle', idle), ('run', run)):
        s, fr = strip(tag, names, size, feet, vxat); s.save(f'sheet5/marine_e_{nm}_{tag}.png'); res[tag, nm] = fr
        gif = [Image.alpha_composite(Image.new('RGBA', f.size, BG), f).resize((size * 4, size * 4), Image.NEAREST) for f in fr]
        gif[0].save(f'sheet5/marine_e_{nm}_{tag}_4x.gif', save_all=True, append_images=gif[1:],
                    duration=250 if nm == 'idle' else 110, loop=0)
live = Image.open('../../../hero/diver_e_idle.png').crop((0, 0, 80, 80))
row = [live, res['game', 'idle'][0], res['game', 'run'][3]]
def pad96(im):
    c = Image.new('RGBA', (96, 96), (0, 0, 0, 0)); c.paste(im, (8, 16), im); return c
row = [pad96(r) for r in row] + [res['native', 'idle'][0], res['native', 'run'][3]]
sc = Image.new('RGBA', (96 * len(row) + 8 * (len(row) + 1), 112), BG)
for i, r in enumerate(row): sc.paste(r, (8 + i * 104, 8), r)
sc.save('sheet5/showcase_sheet5_1x.png'); sc.resize((sc.width * 4, sc.height * 4), Image.NEAREST).save('sheet5/showcase_sheet5_4x.png')
print('ok')

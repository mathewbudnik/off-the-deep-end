# Mock: grip pulled in to x 52 (against the chest), and two code-drawn arms from
# the shoulders to fists on the rifle's pistol grip and handguard. Arms and fists
# are drawn crisp at art resolution after the gun, so they follow any aim.
# Body: the 17-colour test sheet. Rows: aim -30, 0, +30; idle 4 fps, run 10 fps.
import math; from PIL import Image, ImageDraw
from preview import BG
GRIP = (52, 42)
# Per gun: game scale (drawWeapon: min(1.2, span/frameW, 24/frameH*1.2) * GUN_GROW), anchor,
# and where the two fists sit on the sprite (rear on the pistol grip, front on the
# handguard / pump / under-rail), in the gun sprite's own pixels.
GUNS = {
    'plasma_rifle':   dict(w=56, scale=0.698, anchor=(14, 12), rear=(14, 15), front=(38, 14)),
    'plasma_pistol':  dict(w=56, scale=0.464, anchor=(16, 18), rear=(10, 22), front=(34, 21)),
    'trench_shotgun': dict(w=56, scale=0.607, anchor=(17, 15), rear=(14, 16), front=(38, 16)),
    'bolt_sniper':    dict(w=76, scale=0.658, anchor=(14, 14), rear=(15, 15), front=(36, 13)),
}
S, ANCH = 0.698, (14, 12)
import os
# Near (rear) arm sleeve: the lavender one vanished into the lavender torso (Mathew 2026-12-05).
REAR = {'lav': ((0x8B, 0x76, 0xD9), (0xB9, 0xA4, 0xFF)), 'mint': ((0x3F, 0xC9, 0xA4), (0x7C, 0xF5, 0xD0)),
        'dark': ((0x3B, 0x34, 0x56), (0x54, 0x46, 0x9E))}[os.environ.get('REAR', 'mint')]
OUT, SLV, SLV_HI, FIST, FIST_HI = (11, 10, 31), (0x8B, 0x76, 0xD9), (0xB9, 0xA4, 0xFF), (0x3F, 0xC9, 0xA4), (0x7C, 0xF5, 0xD0)
def gpos(px, py, ang, grip, S, ANCH):
    a = math.radians(ang); dx, dy = (px - ANCH[0]) * S, (py - ANCH[1]) * S
    return grip[0] + dx * math.cos(a) - dy * math.sin(a), grip[1] + dx * math.sin(a) + dy * math.cos(a)
def capsule(px, a, b, r, col, W, H):
    (x0, y0), (x1, y1) = a, b; L2 = (x1 - x0) ** 2 + (y1 - y0) ** 2 or 1
    for y in range(H):
        for x in range(W):
            t = max(0, min(1, ((x + .5 - x0) * (x1 - x0) + (y + .5 - y0) * (y1 - y0)) / L2))
            if math.hypot(x + .5 - x0 - t * (x1 - x0), y + .5 - y0 - t * (y1 - y0)) <= r: px[x, y] = col + (255,)
def sleeve(px, a, b, W, H, fill=None, hi=None, elbow=None):
    fill, hi = fill or SLV, hi or SLV_HI
    # two segments with the elbow hanging below the shoulder-to-fist line
    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    e = elbow or (mx - 1, my + 3)
    for p, q in ((a, e), (e, b)): capsule(px, p, q, 2.4, OUT, W, H)
    for p, q in ((a, e), (e, b)): capsule(px, p, q, 1.4, fill, W, H)
    for p, q in ((a, e), (e, b)): capsule(px, (p[0], p[1] - .6), (q[0], q[1] - .6), 0.6, hi, W, H)
def frame(body, ang, bob=0, gname='plasma_rifle'):
    G = GUNS[gname]; S, ANCH = G['scale'], G['anchor']
    src = Image.open(f'../../../hero/hero_weapon_{gname}.png').convert('RGBA'); gun = src.crop((0, 0, G['w'], src.height))
    grip = (GRIP[0], GRIP[1] + bob)  # the gun rides the body's bob (top-of-helmet offset from frame 0)
    W, H = 130, 80
    rear = gpos(*G['rear'], ang, grip, S, ANCH); front = gpos(*G['front'], ang, grip, S, ANCH)
    sh_rear, sh_front = (20 + 48, 34 + bob), (20 + 44, 37 + bob)
    rear = (rear[0] + 20, rear[1]); front = (front[0] + 20, front[1])
    far = Image.new('RGBA', (W, H), (0, 0, 0, 0)); fpx = far.load()
    sleeve(fpx, sh_front, front, W, H)
    c = Image.new('RGBA', (W * 4, H * 4), (0, 0, 0, 0))
    c.paste(body.resize((320, 320), Image.NEAREST), (80, 0))
    c.alpha_composite(far.resize((W * 4, H * 4), Image.NEAREST))
    g = gun.resize((round(gun.width * S * 4), round(gun.height * S * 4)), Image.BILINEAR)
    pad = Image.new('RGBA', (g.width * 3, g.width * 3), (0, 0, 0, 0)); m = pad.width // 2
    pad.paste(g, (int(m - ANCH[0] * S * 4), int(m - ANCH[1] * S * 4)), g)
    pad = pad.rotate(-ang, resample=Image.BILINEAR, center=(m, m))
    big = Image.new('RGBA', (c.width + 2 * pad.width, c.height + 2 * pad.height), (0, 0, 0, 0))
    big.paste(c, (pad.width, pad.height)); big.alpha_composite(pad, (pad.width + (20 + grip[0]) * 4 - m, pad.height + grip[1] * 4 - m))
    c = big.crop((pad.width, pad.height, pad.width + c.width, pad.height + c.height)).resize((W, H), Image.NEAREST)
    arms = Image.new('RGBA', (W, H), (0, 0, 0, 0)); px = arms.load()
    # near arm: upper arm drops from the shoulder, elbow low and back, forearm forward to the grip (an L)
    sleeve(px, sh_rear, rear, W, H, *REAR, elbow=(min(sh_rear[0], rear[0]) - 2, max(sh_rear[1] + 7, rear[1] + 1)))
    for p in (rear, front):
        capsule(px, p, p, 2.9, OUT, W, H); capsule(px, p, p, 2.0, FIST, W, H); px[int(p[0]) - 1, int(p[1]) - 1] = FIST_HI + (255,)
    c.alpha_composite(arms)
    out = Image.new('RGBA', (W, H), BG); out.alpha_composite(c); return out
if __name__ == '__main__':
    W = 130
    for sh, n, ms in (('idle', 4, 250), ('run', 5, 100)):
        src = Image.open(f'diver_e_{sh}_clean.png').convert('RGBA'); frames = []
        top0 = src.crop((0, 0, 80, 80)).getbbox()[1]
        for k in range(n):
            body = src.crop((k * 80, 0, k * 80 + 80, 80)); bob = body.getbbox()[1] - top0
            sheet = Image.new('RGBA', (W * 3, 80 * len(GUNS)), BG)
            for r, gname in enumerate(GUNS):
                for i, ang in enumerate((-30, 0, 30)): sheet.paste(frame(body, ang, bob, gname), (i * W, r * 80))
            frames.append(sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST))
        frames[0].save(f'guns_{sh}_3x.gif', save_all=True, append_images=frames[1:], duration=ms, loop=0)
        frames[0].save(f'guns_{sh}_frame0_3x.png')

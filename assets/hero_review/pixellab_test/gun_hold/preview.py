# Mock of the in-game look for review. Body first, then the gun at the game's scale
# (0.698) hung on grip (58, 42) and rotated to the aim like drawWeapon. Facing left
# at aim 180 the game's result is the east picture mirrored, so that's what we show.
# Rows: live sprite + live gun / glove body + live gun / glove body + gloved gun.
from PIL import Image
S = 0.698; BG = (0x15, 0x13, 0x3A, 255); GRIP = (58, 42); ANCH = (14, 12); W = 4
def render(body, gun, ang, flip):
    canvas = Image.new('RGBA', (120 * W, 80 * W), (0, 0, 0, 0))
    canvas.paste(body.resize((80 * W, 80 * W), Image.NEAREST), (20 * W, 0))
    g = gun.resize((round(gun.width * S * W), round(gun.height * S * W)), Image.BILINEAR)
    pad = Image.new('RGBA', (g.width * 3, g.width * 3), (0, 0, 0, 0)); c = pad.width // 2
    pad.paste(g, (int(c - ANCH[0] * S * W), int(c - ANCH[1] * S * W)), g)
    pad = pad.rotate(-ang, resample=Image.BILINEAR, center=(c, c))
    canvas.alpha_composite(pad, (int((20 + GRIP[0]) * W - c), int(GRIP[1] * W - c))) if False else None
    tmp = Image.new('RGBA', (canvas.width + 2 * pad.width, canvas.height + 2 * pad.height), (0, 0, 0, 0))
    tmp.paste(canvas, (pad.width, pad.height))
    tmp.alpha_composite(pad, (pad.width + (20 + GRIP[0]) * W - c, pad.height + GRIP[1] * W - c))
    canvas = tmp.crop((pad.width, pad.height, pad.width + canvas.width, pad.height + canvas.height))
    out = Image.new('RGBA', canvas.size, BG); out.alpha_composite(canvas)
    out = out.resize((120, 80), Image.NEAREST)
    return out.transpose(Image.FLIP_LEFT_RIGHT) if flip else out
if __name__ == '__main__':
    live = Image.open('../../../hero/diver_e_idle.png').convert('RGBA').crop((0, 0, 80, 80))
    body = Image.open('diver_e_idle_f0_glove.png').convert('RGBA')
    gun = Image.open('../../../hero/hero_weapon_plasma_rifle.png').convert('RGBA')
    gloved = Image.open('plasma_rifle_gloved.png').convert('RGBA')
    rows = [(live, gun), (body, gun), (body, gloved)]
    sheet = Image.new('RGBA', (120 * 4, 80 * 3), BG)
    for r, (b, g) in enumerate(rows):
        for i, (ang, flip) in enumerate(((-35, False), (0, False), (35, False), (0, True))):
            sheet.paste(render(b, g, ang, flip), (i * 120, r * 80))
    sheet.save('showcase_f0_1x.png'); sheet.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).save('showcase_f0_4x.png')
    zoom = Image.new('RGBA', (3 * 70, 50), BG)
    for r in range(3): zoom.paste(sheet.crop((150, r * 80 + 15, 220, r * 80 + 65)), (r * 70, 0))
    zoom.resize((zoom.width * 6, zoom.height * 6), Image.NEAREST).save('showcase_f0_zoom6x.png')

# Side-by-side in-game mock animations, live (top) vs gloves (bottom), at aims
# -30, 0 and +30 degrees. Idle at 4 fps, run at 10 fps, like the manifest.
from PIL import Image
from preview import render, BG
gun = Image.open('../../../hero/hero_weapon_plasma_rifle.png').convert('RGBA')
gloved = Image.open('plasma_rifle_gloved.png').convert('RGBA')
for sh, n, ms in (('idle', 4, 250), ('run', 5, 100)):
    live = Image.open(f'../../../hero/diver_e_{sh}.png').convert('RGBA')
    new = Image.open(f'diver_e_{sh}_glove.png').convert('RGBA')
    frames = []
    for k in range(n):
        sheet = Image.new('RGBA', (360, 160), BG)
        for r, (src, g) in enumerate(((live, gun), (new, gloved))):
            body = src.crop((k * 80, 0, k * 80 + 80, 80))
            for c, ang in enumerate((-30, 0, 30)):
                sheet.paste(render(body, g, ang, False), (c * 120, r * 80))
        frames.append(sheet.resize((360 * 4, 160 * 4), Image.NEAREST))
    frames[0].save(f'anim_{sh}_4x.gif', save_all=True, append_images=frames[1:], duration=ms, loop=0)
    frames[0].save(f'anim_{sh}_frame0_4x.png')
print('ok')

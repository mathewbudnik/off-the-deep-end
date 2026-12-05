# Copy of hero_weapon_plasma_rifle with two gloves painted on (rear hand on the
# pistol grip, front hand on the handguard). The gun is drawn over the body and
# rotates with the aim, so hands on it stay on the gun at every angle
# (Enter the Gungeon's floating hands). Colours from the diver's own gloves.
from PIL import Image
C = {'O': (1, 1, 10), 'L': (0xcd, 0xff, 0xff), 'M': (0xa5, 0xd1, 0xd1), 'D': (0x71, 0x94, 0x94)}
FIST = [".OOOO..",
        "OLLMMO.",
        "OLMMMDO",
        "OMMMDDO",
        "OMMDDDO",
        ".OOOOO."]
g = Image.open('../../../hero/hero_weapon_plasma_rifle.png').convert('RGBA'); px = g.load()
for (x0, y0) in ((11, 12), (36, 11)):
    for j, row in enumerate(FIST):
        for i, ch in enumerate(row):
            if ch != '.': px[x0 + i, y0 + j] = C[ch] + (255,)
g.save('plasma_rifle_gloved.png')

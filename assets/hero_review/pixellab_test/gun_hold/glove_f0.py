# Idle frame 0 of the live diver_e_idle: erase the raised pointing hand and put a
# closed glove at the game's grip point (58, 42). Colours are all taken from the
# sprite itself. Draft for review; writes only into this folder.
from PIL import Image
C = {'O': (1, 1, 10), 'L': (0xcd, 0xff, 0xff), 'M': (0xa5, 0xd1, 0xd1), 'D': (0x71, 0x94, 0x94),
     'P': (0x74, 0x60, 0xae), 'Q': (0x9b, 0x80, 0xe9)}
X0, Y0 = 52, 35
STAMP = [
    "...OO......",
    "..OMDO.....",
    ".OMMDO.....",
    ".OQMMDOO...",
    "..OPPOLLO..",
    "...OOLMMLO.",
    "...OLMMMDO.",
    "...OMMDDDO.",
    "...OMDDDO..",
    "....OOOO...",
]
def apply(f, arm=True):
    # arm=False: the frame's own forearm already reaches the grip height (run 0, 1); stamp the glove only
    px = f.load()
    for y in range(28, 46):
        for x in range(55, 70): px[x, y] = (0, 0, 0, 0)
    for j, row in enumerate(STAMP):
        if not arm and j < 4: continue
        for i, ch in enumerate(row):
            if ch != '.': px[X0 + i, Y0 + j] = C[ch] + (255,)
    return f
if __name__ == '__main__':
    src = Image.open('../../../hero/diver_e_idle.png').convert('RGBA')
    apply(src.crop((0, 0, 80, 80))).save('diver_e_idle_f0_glove.png')

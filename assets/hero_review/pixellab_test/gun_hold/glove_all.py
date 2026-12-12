# Apply glove_f0's edit (raised hand removed, closed glove at the fixed grip
# 58,42) to every frame of the live idle and run sheets. The game clamps the gun
# to y 42 on every frame, so the glove stays put while the body bobs.
from PIL import Image
from glove_f0 import apply
for sh, n in (('idle', 4), ('run', 5)):
    src = Image.open(f'../../../hero/diver_e_{sh}.png').convert('RGBA')
    out = Image.new('RGBA', src.size, (0, 0, 0, 0))
    for k in range(n):
        out.paste(apply(src.crop((k * 80, 0, k * 80 + 80, 80)), arm=not (sh == 'run' and k in (0, 1))), (k * 80, 0))
    out.save(f'diver_e_{sh}_glove.png')

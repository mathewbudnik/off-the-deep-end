# Speckle cleanup on the 17-colour sheets (palette17.py output).
# 1. Lone pixels: a pixel with no same-colour 4-neighbour takes the colour most of
#    its 8 neighbours share (at least 4 of them), unless it is a visor, glint or
#    warning-light colour, which are meant to be single pixels.
# 2. Black specks inside the body (at most 2 black neighbours) take the darkest
#    shade of the part around them ("selout"); the silhouette and solid black
#    areas such as the respirator and part gaps stay black.
import sys, collections; from PIL import Image
H = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
BLACK = {H('0B0A1F'), H('151324')}
KEEP = {H('FF4500'), H('C42B00'), H('FFFFFF'), H('D9FFF3')}
DARK = {  # part colour -> its darkest shade, used for inner lines
    **{H(c): H('1B3E45') for c in ('7CF5D0', '3FC9A4', 'D9FFF3', '1B3E45')},
    **{H(c): H('2A253E') for c in ('B9A4FF', '8B76D9', '54469E', '3B3456', '2A253E', '1F1B30')},
    **{H(c): H('2A253E') for c in ('8A93A6', '5A6070')},
}
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1)); N8 = N4 + ((1, 1), (1, -1), (-1, 1), (-1, -1))
def clean(f):
    W, Hh = f.size
    for _ in range(2):
        px = f.load(); src = f.copy(); s = src.load()
        get = lambda x, y: s[x, y] if 0 <= x < W and 0 <= y < Hh else (0, 0, 0, 0)
        for y in range(Hh):
            for x in range(W):
                p = s[x, y]
                if not p[3] or p[:3] in BLACK or p[:3] in KEEP: continue
                if any(get(x + dx, y + dy)[:4] == p for dx, dy in N4): continue
                cnt = collections.Counter(get(x + dx, y + dy)[:3] for dx, dy in N8
                                          if get(x + dx, y + dy)[3] and get(x + dx, y + dy)[:3] not in BLACK)
                if cnt and cnt.most_common(1)[0][1] >= 3: px[x, y] = cnt.most_common(1)[0][0] + (255,)
    px = f.load(); src = f.copy(); s = src.load()
    get = lambda x, y: s[x, y] if 0 <= x < W and 0 <= y < Hh else (0, 0, 0, 0)
    for y in range(Hh):
        for x in range(W):
            p = s[x, y]
            if not p[3] or p[:3] not in BLACK: continue
            if not all(get(x + dx, y + dy)[3] for dx, dy in N8): continue   # touches outside: silhouette
            if sum(get(x + dx, y + dy)[:3] in BLACK for dx, dy in N8) > 2: continue  # solid black areas (respirator, gaps) stay
            cnt = collections.Counter(DARK[get(x + dx, y + dy)[:3]] for dx, dy in N8 if get(x + dx, y + dy)[:3] in DARK)
            if cnt: px[x, y] = cnt.most_common(1)[0][0] + (255,)
    return f
if __name__ == '__main__':
    for src, dst in zip(sys.argv[1::2], sys.argv[2::2]):
        im = Image.open(src).convert('RGBA'); out = Image.new('RGBA', im.size, (0, 0, 0, 0))
        for k in range(im.width // 80):
            out.paste(clean(im.crop((k * 80, 0, k * 80 + 80, 80))), (k * 80, 0))
        out.save(dst)

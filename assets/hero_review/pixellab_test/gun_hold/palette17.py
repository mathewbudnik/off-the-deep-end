# Cleanup-plan step 1 test: map every colour to the 17-colour channel palette by
# part family (hue), then by brightness within the family. Whole-colour mapping
# only; no pixel is moved. The grey-teal suit trim goes onto the mint ramp so the
# suit reads as one colour instead of mint + grey + teal fighting each other.
import sys, colorsys; from PIL import Image
H = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
def pick(c):
    h, s, v = colorsys.rgb_to_hsv(*[x / 255 for x in c])
    if v < 0.10: return '0B0A1F'
    if v < 0.16: return '151324'
    if (h < 0.09 or h > 0.94) and s > 0.5:                      # visor / warning lights
        return 'FF4500' if v > 0.88 else 'C42B00' if v > 0.55 else '3B3456'
    if 0.40 <= h <= 0.52:                                        # mint suit and grey-teal trim
        if v > 0.93 and s < 0.3: return 'D9FFF3'
        if s >= 0.3: return '7CF5D0' if v > 0.9 else '3FC9A4' if v > 0.65 else '1B3E45'
        return 'D9FFF3' if v > 0.88 else '7CF5D0' if v > 0.72 else '3FC9A4' if v > 0.56 else '1B3E45'
    if 0.68 <= h <= 0.75 and s > 0.38:                           # lavender accent, then undersuit
        return ('B9A4FF' if v > 0.88 else '8B76D9' if v > 0.72 else '54469E' if v > 0.56
                else '3B3456' if v > 0.44 else '2A253E' if v > 0.32 else '1F1B30')
    if s < 0.08 and v > 0.85: return 'D9FFF3'                    # white glints
    if 0.53 <= h <= 0.70:                                        # grey-blue metal and dark rubber
        return ('D9FFF3' if v > 0.86 else '8A93A6' if v > 0.58 else '5A6070' if v > 0.44
                else '3B3456' if v > 0.3 else '2A253E' if v > 0.19 else '1F1B30')
    return '8A93A6' if v > 0.55 else '5A6070' if v > 0.4 else '2A253E'   # olive straps, brown
if __name__ == '__main__':
    for src, dst in zip(sys.argv[1::2], sys.argv[2::2]):
        im = Image.open(src).convert('RGBA'); px = im.load()
        for y in range(im.height):
            for x in range(im.width):
                p = px[x, y]
                if p[3]: px[x, y] = H(pick(p[:3])) + (255,)
        im.save(dst)

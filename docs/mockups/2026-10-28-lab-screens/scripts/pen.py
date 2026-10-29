# A red ballpoint pen as pixel art, drawn horizontally then rotated; returns an RGBA image at 1x.
from PIL import Image, ImageDraw
def pen(angle):
    L = 78; im = Image.new("RGBA", (L + 8, 14), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    ink = (7, 6, 15)
    # barrel
    d.rectangle((14, 3, 66, 10), fill=(200, 40, 52)); d.line((14, 4, 66, 4), fill=(255, 120, 120)); d.line((14, 9, 66, 9), fill=(130, 20, 34))
    d.rectangle((14, 3, 66, 10), outline=ink)
    # cap end and clicker
    d.rectangle((66, 3, 74, 10), fill=(160, 28, 40), outline=ink); d.rectangle((74, 5, 79, 8), fill=(200, 196, 214), outline=ink)
    # pocket clip
    d.rectangle((52, 1, 70, 3), fill=(220, 216, 230), outline=ink)
    # rubber grip and cone
    d.rectangle((8, 4, 14, 9), fill=(40, 34, 60), outline=ink)
    for x in (9, 11, 13): d.line((x, 4, x, 9), fill=(70, 62, 96))
    d.polygon([(8, 4), (8, 9), (2, 7), (2, 6)], fill=(220, 216, 230), outline=ink)
    d.point((1, 6), fill=ink); d.point((1, 7), fill=ink)
    return im.rotate(angle, expand=True, resample=Image.NEAREST)

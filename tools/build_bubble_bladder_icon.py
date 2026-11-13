"""Bubble Bladder's icon (dash split, Mathew 2026-11-12): a fleshy sac, tied at the neck, holding three mint bubbles, one per
dash it can hold. Code-drawn (no source art): shapes drawn 8x large, scaled down to 32 px, alpha cut hard, then a 1 px ink
outline, matching the 32 px Gemini item icons (outlined, top-left light, no background).

Usage: python3 tools/build_bubble_bladder_icon.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/icons/icon_bubble-bladder.png"
S, K = 32, 8  # icon size, supersample
INK = (7, 6, 15, 255)  # palette.js ink
FLESH, FLESH_SH, FLESH_HI = (247, 150, 150, 255), (196, 92, 112, 255), (255, 214, 205, 255)
TIE = (150, 64, 88, 255)
RIM = (26, 92, 96, 255)
MINT, MINT_SH, MINT_HI = (124, 245, 208, 255), (63, 201, 164, 255), (232, 255, 250, 255)  # palette.js hero main/shade/glint


def big():
    im = Image.new("RGBA", (S * K, S * K), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    e = lambda x0, y0, x1, y1, c: d.ellipse([x0 * K, y0 * K, x1 * K, y1 * K], fill=c)
    # the sac, its shade low-right and a sheen top-left
    e(4, 8, 28, 30, FLESH_SH)
    e(4, 7.5, 26.5, 28.5, FLESH)
    e(7, 10, 13, 15, FLESH_HI)
    # the neck and its knot
    d.polygon([(13 * K, 9 * K), (19 * K, 9 * K), (17.5 * K, 4.5 * K), (14.5 * K, 4.5 * K)], fill=FLESH)
    e(12.5, 2, 19.5, 6, TIE)
    # three bubbles, one per dash held
    for cx, cy, r in ((11, 21.5, 3.8), (21, 21.5, 3.8), (16, 13.5, 3.8)):
        e(cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1, RIM)  # a dark rim keeps the three apart at 32 px
        e(cx - r, cy - r, cx + r, cy + r, MINT_SH)
        e(cx - r, cy - r, cx + r - 1, cy + r - 1, MINT)
        e(cx - r + 1.2, cy - r + 1.2, cx - r + 3.2, cy - r + 3.2, MINT_HI)
    return im


def main():
    s = big().resize((S - 2, S - 2), Image.Resampling.BOX)
    a = s.getchannel("A").point(lambda v: 255 if v >= 110 else 0)
    rgb = s.convert("RGB").quantize(colors=16, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
    rgb.putalpha(a)
    body = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    body.alpha_composite(rgb, (1, 1))
    ring = body.getchannel("A").filter(ImageFilter.MaxFilter(3))
    out = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    out.paste(Image.new("RGBA", (S, S), INK), (0, 0), ring)
    out.alpha_composite(body)
    out.save(OUT)
    print("wrote", OUT.relative_to(ROOT))


if __name__ == "__main__":
    main()

"""Screen plates from Gemini's text-free art (Mathew, 2026-11-11; brief docs/2026-11-11-screen-plates-brief.md).

Raw images: assets/ui/review/plates_raw/p0.jpg (the magenta parts sheet) and p1-p6.jpg (1536x2752 plates).
Each plate is cropped evenly at the sides to the phone's 390:844 shape, area-downscaled to 390x844 and cut to a
limited palette with no dither, so its pixels stay hard. Mechanical clean-up only; nothing is painted.

Usage: python3 tools/build_screen_plates.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "assets/ui/review/plates_raw"
OUT = ROOT / "assets/ui/scenes"
W, H, COLOURS = 390, 844, 96
PLATES = {"p1": "debrief", "p2": "autopsy", "p3": "lab_scene", "p4": "lab_after", "p5": "dossier", "p6": "intake_desk"}


def plate(src):
    im = Image.open(src).convert("RGB")
    cw = round(im.height * W / H)
    x0 = (im.width - cw) // 2
    im = im.crop((x0, 0, x0 + cw, im.height)).resize((W, H), Image.Resampling.BOX)
    return im.quantize(colors=COLOURS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")


if __name__ == "__main__":
    for key, name in PLATES.items():
        out = OUT / f"{name}.png"
        plate(RAW / f"{key}.jpg").save(out)
        print(out.relative_to(ROOT))

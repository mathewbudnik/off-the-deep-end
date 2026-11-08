#!/usr/bin/env python3
"""
craft_masterpiece_gulp.py
Builds the definitive, 100% anatomically faithful Maw Gulp (boss_amalgam_gulp.png)
using seamless authentic sprite manipulation.
"""
import os
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
MUTANTS_DIR = os.path.join(REPO_ROOT, "assets", "mutants")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

flinch_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_flinch.png")).convert("RGBA")
move_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_move.png")).convert("RGBA")

flinch_recoil = flinch_img.crop((160, 0, 320, 160))
move_f1 = move_img.crop((160, 0, 320, 160))
move_f2 = move_img.crop((320, 0, 480, 160))
move_f4 = move_img.crop((640, 0, 800, 160))

PAL = {
    "ink": (7, 6, 15, 255),            # #07060F comic outline
    "white": (255, 255, 255, 255),      # #FFFFFF pure white glint/spark
    "abyss": (11, 10, 31, 255),        # #0B0A1F oral abyss
    "deep": (21, 19, 58, 255),         # #15133A
    "crit": (255, 224, 58, 255),       # #FFE03A kinetic spark yellow
    "water": (159, 232, 255, 255),     # #9FE8FF cavitation water
    "v_bright": (133, 38, 254, 255),   # #8526FE crown bright royal violet
    "v_dark": (77, 63, 99, 255),       # #4D3F63 deep plum shadow
    "plum": (111, 90, 134, 255),       # #6F5A86 mutant[0] plum
    "trans": (0, 0, 0, 0)
}

def clean_binary(img):
    pix = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a < 128:
                pix[x, y] = (0, 0, 0, 0)
            else:
                pix[x, y] = (r, g, b, 255)
    return img

def build_masterpiece_gulp():
    fw, fh = 160, 160
    sheet = Image.new("RGBA", (fw * 4, fh), PAL["trans"])

    # FRAME 0: Inhale / Windup
    f0 = flinch_recoil.copy()
    d0 = ImageDraw.Draw(f0)
    for p1, p2 in [((156, 68), (128, 80)), ((158, 76), (126, 82)), ((159, 84), (124, 83)), ((158, 92), (126, 85)), ((155, 100), (128, 86))]:
        d0.line([p1, p2], fill=PAL["water"], width=1)
        d0.point(p2, fill=PAL["white"])
    sheet.paste(f0, (0, 0))

    # FRAME 1: Gaping Maw Lunge
    f1 = move_f2.copy()
    d1 = ImageDraw.Draw(f1)
    for sy, sx in [(64, 154), (74, 158), (84, 157), (94, 159), (102, 153)]:
        d1.line([(sx, sy), (126, 82)], fill=PAL["water"], width=1)
        d1.point((126, 82), fill=PAL["white"])
    sheet.paste(f1, (fw, 0))

    # FRAME 2: The Clamp Bite
    f2 = Image.new("RGBA", (fw, fh), PAL["trans"])
    base_px = move_f1.load()
    
    # 1. Base body (shift entire sprite +3px X for forward lunge)
    lunge = 3
    for y in range(fh):
        for x in range(fw):
            p = base_px[x, y]
            if p[3] > 0:
                nx = x + lunge
                if 0 <= nx < fw:
                    f2.putpixel((nx, y), p)

    # Clear ghost chimney at top before shifting upper head down
    for y in range(32, 42):
        for x in range(112 + lunge, 132 + lunge):
            f2.putpixel((x, y), PAL["trans"])

    # 2. Upper head shifted DOWN 4px
    for y in range(35, 85):
        for x in range(88, 142):
            w = max(0.0, min(1.0, (x - 88.0) / 16.0))
            src_y = int(round(y - (4 * w)))
            if 35 <= src_y <= 80 and src_y < fh:
                p = base_px[x, src_y]
                if p[3] > 0:
                    nx = x + lunge
                    if 0 <= nx < fw:
                        f2.putpixel((nx, y), p)

    # 3. Lower jaw shifted UP 4px
    for y in range(74, 108):
        for x in range(90, 142):
            w = max(0.0, min(1.0, (x - 88.0) / 16.0))
            src_y = int(round(y - (-4 * w)))
            if 80 <= src_y <= 108 and src_y < fh:
                p = base_px[x, src_y]
                if p[3] > 0:
                    nx = x + lunge
                    if 0 <= nx < fw:
                        f2.putpixel((nx, y), p)

    # Sparks and shock arc
    d2 = ImageDraw.Draw(f2)
    sparks = [(124 + lunge, 78), (129 + lunge, 77), (135 + lunge, 79), (140 + lunge, 78)]
    for sx, sy in sparks:
        d2.point((sx, sy), fill=PAL["white"])
        d2.point((sx + 1, sy), fill=PAL["crit"])
        d2.point((sx - 1, sy), fill=PAL["crit"])
        d2.point((sx, sy - 1), fill=PAL["crit"])
        d2.point((sx, sy + 1), fill=PAL["crit"])
    d2.arc([140 + lunge, 64, 156 + lunge, 94], -1.1, 1.1, fill=PAL["water"], width=2)
    d2.arc([145 + lunge, 69, 154 + lunge, 89], -0.7, 0.7, fill=PAL["white"], width=1)
    sheet.paste(f2, (fw * 2, 0))

    # FRAME 3: Slack-jaw Punish Recovery
    f3 = move_f4.copy()
    d3 = ImageDraw.Draw(f3)
    # Drool dripping from lower teeth
    for dx in [116, 122, 128, 134]:
        d3.line([(dx, 94), (dx, 110)], fill=PAL["plum"], width=1)
        d3.point((dx, 111), fill=PAL["water"])
        d3.point((dx, 112), fill=PAL["white"])
    # Half-lidded tired eyelids
    d3.line([(108, 60), (122, 60)], fill=PAL["ink"], width=1)
    d3.line([(112, 64), (119, 64)], fill=PAL["ink"], width=1)
    # Steam venting from chimney
    d3.point((121, 42), fill=PAL["white"])
    d3.point((122, 38), fill=PAL["water"])
    d3.point((123, 34), fill=PAL["white"])
    sheet.paste(f3, (fw * 3, 0))

    clean_binary(sheet)
    return sheet

if __name__ == "__main__":
    sheet = build_masterpiece_gulp()
    out_path = os.path.join(MUTANTS_DIR, "boss_amalgam_gulp.png")
    sheet.save(out_path)
    print("Saved boss_amalgam_gulp.png")
    preview = sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST)
    preview.save(os.path.join(ARTIFACT_DIR, "masterpiece_gulp_2x.png"))
    print("Saved masterpiece_gulp_2x.png")

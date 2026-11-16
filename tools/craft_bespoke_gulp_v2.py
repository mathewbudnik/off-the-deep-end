#!/usr/bin/env python3
"""
craft_bespoke_gulp_v2.py
Uses authentic base frames from move and flinch to craft seamless, zero-tear
Maw Gulp animation for The Amalgam (boss_amalgam_gulp.png).
"""
import os
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
MUTANTS_DIR = os.path.join(REPO_ROOT, "assets", "mutants")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

idle_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_idle.png")).convert("RGBA")
flinch_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_flinch.png")).convert("RGBA")
move_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_move.png")).convert("RGBA")

# Extract approved authentic frames:
flinch_recoil = flinch_img.crop((160, 0, 320, 160))
move_f0 = move_img.crop((0, 0, 160, 160))
move_f1 = move_img.crop((160, 0, 320, 160))
move_f2 = move_img.crop((320, 0, 480, 160)) # Peak lunge
move_f4 = move_img.crop((640, 0, 800, 160)) # Low slump

PAL = {
    "ink": (7, 6, 15, 255),            # #07060F near-black comic outline
    "white": (255, 255, 255, 255),      # #FFFFFF pure white glint/spark
    "abyss": (11, 10, 31, 255),        # #0B0A1F oral abyss
    "deep": (21, 19, 58, 255),         # #15133A
    "plate": (35, 32, 85, 255),        # #232055 dark armor plate
    "edge": (47, 43, 107, 255),        # #2F2B6B armor midtone
    "sheen": (58, 76, 143, 255),       # #3A4C8F armor highlight
    "crit": (255, 224, 58, 255),       # #FFE03A kinetic spark yellow
    "water": (159, 232, 255, 255),     # #9FE8FF cavitation water
    "v_bright": (133, 38, 254, 255),   # #8526FE crown bright royal violet
    "v_mid": (105, 57, 164, 255),      # #6939A4 royal violet midtone
    "v_dark": (77, 63, 99, 255),       # #4D3F63 deep plum shadow
    "v_deep": (30, 14, 43, 255),       # #1E0E2B near-black abyss plum
    "plum": (111, 90, 134, 255),       # #6F5A86 mutant[0] plum
    "bone": (205, 191, 174, 255),      # #CDBFAE mutant[3] bone ivory
    "bone_hi": (244, 241, 232, 255),   # #F4F1E8 bone highlight
    "flesh": (176, 143, 138, 255),     # #B08F8A mutant[4] flesh
    "steel": (156, 147, 181, 255),     # #9C93B5 mutant[5] steel lilac
    "eye_green": (134, 255, 249, 255), # #86FFF9 glowing green eyes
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

def build_gulp_v2():
    fw, fh = 160, 160
    sheet = Image.new("RGBA", (fw * 4, fh), PAL["trans"])

    # -------------------------------------------------------------
    # FRAME 0: Inhale / Windup (Telegraph)
    # -------------------------------------------------------------
    # Flinch recoil: Body pulls back, chest arches, mouth primed open
    f0 = flinch_recoil.copy()
    d0 = ImageDraw.Draw(f0)
    suction_lines = [
        ((156, 68), (128, 80)),
        ((158, 76), (126, 82)),
        ((159, 84), (124, 83)),
        ((158, 92), (126, 85)),
        ((155, 100), (128, 86)),
    ]
    for p1, p2 in suction_lines:
        d0.line([p1, p2], fill=PAL["water"], width=1)
        d0.point(p2, fill=PAL["white"])
    sheet.paste(f0, (0, 0))

    # -------------------------------------------------------------
    # FRAME 1: Gaping Maw (Peak Lunge & Maximum Aperture)
    # -------------------------------------------------------------
    # Move frame 2: High lunge forward, terrifying open maw
    f1 = move_f2.copy()
    d1 = ImageDraw.Draw(f1)
    
    # Deepen oral void inside the throat (x: 104..118, y: 76..88)
    d1.ellipse([104, 76, 118, 88], fill=PAL["ink"])
    d1.ellipse([106, 78, 116, 86], fill=PAL["abyss"])
    d1.ellipse([108, 80, 113, 84], fill=PAL["v_dark"])

    # Violent suction vortex lines pulling inward from front (+X)
    for sy, sx in [(62, 154), (72, 158), (82, 157), (92, 159), (102, 153)]:
        d1.line([(sx, sy), (125, 82)], fill=PAL["water"], width=1)
        d1.point((125, 82), fill=PAL["white"])
    sheet.paste(f1, (fw, 0))

    # -------------------------------------------------------------
    # FRAME 2: The Violent Clamp Bite (Snap Clamp, Interlocking Teeth)
    # -------------------------------------------------------------
    # We take move_f1 (forward lunge), shift the entire sprite +3px (+X),
    # and clamp the jaws tight by bringing the upper and lower teeth together!
    f2 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d2 = ImageDraw.Draw(f2)
    
    # Paste move_f1 shifted +3px X
    f2.paste(move_f1, (3, 0), move_f1)
    
    # Now clamp the mouth:
    # In move_f1, the mouth opening is at x: 105..136, y: 76..92 (shifted to x: 108..139)
    # Upper teeth are at y: 74..78. Lower teeth are at y: 88..94.
    # To clamp shut: we bridge the gap between y: 78 and 88 with interlocking teeth!
    # Lower jaw teeth snap UP to meet upper teeth:
    for tx in range(112, 138, 4):
        # Interlocking ivory teeth
        # Upper tooth pointing DOWN
        d2.polygon([(tx, 76), (tx + 2, 83), (tx + 4, 76)], fill=PAL["bone"])
        d2.line([(tx, 76), (tx + 2, 83)], fill=PAL["bone_hi"])
        # Lower tooth pointing UP
        d2.polygon([(tx + 2, 89), (tx + 4, 82), (tx + 6, 89)], fill=PAL["bone"])
        d2.line([(tx + 2, 89), (tx + 4, 82)], fill=PAL["bone_hi"])

    # Mouth line clamped dark seam behind teeth
    d2.line([(108, 83), (139, 83)], fill=PAL["ink"], width=2)
    
    # Re-draw the teeth highlights so they pop
    for tx in range(112, 138, 4):
        d2.point((tx + 2, 83), fill=PAL["white"])
        d2.point((tx + 4, 82), fill=PAL["white"])

    # Kinetic impact flash sparks bursting from the clamp!
    sparks = [(116, 83), (124, 82), (132, 84), (139, 83), (144, 82)]
    for sx, sy in sparks:
        d2.point((sx, sy), fill=PAL["white"])
        d2.point((sx + 1, sy), fill=PAL["crit"])
        d2.point((sx - 1, sy), fill=PAL["crit"])
        d2.point((sx, sy - 1), fill=PAL["crit"])
        d2.point((sx, sy + 1), fill=PAL["crit"])

    # Forward cavitation shockwave arc
    d2.arc([142, 68, 158, 98], -1.1, 1.1, fill=PAL["water"], width=2)
    d2.arc([147, 73, 156, 93], -0.7, 0.7, fill=PAL["white"], width=1)
    sheet.paste(f2, (fw * 2, 0))

    # -------------------------------------------------------------
    # FRAME 3: Slack-jaw Punish Recovery (Exhausted Slump, Drool)
    # -------------------------------------------------------------
    # move_f4 is the low slump pose!
    f3 = move_f4.copy()
    d3 = ImageDraw.Draw(f3)

    # In move_f4, the mouth is naturally agape, but let's make it look exhausted and slack:
    # 1. Viscous drool / saliva threads dripping from teeth to deck
    # Lower jaw teeth in move_f4 are around x: 110..134, y: 92..96
    for dx in [116, 122, 128, 134]:
        d3.line([(dx, 94), (dx, 110)], fill=PAL["plum"], width=1)
        d3.point((dx, 111), fill=PAL["water"])
        d3.point((dx, 112), fill=PAL["white"])

    # 2. Tired eyelids over cyan eyes (eyes are at x: 106..122, y: 56..64)
    d3.line([(108, 60), (122, 60)], fill=PAL["ink"], width=1)
    d3.line([(112, 64), (119, 64)], fill=PAL["ink"], width=1)

    # 3. Exhausted bubbles venting from chimney
    d3.point((121, 42), fill=PAL["white"])
    d3.point((122, 38), fill=PAL["water"])
    d3.point((123, 34), fill=PAL["white"])
    sheet.paste(f3, (fw * 3, 0))

    clean_binary(sheet)
    return sheet

if __name__ == "__main__":
    sheet = build_gulp_v2()
    out_path = os.path.join(MUTANTS_DIR, "boss_amalgam_gulp.png")
    sheet.save(out_path)
    print("Saved bespoke boss_amalgam_gulp.png")
    
    # Save 2x preview
    preview = sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST)
    preview.save(os.path.join(ARTIFACT_DIR, "bespoke_gulp_v2_2x.png"))
    print("Saved bespoke_gulp_v2_2x.png")

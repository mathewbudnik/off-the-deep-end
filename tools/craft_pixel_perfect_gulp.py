#!/usr/bin/env python3
"""
craft_pixel_perfect_gulp.py
Crafts bespoke, 100% anatomically faithful pixel art for The Amalgam's Maw Gulp (boss_amalgam_gulp.png):
- Frame 0: Inhale / Windup (Body recoils back, head rears, suction streams draw into real mouth)
- Frame 1: Gaping Maw (Upper jaw tilts up, lower jaw unhinges down, throat expands, teeth prominent)
- Frame 2: Violent Clamp Bite (Lunge forward +X, jaws snap tight with interlocking teeth and impact sparks)
- Frame 3: Slack-jaw Punish Recovery (Slumped exhausted posture, jaw hangs loose, drool drips from teeth, heavy eyelids)
"""

import os
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
MUTANTS_DIR = os.path.join(REPO_ROOT, "assets", "mutants")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

idle_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_idle.png")).convert("RGBA")
flinch_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_flinch.png")).convert("RGBA")
move_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_move.png")).convert("RGBA")

flinch_f1 = flinch_img.crop((160, 0, 320, 160))
move_f0 = move_img.crop((0, 0, 160, 160))
move_f1 = move_img.crop((160, 0, 320, 160))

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
    
    # Amalgam Royal Violet & Plum Tones
    "v_bright": (133, 38, 254, 255),   # #8526FE crown bright royal violet
    "v_mid": (105, 57, 164, 255),      # #6939A4 royal violet midtone
    "v_dark": (77, 63, 99, 255),       # #4D3F63 deep plum shadow
    "v_deep": (30, 14, 43, 255),       # #1E0E2B near-black abyss plum
    "v_glow": (192, 107, 255, 255),    # #C06BFF nanite/glow violet
    "v_light": (185, 164, 255, 255),   # #B9A4FF lilac highlight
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

def build_gulp_animation():
    fw, fh = 160, 160
    sheet = Image.new("RGBA", (fw * 4, fh), PAL["trans"])
    
    # -------------------------------------------------------------
    # FRAME 0: Inhale / Windup (Telegraph)
    # -------------------------------------------------------------
    # Base is flinch_f1 (recoiled back, mouth primed open)
    f0 = flinch_f1.copy()
    d0 = ImageDraw.Draw(f0)
    
    # Inhale cavitation streaks drawing directly into the mouth cavity (x=115, y=82) from front-right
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
    # FRAME 1: Gaping Maw (Unhinged Jaws, Maximum Aperture)
    # -------------------------------------------------------------
    # We take the idle sprite, and articulate the jaws:
    # Upper skull tilts up-back; Lower jaw drops down;
    # Throat cavity stretches vertically with deep abyss and fleshy folds.
    f1 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d1 = ImageDraw.Draw(f1)
    
    base_px = idle_img.load()
    
    # 1. Base body / torso shell / tentacles (everything except the head parts)
    for y in range(fh):
        for x in range(fw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            # Keep everything that is torso/shell/tentacles
            # Head is roughly x >= 90 and 38 <= y <= 118
            if not (x >= 88 and 38 <= y <= 116):
                f1.putpixel((x, y), p)

    # 2. Oral cavern backdrop (so when jaws part, throat expands seamlessly)
    # The mouth cavity connects between upper jaw (raised) and lower jaw (lowered)
    # We draw smooth organic throat tissue and abyss hole
    d1.ellipse([98, 70, 126, 96], fill=PAL["ink"])
    d1.ellipse([102, 73, 122, 93], fill=PAL["abyss"])
    d1.ellipse([104, 76, 118, 90], fill=PAL["v_deep"])
    d1.ellipse([106, 79, 115, 87], fill=PAL["v_dark"])

    # 3. Lower jaw (chin, lower teeth, lower lip) shifted DOWN +4px and forward +1px
    for y in range(fh):
        for x in range(fw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            # Lower jaw region: x >= 90 and 84 <= y <= 116
            if x >= 90 and 84 <= y <= 116:
                ny = y + 4
                nx = x + 1
                if 0 <= nx < fw and 0 <= ny < fh:
                    f1.putpixel((nx, ny), p)

    # 4. Upper head & snout (eyes, upper teeth, crest) shifted UP -3px and back -1px
    for y in range(fh):
        for x in range(fw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            # Upper head region: x >= 88 and 38 <= y <= 83
            if x >= 88 and 38 <= y <= 83:
                ny = y - 3
                nx = x - 1
                if 0 <= nx < fw and 0 <= ny < fh:
                    f1.putpixel((nx, ny), p)

    # 5. Organic neck collar patch to guarantee smooth connection at x: 84..92
    for y in range(40, 115):
        for x in range(82, 92):
            p = base_px[x, y]
            if p[3] > 0:
                f1.putpixel((x, y), p)

    # Violent intake rush lines
    for sy, sx in [(66, 156), (74, 159), (84, 158), (94, 159), (102, 155)]:
        d1.line([(sx, sy), (128, 84)], fill=PAL["water"], width=1)
        d1.point((128, 84), fill=PAL["white"])
    sheet.paste(f1, (fw, 0))

    # -------------------------------------------------------------
    # FRAME 2: Violent Clamp Bite (Snap Clamp, Interlocking Teeth)
    # -------------------------------------------------------------
    # The creature lunges forward +4px (+X).
    # Upper jaw snaps DOWN (+4px Y), Lower jaw snaps UP (-4px Y).
    # Mouth closes tight! Teeth interlock, kinetic impact sparks burst!
    f2 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d2 = ImageDraw.Draw(f2)
    
    lunge_x = 4
    
    # Draw body shifted forward +lunge_x
    for y in range(fh):
        for x in range(fw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            if not (x >= 88 and 38 <= y <= 116):
                nx = x + lunge_x
                if 0 <= nx < fw:
                    f2.putpixel((nx, y), p)

    # Lower jaw snapped UP -3px and forward +lunge_x
    for y in range(fh):
        for x in range(fw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            if x >= 90 and 84 <= y <= 116:
                nx = x + lunge_x
                ny = y - 3
                if 0 <= nx < fw and 0 <= ny < fh:
                    f2.putpixel((nx, ny), p)

    # Upper jaw snapped DOWN +3px and forward +lunge_x
    for y in range(fh):
        for x in range(fw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            if x >= 88 and 38 <= y <= 83:
                nx = x + lunge_x
                ny = y + 3
                if 0 <= nx < fw and 0 <= ny < fh:
                    f2.putpixel((nx, ny), p)

    # Neck collar patch shifted +lunge_x
    for y in range(40, 115):
        for x in range(82, 92):
            p = base_px[x, y]
            if p[3] > 0:
                nx = x + lunge_x
                if 0 <= nx < fw:
                    f2.putpixel((nx, y), p)

    # Kinetic impact sparks along the clamped bite line (x: 124+4..142+4, y: 84)
    spark_locs = [(128, 83), (134, 82), (140, 84), (145, 83)]
    for sx, sy in spark_locs:
        d2.point((sx, sy), fill=PAL["white"])
        d2.point((sx + 1, sy), fill=PAL["crit"])
        d2.point((sx - 1, sy), fill=PAL["crit"])
        d2.point((sx, sy - 1), fill=PAL["crit"])
        d2.point((sx, sy + 1), fill=PAL["crit"])
        
    # Cavitation shock arc expanding in front of the clamped jaws (+X)
    d2.arc([144, 68, 158, 98], -1.2, 1.2, fill=PAL["water"], width=2)
    d2.arc([148, 72, 157, 94], -0.8, 0.8, fill=PAL["white"], width=1)
    sheet.paste(f2, (fw * 2, 0))

    # -------------------------------------------------------------
    # FRAME 3: Slack-jaw Punish Recovery (Exhausted, Drooling, Harmless)
    # -------------------------------------------------------------
    # Whole body slumps down +2px, head slumps down +5px, jaw hangs slackly open.
    f3 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d3 = ImageDraw.Draw(f3)
    
    # Body slumped down +2px
    for y in range(fh):
        for x in range(fw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            if not (x >= 88 and 38 <= y <= 116):
                ny = y + 2
                if ny < fh:
                    f3.putpixel((x, ny), p)

    # Throat cavity backdrop
    d3.ellipse([100, 78, 124, 98], fill=PAL["ink"])
    d3.ellipse([104, 80, 120, 95], fill=PAL["v_dark"])

    # Lower jaw hanging slackly down (+7px Y, +1px X)
    for y in range(fh):
        for x in range(fw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            if x >= 90 and 84 <= y <= 116:
                nx = x + 1
                ny = y + 7
                if 0 <= nx < fw and 0 <= ny < fh:
                    f3.putpixel((nx, ny), p)

    # Upper head slumping down (+4px Y)
    for y in range(fh):
        for x in range(fw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            if x >= 88 and 38 <= y <= 83:
                ny = y + 4
                if ny < fh:
                    f3.putpixel((x, ny), p)

    # Neck collar patch shifted +3px Y
    for y in range(40, 115):
        for x in range(82, 92):
            p = base_px[x, y]
            if p[3] > 0:
                ny = y + 3
                if ny < fh:
                    f3.putpixel((x, ny), p)

    # Viscous drool strings dripping down from the teeth to floor
    for dx in [124, 130, 136]:
        d3.line([(dx, 98 + 4), (dx, 112 + 4)], fill=PAL["plum"], width=1)
        d3.point((dx, 113 + 4), fill=PAL["water"])
        d3.point((dx, 114 + 4), fill=PAL["white"])

    # Half-lidded exhausted eye slits (drawing a dark navy eyelid over the cyan eyes)
    d3.line([(113, 62), (124, 62)], fill=PAL["ink"], width=1)
    d3.line([(110, 68), (117, 68)], fill=PAL["ink"], width=1)

    # Exhausted steam venting from chimney
    d3.point((124, 46), fill=PAL["white"])
    d3.point((125, 43), fill=PAL["water"])
    d3.point((126, 40), fill=PAL["white"])
    
    sheet.paste(f3, (fw * 3, 0))

    clean_binary(sheet)
    return sheet

if __name__ == "__main__":
    sheet = build_gulp_animation()
    out_path = os.path.join(MUTANTS_DIR, "boss_amalgam_gulp.png")
    sheet.save(out_path)
    print("Saved boss_amalgam_gulp.png")
    
    # Also save 2x preview in artifact dir
    preview = sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST)
    preview.save(os.path.join(ARTIFACT_DIR, "pixel_perfect_gulp_2x.png"))
    print("Saved pixel_perfect_gulp_2x.png")

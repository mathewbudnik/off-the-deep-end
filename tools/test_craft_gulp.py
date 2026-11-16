#!/usr/bin/env python3
"""
tools/test_craft_gulp.py
Pixel-level anatomical animation of The Amalgam's authentic right-facing mouth.
Zero geometric boxes. Authentic sprite alteration.
"""
import os
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
IDLE_PATH = os.path.join(REPO_ROOT, "assets", "mutants", "boss_amalgam_idle.png")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

base = Image.open(IDLE_PATH).convert("RGBA")
bw, bh = base.size

PAL = {
    "ink": (7, 6, 15, 255),            # #07060F comic outline
    "white": (255, 255, 255, 255),      # #FFFFFF pure white glint/spark
    "abyss": (11, 10, 31, 255),        # #0B0A1F oral abyss
    "deep": (21, 19, 58, 255),         # #15133A
    "plate": (35, 32, 85, 255),        # #232055 dark armor plate
    "edge": (47, 43, 107, 255),        # #2F2B6B armor midtone
    "sheen": (58, 76, 143, 255),       # #3A4C8F armor highlight
    "danger": (244, 224, 77, 255),     # #F4E04D danger yellow
    "crit": (255, 224, 58, 255),       # #FFE03A kinetic spark yellow
    "water": (159, 232, 255, 255),     # #9FE8FF cavitation water
    
    # Amalgam Royal Violet & Plum Tones
    "v_bright": (133, 38, 254, 255),   # #8526FE crown bright royal violet
    "v_mid": (105, 57, 164, 255),      # #6939A4 royal violet midtone
    "v_dark": (77, 63, 99, 255),       # #4D3F63 deep plum shadow
    "v_deep": (30, 14, 43, 255),       # #1E0E2B near-black abyss plum
    "v_glow": (192, 107, 255, 255),    # #C06BFF nanite/glow violet
    "plum": (111, 90, 134, 255),       # #6F5A86 mutant[0] plum
    "bone": (205, 191, 174, 255),      # #CDBFAE mutant[3] bone ivory
    "bone_hi": (244, 241, 232, 255),   # #F4F1E8 bone highlight
    "flesh": (176, 143, 138, 255),     # #B08F8A mutant[4] flesh
    "eye_green": (134, 255, 249, 255), # #86FFF9 glowing green eyes
    "trans": (0, 0, 0, 0)
}

# Let's inspect the exact pixel mask of the upper jaw vs lower jaw vs body
# Upper jaw: pixels with x >= 85, y <= 80 (or y up to 83 where x >= 105)
# Lower jaw: pixels with x >= 90, y >= 83, y <= 118, excluding the front claw if possible
# Body: everything else

def build_jaw_frames():
    base_px = base.load()
    
    # We will build 4 frames:
    # Frame 0: Inhale / Windup (Telegraph)
    # Frame 1: Gaping Maw (Wide Open)
    # Frame 2: Violent Clamp Bite (Jaws slammed shut, sparks)
    # Frame 3: Slack-jaw Punish Recovery (Slumped, drooling, harmless)
    
    frames = []
    
    for f_idx in range(4):
        f = Image.new("RGBA", (160, 160), PAL["trans"])
        draw = ImageDraw.Draw(f)
        
        if f_idx == 0:
            # FRAME 0: Inhale windup
            # Head pulls back slightly, jaws begin opening wider
            # Upper jaw: dx=-2, dy=-2
            # Lower jaw: dx=-1, dy=+3
            # Torso: dx=0, dy=0
            upper_dx, upper_dy = -2, -2
            lower_dx, lower_dy = -1, 3
            body_dx, body_dy = 0, 0
        elif f_idx == 1:
            # FRAME 1: Gaping Maw
            # Maximum jaw unhinge, lunging forward
            # Upper jaw: dx=-3, dy=-5
            # Lower jaw: dx=-2, dy=+7
            # Body: dx=0, dy=0
            upper_dx, upper_dy = -3, -5
            lower_dx, lower_dy = -2, 7
            body_dx, body_dy = 0, 0
        elif f_idx == 2:
            # FRAME 2: Violent Clamp Bite
            # Snapping shut! Upper jaw down, lower jaw up, lunging forward +X
            # Upper jaw: dx=+5, dy=+4
            # Lower jaw: dx=+5, dy=-5
            # Body: dx=+2, dy=0
            upper_dx, upper_dy = 5, 4
            lower_dx, lower_dy = 5, -5
            body_dx, body_dy = 2, 0
        else:
            # FRAME 3: Slack-jaw Recovery
            # Slumped forward and down, jaw hanging limp
            # Upper jaw: dx=+2, dy=+5
            # Lower jaw: dx=+2, dy=+8
            # Body: dx=+1, dy=+2
            upper_dx, upper_dy = 2, 5
            lower_dx, lower_dy = 2, 8
            body_dx, body_dy = 1, 2
            
        # First draw the body
        for y in range(bh):
            for x in range(bw):
                p = base_px[x, y]
                if p[3] == 0:
                    continue
                # Is this pixel part of upper jaw or lower jaw?
                is_upper = (x >= 88 and y <= 81)
                is_lower = (x >= 92 and 82 <= y <= 116)
                
                if not is_upper and not is_lower:
                    nx = x + body_dx
                    ny = y + body_dy
                    if 0 <= nx < 160 and 0 <= ny < 160:
                        f.putpixel((nx, ny), p)
                        
        # Next, if mouth is open (frame 0, 1, 3), draw the expanded throat interior
        # between upper and lower jaw positions so there are NO holes!
        if f_idx in (0, 1, 3):
            # Fill the stretched oral cavity with abyss and dark violet
            # The oral cavity sits roughly at x: 92..120, y: 70..100
            for oy in range(70, 105):
                for ox in range(92, 126):
                    # Check distance from mouth center
                    f.putpixel((ox + upper_dx, oy), PAL["abyss"])
            # Throat violet flesh rim
            for oy in range(74, 98):
                f.putpixel((94 + upper_dx, oy), PAL["v_dark"])
                f.putpixel((95 + upper_dx, oy), PAL["v_mid"])

        # Draw lower jaw
        for y in range(bh):
            for x in range(bw):
                p = base_px[x, y]
                if p[3] == 0:
                    continue
                if x >= 92 and 82 <= y <= 116:
                    nx = x + lower_dx
                    ny = y + lower_dy
                    if 0 <= nx < 160 and 0 <= ny < 160:
                        f.putpixel((nx, ny), p)

        # Draw upper jaw
        for y in range(bh):
            for x in range(bw):
                p = base_px[x, y]
                if p[3] == 0:
                    continue
                if x >= 88 and y <= 81:
                    nx = x + upper_dx
                    ny = y + upper_dy
                    if 0 <= nx < 160 and 0 <= ny < 160:
                        f.putpixel((nx, ny), p)
                        
        # Smooth and patch the neck transition at x: 84..94 so there are NO hard vertical seam lines
        # In base sprite, the blue carapace plate overlaps the neck at x: 80..88
        for y in range(35, 115):
            for x in range(80, 90):
                p = base_px[x, y]
                if p[3] > 0:
                    nx = x + body_dx
                    ny = y + body_dy
                    if 0 <= nx < 160 and 0 <= ny < 160:
                        f.putpixel((nx, ny), p)

        # Frame-specific effects:
        if f_idx == 0:
            # Subtle water cavitation streaks into the mouth from front (+X)
            for sy in [74, 82, 88]:
                draw.line([(150, sy), (134 + upper_dx, 80 + lower_dy // 2)], fill=PAL["water"], width=1)
                draw.point((134 + upper_dx, 80 + lower_dy // 2), fill=PAL["white"])
        elif f_idx == 1:
            # Gaping maw: violent suction streaks
            for sy, sx in [(68, 155), (78, 158), (86, 156), (94, 152)]:
                draw.line([(sx, sy), (130, 84)], fill=PAL["water"], width=1)
                draw.point((130, 84), fill=PAL["white"])
        elif f_idx == 2:
            # Kinetic clamp bite: impact sparks where teeth meet!
            # The bite line is around x: 122..144, y: 84..88
            impact_pts = [(126, 85), (132, 84), (138, 86), (143, 85)]
            for px, py in impact_pts:
                draw.point((px, py), fill=PAL["white"])
                draw.point((px + 1, py), fill=PAL["crit"])
                draw.point((px - 1, py), fill=PAL["crit"])
                draw.point((px, py - 1), fill=PAL["crit"])
                draw.point((px, py + 1), fill=PAL["crit"])
            # Cavitation shock arc ahead of bite
            draw.arc([142, 70, 158, 98], -1.2, 1.2, fill=PAL["water"], width=2)
            draw.arc([146, 75, 156, 93], -0.8, 0.8, fill=PAL["white"], width=1)
        elif f_idx == 3:
            # Slack jaw: drool dripping from lower teeth
            drool_x = [124 + lower_dx, 132 + lower_dx, 138 + lower_dx]
            for dx in drool_x:
                draw.line([(dx, 98 + lower_dy), (dx, 108 + lower_dy)], fill=PAL["plum"], width=1)
                draw.point((dx, 109 + lower_dy), fill=PAL["water"])
                draw.point((dx, 110 + lower_dy), fill=PAL["white"])
            # Tired eyes: draw a 1px dark lid over upper eye
            draw.line([(116 + upper_dx, 58 + upper_dy), (124 + upper_dx, 58 + upper_dy)], fill=PAL["ink"], width=1)
            
        frames.append(f)
        
    return frames

frames = build_jaw_frames()

# Stitch into strip and save 2x preview
strip = Image.new("RGBA", (160 * 4, 160), PAL["trans"])
for i, f in enumerate(frames):
    strip.paste(f, (i * 160, 0))

strip_2x = strip.resize((strip.width * 2, strip.height * 2), Image.NEAREST)
preview_path = os.path.join(ARTIFACT_DIR, "test_gulp_strip_2x.png")
strip_2x.save(preview_path)
print("Saved test_gulp_strip_2x.png to", preview_path)


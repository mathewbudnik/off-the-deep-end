#!/usr/bin/env python3
"""
test_closed_mouth_v2.py
Clamps the jaws completely shut by:
- Moving upper snout/teeth DOWN 4px
- Moving lower jaw/teeth UP 4px
- Keeping claw, tentacles, and shell anchored and seamless!
"""
import os
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
MUTANTS_DIR = os.path.join(REPO_ROOT, "assets", "mutants")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

move_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_move.png")).convert("RGBA")
move_f1 = move_img.crop((160, 0, 320, 160))
bw, bh = move_f1.size
base_px = move_f1.load()

PAL = {
    "white": (255, 255, 255, 255),
    "crit": (255, 224, 58, 255),
    "water": (159, 232, 255, 255),
    "ink": (7, 6, 15, 255)
}

f_clamped = Image.new("RGBA", (160, 160), (0,0,0,0))

# 1. Torso, shell, tentacles, and claws as solid base
for y in range(bh):
    for x in range(bw):
        p = base_px[x, y]
        if p[3] > 0:
            f_clamped.putpixel((x, y), p)

# 2. Upper jaw (snout, eyes, upper teeth) shifted DOWN 4px
# Upper jaw region: x >= 92, y in range(45, 80)
for y in range(48, 85):
    for x in range(90, 142):
        # smooth ramp from cheek x=92 to x=105
        w = max(0.0, min(1.0, (x - 90.0) / 15.0))
        src_y = int(round(y - (4 * w)))
        if 42 <= src_y <= 80 and src_y < bh:
            p = base_px[x, src_y]
            if p[3] > 0:
                f_clamped.putpixel((x, y), p)

# 3. Lower jaw (chin and lower teeth) shifted UP 4px
# Lower jaw region: x >= 92, y in range(80, 108) (above claw!)
for y in range(76, 108):
    for x in range(92, 142):
        w = max(0.0, min(1.0, (x - 90.0) / 15.0))
        src_y = int(round(y - (-4 * w)))
        if 80 <= src_y <= 108 and src_y < bh:
            p = base_px[x, src_y]
            if p[3] > 0:
                f_clamped.putpixel((x, y), p)

# Add kinetic impact sparks at the clamped bite line!
d = ImageDraw.Draw(f_clamped)
sparks = [(124, 79), (130, 78), (136, 80), (141, 79)]
for sx, sy in sparks:
    d.point((sx, sy), fill=PAL["white"])
    d.point((sx + 1, sy), fill=PAL["crit"])
    d.point((sx - 1, sy), fill=PAL["crit"])
    d.point((sx, sy - 1), fill=PAL["crit"])
    d.point((sx, sy + 1), fill=PAL["crit"])

# Shockwave arc expanding in front of the clamped jaws
d.arc([140, 64, 156, 94], -1.1, 1.1, fill=PAL["water"], width=2)
d.arc([145, 69, 154, 89], -0.7, 0.7, fill=PAL["white"], width=1)

# Save 2x comparison: original move_f1 vs clamped
comp = Image.new("RGBA", (320, 160), (11, 10, 31, 255))
comp.paste(move_f1, (0, 0), move_f1)
comp.paste(f_clamped, (160, 0), f_clamped)

comp_2x = comp.resize((640, 320), Image.NEAREST)
comp_2x.save(os.path.join(ARTIFACT_DIR, "clamped_jaw_test_v2_2x.png"))
print("Saved clamped_jaw_test_v2_2x.png")

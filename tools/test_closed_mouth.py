#!/usr/bin/env python3
"""
test_closed_mouth.py
Tests closing the mouth by moving the lower jaw up smoothly
and filling under the chin with the neck/tentacles so there is ZERO gap!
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

# Test different ways to clamp the mouth shut:
# Lower jaw is roughly x >= 92, y in range(82, 130).
# If we shift the lower jaw UP by 6px:
# y=82..125 moves to y=76..119.
# The area under y=120..130 has tentacles that can extend or be filled by base_px!

f = move_f1.copy()
# Draw base first
f_clamped = Image.new("RGBA", (160, 160), (0,0,0,0))

# 1. Torso and tentacles first
for y in range(bh):
    for x in range(bw):
        p = base_px[x, y]
        if p[3] > 0:
            f_clamped.putpixel((x, y), p)

# 2. Shift lower jaw up by 6px
# To avoid hard seams on the left (x: 88..98), we use a smooth horizontal weight!
# For x < 90: dy = 0
# For x = 90..105: dy ramps smoothly from 0 to -6
# For x > 105: dy = -6 (if y in jaw region)
for y in range(75, 125):
    for x in range(88, 145):
        # Weight
        if x < 92:
            w = 0.0
        elif x >= 106:
            w = 1.0
        else:
            w = (x - 92.0) / 14.0
        
        # We only shift pixels that belong to the lower jaw (y >= 83 in original)
        src_y = int(round(y - (-6 * w)))
        if 83 <= src_y < 125 and src_y < bh:
            p = base_px[x, src_y]
            if p[3] > 0:
                f_clamped.putpixel((x, y), p)

# Save 2x comparison: original move_f1 vs clamped
comp = Image.new("RGBA", (320, 160), (11, 10, 31, 255))
comp.paste(move_f1, (0, 0), move_f1)
comp.paste(f_clamped, (160, 0), f_clamped)

comp_2x = comp.resize((640, 320), Image.NEAREST)
comp_2x.save(os.path.join(ARTIFACT_DIR, "clamped_jaw_test_2x.png"))
print("Saved clamped_jaw_test_2x.png")

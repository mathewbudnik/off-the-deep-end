#!/usr/bin/env python3
"""
build_lens_inspection_sheet.py
Composites all 7 Lens M5 assets for visual quality inspection.
"""
import os
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

spiral = Image.open(os.path.join(REPO_ROOT, "assets/mutants/boss_lens_spiral.png")).convert("RGBA")
dizzy = Image.open(os.path.join(REPO_ROOT, "assets/mutants/boss_lens_dizzy.png")).convert("RGBA")
crystal = Image.open(os.path.join(REPO_ROOT, "assets/boss/lens_prism_crystal.png")).convert("RGBA")
crystal_brk = Image.open(os.path.join(REPO_ROOT, "assets/boss/lens_prism_crystal_break.png")).convert("RGBA")
overload = Image.open(os.path.join(REPO_ROOT, "assets/boss/fx_lens_overload.png")).convert("RGBA")
beam = Image.open(os.path.join(REPO_ROOT, "assets/boss/fx_prismatic_beam.png")).convert("RGBA")
shard = Image.open(os.path.join(REPO_ROOT, "assets/boss/lens_crystal_shard.png")).convert("RGBA")

# Layout:
# Row 1: Spiral (640x160)
# Row 2: Dizzy (640x160)
# Row 3: Overload frames 0, 2, 4, 6 (4 frames @ 128x128 = 512x128)
# Row 4: Crystal (128x32) + Break (192x32) + Shard (256x16)
# Row 5: Beam (512x32)

W = 640
H = 160 + 160 + 130 + 40 + 40 + 40
comp = Image.new("RGBA", (W, H), (11, 10, 31, 255))

y = 0
comp.paste(spiral, (0, y), spiral)
y += 160

comp.paste(dizzy, (0, y), dizzy)
y += 160

# Overload sample: 4 frames
over_sample = Image.new("RGBA", (128 * 4, 128), (0,0,0,0))
for idx, f_i in enumerate([0, 3, 5, 6]):
    f = overload.crop((f_i * 128, 0, (f_i + 1) * 128, 128))
    over_sample.paste(f, (idx * 128, 0), f)
comp.paste(over_sample, (64, y), over_sample)
y += 130

# Crystal & Break & Shard
comp.paste(crystal, (20, y), crystal)
comp.paste(crystal_brk, (160, y), crystal_brk)
comp.paste(shard, (370, y + 8), shard)
y += 40

# Beam
comp.paste(beam, (64, y), beam)

out_path = os.path.join(ARTIFACT_DIR, "lens_m5_inspection_sheet.png")
comp.save(out_path)
print("Saved lens_m5_inspection_sheet.png")

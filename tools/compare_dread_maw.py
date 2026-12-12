#!/usr/bin/env python3
"""
Compare existing Dread Maw sheets with the new chomp animation.
Analyzes colors, anatomy, dimensions, and outputs dread_maw_comparison.png.
"""

from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path("/Users/mathewbudnik/daily-lab")
OUT = ROOT / "assets/world_review/dread_maw_comparison.png"
BRAIN_DIR = Path("/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074")

W = 1200
H = 1000
canvas = Image.new("RGBA", (W, H), (21, 19, 58, 255))
draw = ImageDraw.Draw(canvas)

# Title
draw.rectangle([(0, 0), (W, 52)], fill=(11, 30, 40, 255))
draw.text((24, 16), "DREAD MAW BOSS — ANATOMY & ANIMATION COMPARISON AUDIT", fill=(244, 241, 232))

SCALE = 2

files = [
    ("EXISTING: Idle (mutants/boss_dread_maw_idle.png)", "assets/mutants/boss_dread_maw_idle.png", 64, 64, 4),
    ("EXISTING: Move (mutants/boss_dread_maw_move.png)", "assets/mutants/boss_dread_maw_move.png", 64, 64, 6),
    ("EXISTING: Snap Attack (mutants/boss_dread_maw_snap.png)", "assets/mutants/boss_dread_maw_snap.png", 64, 64, 6),
    ("EXISTING: Old Gnash Body (mutants/boss_dread_maw_gnash.png)", "assets/mutants/boss_dread_maw_gnash.png", 64, 64, 4),
    ("EXISTING: Beached Stun (mutants/boss_dread_maw_beached.png)", "assets/mutants/boss_dread_maw_beached.png", 64, 64, 4),
    ("NEW: Chomp Attack (boss/dread_maw_gnash.png)", "assets/boss/dread_maw_gnash.png", 48, 48, 5),
]

cur_y = 68
for label, rel_path, fw, fh, nframes in files:
    draw.rectangle([(20, cur_y), (W - 20, cur_y + 20)], fill=(27, 56, 62, 255))
    draw.text((28, cur_y + 3), label, fill=(248, 204, 82))
    
    im_path = ROOT / rel_path
    if im_path.exists():
        im = Image.open(im_path).convert("RGBA")
        card_h = fh * SCALE + 24
        draw.rectangle([(20, cur_y + 24), (W - 20, cur_y + 24 + card_h)], fill=(15, 18, 28, 240), outline=(43, 53, 68, 255))
        
        # Draw frames side-by-side
        fx = 30
        for fi in range(nframes):
            crop = im.crop((fi * fw, 0, (fi + 1) * fw, fh))
            scaled = crop.resize((fw * SCALE, fh * SCALE), Image.Resampling.NEAREST)
            draw.rectangle([(fx - 1, cur_y + 30 - 1), (fx + fw * SCALE + 1, cur_y + 30 + fh * SCALE + 1)], fill=(21, 19, 58, 255), outline=(35, 73, 82, 255))
            canvas.paste(scaled, (fx, cur_y + 30), scaled)
            draw.text((fx + (fw * SCALE) // 2, cur_y + 34 + fh * SCALE), f"F{fi}", fill=(130, 146, 168), anchor="mt")
            fx += fw * SCALE + 12
            
        cur_y += 24 + card_h + 16

canvas.save(OUT)
canvas.save(BRAIN_DIR / "dread_maw_comparison.png")
print(f"Saved comparison to {OUT} and {BRAIN_DIR / 'dread_maw_comparison.png'}")

#!/usr/bin/env python3
"""
tools/build_basic_enemies_showcase.py
Generates a side-by-side high-contrast review poster for Runner and Swarmer
on the authentic #15133A dark abyss floor to showcase:
- Articulated walking / scampering locomotion (no more sliding!)
- Crisp melee attack animations (mantis claw strike & mandible chomp)
- High-visibility palette popping against the dark floor (no more camouflage!)
"""

import os
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ARTIFACTS_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

def make_floor_tile(w, h):
    # Authentic game floor: #15133A with subtle 16px grid lines in #232055
    tile = Image.new("RGBA", (w, h), (21, 19, 58, 255))
    d = ImageDraw.Draw(tile)
    for x in range(0, w, 16):
        d.line([(x, 0), (x, h)], fill=(35, 32, 85, 255))
    for y in range(0, h, 16):
        d.line([(0, y), (w, y)], fill=(35, 32, 85, 255))
    return tile

def render_sheet_row(canvas, sheet_path, fw, fh, frames, x_start, y_start, label, scale=2):
    sp = os.path.join(REPO_ROOT, "assets", sheet_path)
    if not os.path.exists(sp):
        return
    im = Image.open(sp)
    d = ImageDraw.Draw(canvas)
    d.text((x_start, y_start - 16), label, fill=(127, 230, 255, 255))
    
    for f in range(frames):
        fx = x_start + f * (fw * scale + 10)
        # Background floor cell
        cell_floor = make_floor_tile(fw * scale, fh * scale)
        frame_crop = im.crop((f * fw, 0, (f + 1) * fw, fh))
        frame_scaled = frame_crop.resize((fw * scale, fh * scale), Image.NEAREST)
        cell_floor.paste(frame_scaled, (0, 0), frame_scaled)
        
        # Border
        d_cell = ImageDraw.Draw(cell_floor)
        d_cell.rectangle([0, 0, fw * scale - 1, fh * scale - 1], outline=(47, 43, 107, 255))
        
        canvas.paste(cell_floor, (fx, y_start), cell_floor)
        d.text((fx + 2, y_start + fh * scale + 4), f"F{f}", fill=(138, 134, 168, 255))

def main():
    W = 860
    H = 740
    canvas = Image.new("RGBA", (W, H), (11, 10, 31, 255))
    draw = ImageDraw.Draw(canvas)
    
    # Header
    draw.rectangle([0, 0, W, 64], fill=(21, 19, 58, 255))
    draw.line([(0, 64), (W, 64)], fill=(47, 43, 107, 255), width=2)
    draw.text((24, 14), "BASIC ENEMY QUALITY OVERHAUL · RUNNER & SWARMER", fill=(244, 241, 232, 255))
    draw.text((24, 38), "16-Bit Authentic Pixel Art · Articulated Stepping & Melee Attacks · Zero Floor Camouflage", fill=(91, 227, 138, 255))
    
    # Section 1: Runner (The Blue Guy)
    draw.rectangle([16, 76, W - 16, 380], fill=(18, 16, 42, 255), outline=(77, 123, 255, 255))
    draw.text((28, 86), "RUNNER (The Blue Guy) · 40x48 · High-Contrast Ivory/Lavender Legs, Cyan Carapace & Ink Outline", fill=(244, 241, 232, 255))
    
    render_sheet_row(canvas, "mutants/runner_move.png", 40, 48, 6, 28, 126, "Scampering Run Cycle (6 frames @ 10 fps) — Articulated stepping legs, high knees & thorax bob", scale=2)
    render_sheet_row(canvas, "mutants/runner_attack.png", 40, 48, 4, 28, 252, "Mantis Claw Attack (4 frames @ 11 fps) — Windup, vicious forward lunge & twin scythe strike", scale=2)
    render_sheet_row(canvas, "mutants/runner_idle.png", 40, 48, 4, 460, 252, "Breathing Idle (4 frames @ 4 fps)", scale=2)
    
    # Section 2: Swarmer (The Coral Bio-Mite)
    draw.rectangle([16, 396, W - 16, 720], fill=(18, 16, 42, 255), outline=(255, 138, 26, 255))
    draw.text((28, 406), "SWARMER (The Coral Bio-Mite) · 32x32 · Vibrant Blood-Orange Carapace & Mandible Snap", fill=(244, 241, 232, 255))
    
    render_sheet_row(canvas, "mutants/swarmer_move.png", 32, 32, 6, 28, 446, "Propulsion Surge Move Cycle (6 frames @ 10 fps) — Squash, thrust surge & deceleration settle", scale=2)
    render_sheet_row(canvas, "mutants/swarmer_attack.png", 32, 32, 4, 28, 572, "Mandible Chomp Attack (4 frames @ 11 fps) — Wide jaw stretch, forward snap & clenched teeth", scale=2)
    render_sheet_row(canvas, "mutants/swarmer_idle.png", 32, 32, 4, 460, 572, "Bio-Mite Idle Hover (4 frames @ 4 fps)", scale=2)
    
    out_path = os.path.join(ARTIFACTS_DIR, "basic_enemies_showcase.png")
    canvas.save(out_path)
    print("Saved basic enemies showcase to:", out_path)

if __name__ == "__main__":
    main()

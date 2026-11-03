#!/usr/bin/env python3
"""
generate_boss_showcase_image.py
Generates a crisp pixel-perfect poster showcasing the complete 7-boss roster and their signature attack tells.
Saves to the artifacts directory so it can be viewed directly.
"""

import os
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ARTIFACTS_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

ASSETS = [
    # (Day, Boss Name, Strain, Layer Sequence, Boss Body Sprite, Attack VFX Sprite, b_fw, v_fw, v_frame_idx)
    ("MON", "The Warden", "sentinel", "PLATING > BARRIER > FLESH", "mutants/boss_warden_idle.png", "boss/fx_warden_ground_pound.png", 64, 96, 2),
    ("TUE", "The Amalgam", "hive_mother", "SWARM > FLESH > BARRIER", "mutants/boss_amalgam_idle.png", "boss/amalgam_tentacle_slam.png", 160, 48, 2),
    ("WED", "The Lens", "prism_core", "BARRIER > PLATING > FLESH", "mutants/boss_lens_idle.png", "boss/fx_prismatic_beam.png", 160, 128, 1),
    ("THU", "The Dread Maw", "dread_maw", "FLESH > SWARM > PLATING", "mutants/boss_dread_maw_idle.png", "boss/fx_abyssal_snap.png", 64, 96, 2),
    ("FRI", "The Pyroclast", "pyroclast", "PLATING > FLESH > BARRIER", "mutants/boss_pyroclast_idle.png", "boss/fx_steam_blast.png", 64, 96, 2),
    ("SAT", "The Vector", "vector", "SWARM > BARRIER > PLATING", "mutants/boss_vector_idle.png", "boss/fx_filament_grid.png", 64, 64, 1),
    ("SUN", "The Rime Stalker", "rime_stalker", "BARRIER > SWARM > FLESH", "mutants/boss_rime_stalker_idle.png", "boss/fx_glacier_spike.png", 64, 48, 2),
]

def main():
    ROW_H = 120
    W = 860
    H = 80 + len(ASSETS) * ROW_H
    
    # Dark UI background
    canvas = Image.new("RGBA", (W, H), (11, 10, 31, 255))
    draw = ImageDraw.Draw(canvas)
    
    # Header
    draw.rectangle([0, 0, W, 64], fill=(21, 19, 58, 255))
    draw.line([(0, 64), (W, 64)], fill=(47, 43, 107, 255), width=2)
    draw.text((24, 16), "DAILY LAB — 7-DAY BOSS ROSTER & SIGNATURE ATTACK SUITE", fill=(244, 241, 232, 255))
    draw.text((24, 38), "Full elemental puzzle rotation, fair telegraphs (>=0.6s tell), 32-unit escape corridors & binary alpha", fill=(138, 134, 168, 255))
    
    for idx, (day, name, strain, layers, body_path, vfx_path, b_fw, v_fw, v_fidx) in enumerate(ASSETS):
        y = 74 + idx * ROW_H
        # Row card
        draw.rectangle([16, y, W - 16, y + ROW_H - 10], fill=(22, 20, 46, 255), outline=(47, 43, 107, 255))
        
        # Day Badge
        draw.rectangle([28, y + 16, 88, y + 52], fill=(35, 32, 85, 255), outline=(77, 123, 255, 255))
        draw.text((42, y + 26), day, fill=(127, 230, 255, 255))
        
        # Details
        draw.text((106, y + 16), f"{name} ({strain})", fill=(244, 241, 232, 255))
        draw.text((106, y + 40), f"Layers: {layers}", fill=(244, 224, 77, 255))
        draw.text((106, y + 62), f"Body Sheet: {body_path} · VFX: {vfx_path}", fill=(138, 134, 168, 255))
        
        # Render Sprites
        # Body frame 0
        bp = os.path.join(REPO_ROOT, "assets", body_path)
        if os.path.exists(bp):
            bim = Image.open(bp)
            frame0 = bim.crop((0, 0, b_fw, bim.height))
            b_scale = min(88 / frame0.width, 74 / frame0.height)
            f_scaled = frame0.resize((max(1, int(round(frame0.width * b_scale))), max(1, int(round(frame0.height * b_scale)))), Image.NEAREST)
            # Center on tile
            draw.rectangle([540, y + 12, 640, y + ROW_H - 22], fill=(14, 12, 38, 255), outline=(47, 43, 107, 255))
            canvas.paste(f_scaled, (540 + (100 - f_scaled.width) // 2, y + 12 + (ROW_H - 34 - f_scaled.height) // 2), f_scaled)
            draw.text((550, y + ROW_H - 20), "BODY", fill=(138, 134, 168, 255))
            
        # VFX peak frame
        vp = os.path.join(REPO_ROOT, "assets", vfx_path)
        if os.path.exists(vp):
            vim = Image.open(vp)
            f_start = min(v_fidx * v_fw, vim.width - v_fw)
            vframe = vim.crop((f_start, 0, f_start + v_fw, vim.height))
            v_scale = min(148 / vframe.width, 74 / vframe.height)
            v_scaled = vframe.resize((max(1, int(round(vframe.width * v_scale))), max(1, int(round(vframe.height * v_scale)))), Image.NEAREST)
            draw.rectangle([660, y + 12, 820, y + ROW_H - 22], fill=(14, 12, 38, 255), outline=(47, 43, 107, 255))
            canvas.paste(v_scaled, (660 + (160 - v_scaled.width) // 2, y + 12 + (ROW_H - 34 - v_scaled.height) // 2), v_scaled)
            draw.text((670, y + ROW_H - 20), "SIGNATURE VFX", fill=(244, 224, 77, 255))
            
    out_file = os.path.join(ARTIFACTS_DIR, "boss_roster_showcase.png")
    canvas.save(out_file)
    print("Saved boss showcase poster to:", out_file)

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
Generate master Combat VFX & Boss Attack showcase canvas.
Displays all 4 new animation suites with frame-by-frame breakdown, metadata, and GIF links.
"""

from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path("/Users/mathewbudnik/daily-lab")
REVIEW_DIR = ROOT / "assets/world_review"
OUT_IMG = REVIEW_DIR / "combat_vfx_showcase.png"
BRAIN_DIR = Path("/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074")

W, H = 1000, 950
canvas = Image.new("RGBA", (W, H), (21, 19, 58, 255)) # floor #15133A
draw = ImageDraw.Draw(canvas)

# Title Header
draw.rectangle([(0, 0), (W, 56)], fill=(11, 30, 40, 255))
draw.line([(0, 56), (W, 56)], fill=(35, 73, 82, 255), width=2)
draw.text((24, 18), "COMBAT VFX & BOSS ATTACK SUITE — 4 ANIMATED SHEETS (16-BIT PIXEL ART)", fill=(244, 241, 232))

SCALE = 3

def draw_strip_section(y, title, tag, tag_color, sheet_path, frame_w, frame_h, frames_count, desc):
    draw.rectangle([(20, y), (W - 20, y + 24)], fill=(27, 56, 62, 255))
    draw.text((30, y + 5), title, fill=tag_color)
    
    card_y = y + 34
    card_h = frame_h * SCALE + 44
    draw.rectangle([(20, card_y), (W - 20, card_y + card_h)], fill=(15, 18, 28, 240), outline=(43, 53, 68, 255))
    
    sheet = Image.open(ROOT / sheet_path).convert("RGBA")
    
    # Draw individual frames
    cur_x = 34
    for fi in range(frames_count):
        crop = sheet.crop((fi * frame_w, 0, (fi + 1) * frame_w, frame_h))
        scaled = crop.resize((frame_w * SCALE, frame_h * SCALE), Image.Resampling.NEAREST)
        
        # Frame box
        draw.rectangle([(cur_x - 2, card_y + 10 - 2), (cur_x + frame_w * SCALE + 2, card_y + 10 + frame_h * SCALE + 2)], fill=(21, 19, 58, 255), outline=(35, 73, 82, 255))
        canvas.paste(scaled, (cur_x, card_y + 10), scaled)
        draw.text((cur_x + (frame_w * SCALE) // 2, card_y + 14 + frame_h * SCALE), f"F{fi}", fill=(130, 146, 168), anchor="mt")
        cur_x += frame_w * SCALE + 14
        
    # Metadata text on right
    meta_x = cur_x + 10
    draw.text((meta_x, card_y + 16), tag, fill=(244, 241, 232))
    draw.text((meta_x, card_y + 36), f"Frame Size: {frame_w}x{frame_h} px", fill=(130, 146, 168))
    draw.text((meta_x, card_y + 54), f"Frames: {frames_count} | Strip: {frame_w * frames_count}x{frame_h}", fill=(130, 146, 168))
    draw.text((meta_x, card_y + 72), desc, fill=(248, 204, 82))

# 1. Dread Maw Gnash
draw_strip_section(70, "1. DREAD MAW BOSS: BITE & GNASH ATTACK (boss/dread_maw_gnash.png)", "Boss Melee Attack & Snapping Jaws", (248, 100, 100), "assets/boss/dread_maw_gnash.png", 48, 48, 5, "5-frame violent snapping bite with danger tell sparks and impact spray.")

# 2. Healer Drone Tether
draw_strip_section(275, "2. HEALER DRONE: RESTORATIVE ENERGY TETHER (fx/drone_tether.png)", "Restorative Player Healing Beam", (124, 245, 208), "assets/fx/drone_tether.png", 32, 16, 4, "4-frame looping helix pulse stream connecting drone to diver (anchor [0, 8]).")

# 3. Gunbot Hatch Burst
draw_strip_section(440, "3. GUNBOT BROOD: POD HATCH BURST (fx/gunbot_hatch.png)", "Ally Spawning Mechanical Pod Burst", (248, 204, 82), "assets/fx/gunbot_hatch.png", 32, 32, 5, "5-frame shell fracture, electrical burst, and flying carapace debris (anchor [16, 16]).")

# 4. Meat Frenzy Heartbeat Aura
draw_strip_section(635, "4. IMMORTAL MEAT PACT: FIGHT FOR YOUR LIFE FRENZY (vfx/meat_frenzy.png)", "Visceral Heartbeat Surge Aura", (255, 60, 80), "assets/vfx/meat_frenzy.png", 48, 48, 6, "6-frame concentric blood-red shock-rings and EKG heartbeat waveform pulses.")

canvas.save(OUT_IMG)
canvas.save(BRAIN_DIR / "combat_vfx_showcase.png")

# Also copy review GIFs to brain directory
for gif_name in ["boss_dread_maw_gnash_review.gif", "fx_drone_tether_review.gif", "fx_gunbot_hatch_review.gif", "vfx_meat_frenzy_review.gif"]:
    src = REVIEW_DIR / gif_name
    if src.exists():
        im = Image.open(src)
        im.save(BRAIN_DIR / gif_name, save_all=True)

print(f"Master showcase canvas saved to {OUT_IMG} and {BRAIN_DIR / 'combat_vfx_showcase.png'}")

#!/usr/bin/env python3
"""
craft_animated_pneumatic_hearts.py
Generates an authentic, high-detail animated pneumatic heart container sprite sheet:
- Preserves the approved master pixel art (brass intake collar, hex bolt, copper brackets, glass contours)
- Creates a 6-frame continuous living fluid loop:
  1. Dynamic sloshing surface meniscus wave
  2. Luminous rising micro-bubbles with refraction and specular glints
  3. Diastolic/systolic arterial bioluminescence pulse
  4. Subtle pneumatic plunger rod micro-stroke (+-1px)
- Preserves the empty/depressurized frame at the end of the sheet
- 100% binary alpha (alpha in {0, 255})
"""

import os
import math
from PIL import Image, ImageDraw

PROJECT_DIR = "/Users/mathewbudnik/daily-lab"
HUD_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "hud")
FULL_PATH = os.path.join(HUD_DIR, "heart_pneumatic_full.png")
EMPTY_PATH = os.path.join(HUD_DIR, "heart_pneumatic_empty.png")
OUT_SHEET = os.path.join(HUD_DIR, "hearts_pneumatic_sheet.png")

full_master = Image.open(FULL_PATH).convert("RGBA")
empty_master = Image.open(EMPTY_PATH).convert("RGBA")

W, H = full_master.size # 64x100
NUM_FRAMES = 6

def clamp(v, lo=0, hi=255):
    return max(lo, min(hi, int(v)))

# Identify fluid region vs mechanical hardware:
# Hardware: brass collar (y < 42), side brackets, bottom drain tip
# Inside glass bulb: y in [42, 90], x in [10, 54]
frames = []

for f in range(NUM_FRAMES):
    phase = 2.0 * math.pi * f / NUM_FRAMES
    frame = full_master.copy()
    f_px = frame.load()
    e_px = empty_master.load()

    # Pulse factor
    pulse = math.sin(phase)
    lum_mult = 1.0 + 0.18 * pulse

    # Meniscus wave parameters
    # Left lobe peak vs right lobe peak
    wave_amp = 1.8
    wave_offset = wave_amp * math.sin(phase)

    # Bubbles parameters: (spawn_x, spawn_y, speed, phase_shift, size)
    bubbles = [
        (32, 85, 5.5, 0.0, 2),
        (22, 78, 4.8, 2.0, 2),
        (42, 80, 5.0, 4.0, 1),
        (28, 72, 4.2, 1.2, 1),
    ]

    # Render living fluid modifications
    for y in range(42, 92):
        for x in range(10, 54):
            # Check if this pixel is inside the fluid chamber (non-zero in full, not outer bracket)
            orig_rgba = full_master.getpixel((x, y))
            empty_rgba = empty_master.getpixel((x, y))

            if orig_rgba[3] == 0:
                continue

            # Meniscus calculation: near y=56..58
            # The top surface waves gently
            local_wave = wave_offset * math.sin((x - 10) / 44.0 * math.pi)
            meniscus_y = 57.0 + local_wave

            # If pixel is above current meniscus but was fluid, fade to empty glass
            if y < meniscus_y - 1.0:
                # Top chamber: show empty glass / highlight
                if empty_rgba[3] > 0:
                    f_px[x, y] = empty_rgba
                continue
            elif y < meniscus_y + 1.0:
                # Meniscus foam / bright surface highlight
                r = clamp(240 * lum_mult)
                g = clamp(90 * lum_mult)
                b = clamp(110 * lum_mult)
                f_px[x, y] = (r, g, b, 255)
                continue

            # Inside the fluid body:
            r, g, b, a = orig_rgba
            # Check if it's red fluid
            if r > 100 and r > g * 1.3:
                # Modulate fluid glow with pulse and depth
                depth_factor = 1.0 - (y - 58) / 34.0 * 0.25 # slightly darker at bottom
                new_r = clamp(r * lum_mult * depth_factor)
                new_g = clamp(g * (1.0 + 0.1 * pulse))
                new_b = clamp(b * (1.0 + 0.1 * pulse))
                f_px[x, y] = (new_r, new_g, new_b, 255)

    # Render rising micro-bubbles
    for bx_base, by_start, b_speed, b_phase, b_sz in bubbles:
        # compute bubble y position in cycle
        prog = ((f / float(NUM_FRAMES)) + (b_phase / (2.0 * math.pi))) % 1.0
        by = int(by_start - prog * (by_start - 58))
        # subtle x sway
        bx = int(bx_base + 1.5 * math.sin(phase + b_phase))

        if 57 <= by <= by_start and 12 <= bx <= 52:
            # Draw bubble
            if b_sz == 1:
                f_px[bx, by] = (255, 230, 235, 255) # glint
                if by + 1 < 92:
                    f_px[bx, by + 1] = (90, 10, 20, 255) # shadow underside
            else:
                # 2x2 bubble
                f_px[bx, by] = (255, 240, 245, 255)
                f_px[bx + 1, by] = (245, 140, 160, 255)
                f_px[bx, by + 1] = (160, 20, 35, 255)
                f_px[bx + 1, by + 1] = (80, 8, 16, 255)

    # Plunger micro-stroke (+- 1px)
    plunger_dy = int(round(0.7 * math.sin(phase)))
    if plunger_dy != 0:
        for py in range(40, 56):
            for px in range(29, 35):
                src_y = py - plunger_dy
                if 40 <= src_y < 56:
                    f_px[px, py] = full_master.getpixel((px, src_y))

    frames.append(frame)

print(f"Generated {len(frames)} animated living fluid frames.")

# Save GIF preview for inspection
frames[0].save(
    "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/pneumatic_heart_fluid.gif",
    save_all=True,
    append_images=frames[1:],
    duration=150,
    loop=0
)
print("Saved GIF preview: pneumatic_heart_fluid.gif")

# Build combined sheet: 6 animated frames + 1 empty frame (total 7 frames: 448x100)
# Or 6-frame fluid loop + separate empty frame
combined_sheet = Image.new("RGBA", (W * (NUM_FRAMES + 1), H), (0, 0, 0, 0))
for i, frm in enumerate(frames):
    combined_sheet.paste(frm, (i * W, 0))
combined_sheet.paste(empty_master, (NUM_FRAMES * W, 0))

combined_sheet.save(OUT_SHEET)
print(f"Saved full animated sheet ({combined_sheet.size}) -> {OUT_SHEET}")

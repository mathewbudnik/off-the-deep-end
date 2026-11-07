#!/usr/bin/env python3
"""
craft_strain_silhouette.py
Brief A-19: The strain silhouette outside the porthole
- File: assets/world/strain_silhouette.png
- 8 frames of 192 x 128 px (total sheet: 1536 x 128 px)
- Anchor: [96, 64], fps: 4, loop: true
- Strict colours: #110F24, #15133A; eyes #6F5A86
- 100% binary alpha (0 or 255)
"""

import os
import math
from PIL import Image

OUT_DIR = "assets/world_review/strain"
os.makedirs(OUT_DIR, exist_ok=True)

FRAME_W, FRAME_H = 192, 128
NUM_FRAMES = 8
TOTAL_W = FRAME_W * NUM_FRAMES

sheet = Image.new("RGBA", (TOTAL_W, FRAME_H), (0, 0, 0, 0))
pix = sheet.load()

# Strict palette from brief
BODY_DARK = (17, 15, 36, 255)   # #110F24
BODY_MID  = (21, 19, 58, 255)   # #15133A
EYES      = (111, 90, 134, 255) # #6F5A86

for f in range(NUM_FRAMES):
    ox = f * FRAME_W
    phase = f * (2.0 * math.pi / NUM_FRAMES)
    
    # Center of mass drifts slightly with swimming motion
    swim_y = 64 + 4 * math.sin(phase)
    
    # Head position around x = 145 (swimming toward the right)
    head_x = 142 + 2 * math.cos(phase)
    head_y = swim_y
    
    # 1. Main bulky leviathan body (x from 60 to 140)
    # Undulating spine curve
    spine_pts = []
    for x in range(30, 150):
        # Sine wave travelling backward
        rel_x = (x - 30) / 120.0
        wave = 5 * math.sin(phase - (1.0 - rel_x) * 3.5)
        cy = swim_y + wave
        
        # Body thickness envelope: wide in middle (x~100..120), tapering at head and tail
        if rel_x < 0.2: # Tail tip
            half_h = 2 + 10 * (rel_x / 0.2)
        elif rel_x < 0.8: # Main trunk
            half_h = 12 + 16 * math.sin((rel_x - 0.2) / 0.6 * math.pi)
        else: # Head
            half_h = 14 * math.cos((rel_x - 0.8) / 0.2 * (math.pi / 2.0))
            
        spine_pts.append((x, cy, half_h))
        
    # Render body volume
    for x, cy, half_h in spine_pts:
        top_y = int(cy - half_h)
        bot_y = int(cy + half_h)
        for y in range(top_y, bot_y + 1):
            if 0 <= y < FRAME_H:
                # Shading: top edge is BODY_MID, interior/bottom is BODY_DARK
                if y <= cy - half_h * 0.4:
                    pix[ox + x, y] = BODY_MID
                else:
                    pix[ox + x, y] = BODY_DARK
                    
    # 2. Sinuous trailing limbs / tentacles (2 trailing limbs from tail x=30 backward to x=5)
    # Tentacle 1 (upper)
    for tx in range(5, 35):
        t_phase = phase - (35 - tx) * 0.2
        ty = int(swim_y + 8 * math.sin(t_phase) - 6)
        thick = max(1, int(3 * (tx / 35.0)))
        for dy in range(-thick, thick + 1):
            if 0 <= ty + dy < FRAME_H:
                pix[ox + tx, ty + dy] = BODY_MID if dy < 0 else BODY_DARK
                
    # Tentacle 2 (lower)
    for tx in range(10, 40):
        t_phase = phase - (40 - tx) * 0.25 + 1.5
        ty = int(swim_y + 10 * math.sin(t_phase) + 8)
        thick = max(1, int(3 * (tx / 40.0)))
        for dy in range(-thick, thick + 1):
            if 0 <= ty + dy < FRAME_H:
                pix[ox + tx, ty + dy] = BODY_MID if dy < 0 else BODY_DARK
                
    # 3. Two dim, unblinking eyes #6F5A86 on shadowy head
    # Position: around (head_x - 6, head_y - 4) and (head_x - 2, head_y - 2)
    ex1 = int(head_x - 8)
    ey1 = int(head_y - 4)
    ex2 = int(head_x - 4)
    ey2 = int(head_y - 3)
    
    # 2x2 or 2x1 eye clusters
    pix[ox + ex1, ey1] = EYES
    pix[ox + ex1 + 1, ey1] = EYES
    pix[ox + ex2, ey2] = EYES
    pix[ox + ex2 + 1, ey2] = EYES

sheet.save(os.path.join(OUT_DIR, "strain_silhouette.png"))
print("Saved strain_silhouette.png successfully.")

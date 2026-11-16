#!/usr/bin/env python3
"""
tools/craft_batch_d1_idle.py

Builds Batch D-1 Idle Animation Sheets for the 4 initial directions:
- hero/diver_s_idle.png  & diver_s_idle_slots.png   (6 frames @ 160ms)
- hero/diver_se_idle.png & diver_se_idle_slots.png  (6 frames @ 160ms)
- hero/diver_e_idle.png  & diver_e_idle_slots.png   (6 frames @ 160ms)
- hero/diver_n_idle.png  & diver_n_idle_slots.png   (6 frames @ 160ms)

Kinematics (§3):
- 6 frames per sheet, 80x80 px canvas, anchor [40, 72].
- Breathing: Chest and tank rise 1px on inhale (frames 2-3), settle on exhale (frames 4-5).
- Hose sways and lags one frame.
- Bubble leaves the tank valve on frame 5 (palette-compliant #7CF5D0/#FFFFFF/#1B3E45).
- Feet firmly planted on Y=72; nothing else moves.
- Slots include helmet, armL, armR, back, legs, aura, and orange grip [255, 128, 0].
"""

import os
import sys
from PIL import Image

PROJECT_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
HERO_DIR     = os.path.join(PROJECT_ROOT, "assets", "hero")
REVIEW_DIR   = os.path.join(PROJECT_ROOT, "assets", "hero_review", "batch_d1")
ART_REF_DIR  = os.path.join(PROJECT_ROOT, "docs", "art-ref")
APP_DATA_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

os.makedirs(HERO_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)

# Colors
C_OUTLINE    = (11, 10, 31, 255)
C_MINT_HI    = (124, 245, 208, 255)
C_MINT_SHADE = (63, 201, 164, 255)
C_UNDER_TEAL = (27, 62, 69, 255)
C_GLINT      = (255, 255, 255, 255)

SLOT_COLORS = {
    "helmet": (255, 0, 0, 255),
    "armL":   (0, 255, 0, 255),
    "armR":   (0, 0, 255, 255),
    "back":   (255, 255, 0, 255),
    "legs":   (0, 255, 255, 255),
    "aura":   (255, 0, 255, 255),
    "grip":   (255, 128, 0, 255),
}

# Grip slots per direction in 80x80 canvas (feet at [40, 72])
GRIP_SLOTS = {
    "s":  [48, 42],
    "se": [48, 42],
    "e":  [48, 42],
    "ne": [47, 43],
    "n":  [46, 44],
}

def load_model_poses():
    model_path = os.path.join(ART_REF_DIR, "diver-model-sheet.png")
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model sheet not found: {model_path}")
    im = Image.open(model_path).convert("RGBA")
    poses = {
        "s":  im.crop((0 * 80, 0, 1 * 80, 80)),
        "se": im.crop((1 * 80, 0, 2 * 80, 80)),
        "e":  im.crop((2 * 80, 0, 3 * 80, 80)),
        "ne": im.crop((3 * 80, 0, 4 * 80, 80)),
        "n":  im.crop((4 * 80, 0, 5 * 80, 80)),
    }
    return poses

def build_idle_cycle(base_pose, direction):
    """
    Constructs 6-frame idle breathing cycle from the approved base pose.
    Frames:
    0: Rest (dy=0)
    1: Inhale start (dy=-1 on chest/tank/shoulders)
    2: Inhale peak (dy=-1, hose sway +1px, bubble begins)
    3: Inhale hold (dy=-1, bubble detaches)
    4: Exhale settle (dy=0, bubble rises)
    5: Return to rest (dy=0, bubble pops at tank valve)
    """
    frames = []
    slots_list = []
    w, h = 80, 80
    base_pix = base_pose.load()

    # Chest/tank lift dips per frame
    torso_dips = [0, -1, -1, -1, 0, 0]
    hose_sways = [0, 0, 1, 1, 0, 0]

    # Valve position per direction
    valve_pos = {
        "s":  [40, 26],
        "se": [38, 26],
        "e":  [32, 27],
        "ne": [35, 27],
        "n":  [40, 26],
    }[direction]

    for f in range(6):
        frame = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        fpix = frame.load()
        tdip = torso_dips[f]
        hsway = hose_sways[f]

        # Copy pixels:
        # Lower body (Y >= 54): stationary on deck (feet planted at 72)
        # Upper body (Y < 54): shifts by tdip on inhale
        for y in range(80):
            for x in range(80):
                p = base_pix[x, y]
                if p[3] > 0:
                    if y >= 54:
                        fpix[x, y] = p
                    else:
                        ny = y + tdip
                        nx = x
                        # Add subtle hose sway in frames 2-3
                        if hsway and p[:3] in [(185, 164, 255), (139, 118, 217)]:
                            nx = min(79, max(0, x + (1 if direction in ["s", "se", "e"] else -1)))
                        if 0 <= ny < 80:
                            fpix[nx, ny] = p

        # On inhale (tdip == -1), bridge the 1px waist seam at Y=53 with dark undersuit
        if tdip < 0:
            for x in range(80):
                if fpix[x, 52][3] > 0 and fpix[x, 54][3] > 0:
                    fpix[x, 53] = (42, 37, 62, 255) # C_UNDER_DK belt connection

        # Add bubble lifecycle on frames 2-5 (palette compliant: glint #FFFFFF, mint hi #7CF5D0, teal shade #1B3E45)
        vx, vy = valve_pos
        if f == 2:
            fpix[vx, vy - 1] = C_GLINT
            fpix[vx + 1, vy - 1] = C_MINT_HI
        elif f == 3:
            fpix[vx, vy - 4] = C_GLINT
            fpix[vx + 1, vy - 4] = C_MINT_HI
            fpix[vx, vy - 3] = C_UNDER_TEAL
        elif f == 4:
            fpix[vx, vy - 8] = C_GLINT
            fpix[vx + 1, vy - 8] = C_MINT_HI
            fpix[vx, vy - 7] = C_UNDER_TEAL
        elif f == 5: # pops into 2 sparkle glints
            fpix[vx - 1, vy - 11] = C_GLINT
            fpix[vx + 1, vy - 11] = C_MINT_HI
            fpix[vx, vy - 12] = C_GLINT

        # Re-enforce 1px closed outline against transparent space
        final_frame = frame.copy()
        ffpix = final_frame.load()
        for y in range(80):
            for x in range(80):
                if fpix[x, y][3] > 0:
                    is_edge = False
                    for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                        nx, ny = x + dx, y + dy
                        if nx < 0 or nx >= 80 or ny < 0 or ny >= 80 or fpix[nx, ny][3] == 0:
                            is_edge = True
                            break
                    if is_edge:
                        ffpix[x, y] = C_OUTLINE

        frames.append(final_frame)

        # Slots
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        gx, gy = GRIP_SLOTS[direction]
        frame_slots = {
            "helmet": [40, 24 + tdip],
            "armL":   [32, 34 + tdip],
            "armR":   [42, 34 + tdip],
            "back":   [28, 36 + tdip],
            "legs":   [40, 52],
            "aura":   [40, 38 + tdip],
            "grip":   [gx, gy + tdip],
        }
        for sname, (sx, sy) in frame_slots.items():
            f_slots.putpixel((sx, sy), SLOT_COLORS[sname])
        slots_list.append(f_slots)

    # Assemble strips
    sheet = Image.new("RGBA", (80 * 6, 80), (0, 0, 0, 0))
    slots_sheet = Image.new("RGBA", (80 * 6, 80), (0, 0, 0, 0))
    for i in range(6):
        sheet.paste(frames[i], (i * 80, 0))
        slots_sheet.paste(slots_list[i], (i * 80, 0))

    return sheet, slots_sheet, frames

def make_gif(frames, out_path, fps=6):
    duration = int(1000 / fps)
    frames[0].save(out_path, save_all=True, append_images=frames[1:], duration=duration, loop=0, disposal=2)

def main():
    print("==========================================")
    print("    CRAFTING BATCH D-1 IDLE ANIMATIONS    ")
    print("==========================================\n")

    poses = load_model_poses()
    dirs = ["s", "se", "e", "n"]

    for d in dirs:
        sheet, slots_sheet, frames = build_idle_cycle(poses[d], d)
        
        # Save to assets/hero/
        sheet_path = os.path.join(HERO_DIR, f"diver_{d}_idle.png")
        slots_path = os.path.join(HERO_DIR, f"diver_{d}_idle_slots.png")
        sheet.save(sheet_path)
        slots_sheet.save(slots_path)
        print(f"✓ Saved {os.path.basename(sheet_path)} & slots")

        # Save review GIFs
        gif_1x = os.path.join(REVIEW_DIR, f"diver_{d}_idle_1x.gif")
        gif_2x = os.path.join(REVIEW_DIR, f"diver_{d}_idle_2x.gif")
        make_gif(frames, gif_1x)
        frames_2x = [f.resize((160, 160), Image.NEAREST) for f in frames]
        make_gif(frames_2x, gif_2x)

        # Copy to brain dir
        gif_2x_brain = os.path.join(APP_DATA_DIR, f"diver_{d}_idle_2x.gif")
        make_gif(frames_2x, gif_2x_brain)

    print("\n✓ Batch D-1 Idle suite successfully built.")

if __name__ == "__main__":
    main()

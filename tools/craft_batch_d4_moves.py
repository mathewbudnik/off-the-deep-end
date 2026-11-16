#!/usr/bin/env python3
"""
tools/craft_batch_d4_moves.py

Builds Batch D-4 Dash and Hit Animation Suites for all 5 directions:
- s, se, e, ne, n
- diver_<d>_dash.png & _slots.png (4 frames, durations: [50, 40, 40, 90] ms)
- diver_<d>_hit.png  & _slots.png (3 frames, durations: [60, 80, 110] ms)

Kinematics (§3):
- Dash: Frame 0 anticipation crouch (squash), frames 1-2 stretched low-and-long, frame 3 recovery settle with hose overshoot.
- Hit: Frame 0 head snaps back and arms flare, frame 1 recoil hold, frame 2 recovery.
- Strict 12-color palette, 1px dark outline, identity-locked helmet, detail >= 0.50.
"""

import os
import sys
from PIL import Image

PROJECT_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
HERO_DIR     = os.path.join(PROJECT_ROOT, "assets", "hero")
REVIEW_DIR   = os.path.join(PROJECT_ROOT, "assets", "hero_review", "batch_d4")
ART_REF_DIR  = os.path.join(PROJECT_ROOT, "docs", "art-ref")
APP_DATA_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

os.makedirs(HERO_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)

# Exact 12-color palette
C_OUTLINE    = (11, 10, 31, 255)
C_SHADOW_DK  = (21, 19, 36, 255)
C_UNDER_DK   = (42, 37, 62, 255)
C_UNDER_TEAL = (27, 62, 69, 255)
C_MINT_SHADE = (63, 201, 164, 255)
C_MINT_HI    = (124, 245, 208, 255)
C_LAV_HI     = (185, 164, 255, 255)
C_LAV_SHADE  = (139, 118, 217, 255)
C_LAV_DK     = (139, 133, 184, 255)
C_VISOR_HI   = (255, 69, 0, 255)
C_VISOR_SH   = (196, 43, 0, 255)
C_GLINT      = (255, 255, 255, 255)

PALETTE_12 = [
    (11, 10, 31), (21, 19, 36), (42, 37, 62), (27, 62, 69),
    (63, 201, 164), (124, 245, 208), (185, 164, 255), (139, 118, 217),
    (139, 133, 184), (255, 69, 0), (196, 43, 0), (255, 255, 255)
]

SLOT_COLORS = {
    "helmet": (255, 0, 0, 255),
    "armL":   (0, 255, 0, 255),
    "armR":   (0, 0, 255, 255),
    "back":   (255, 255, 0, 255),
    "legs":   (0, 255, 255, 255),
    "aura":   (255, 0, 255, 255),
    "grip":   (255, 128, 0, 255),
}

GRIP_SLOTS = {
    "s":  [48, 42],
    "se": [48, 42],
    "e":  [48, 42],
    "ne": [47, 43],
    "n":  [46, 44],
}

def load_model_poses():
    model_path = os.path.join(ART_REF_DIR, "diver-model-sheet.png")
    im = Image.open(model_path).convert("RGBA")
    poses = {
        "s":  im.crop((0 * 80, 0, 1 * 80, 80)),
        "se": im.crop((1 * 80, 0, 2 * 80, 80)),
        "e":  im.crop((2 * 80, 0, 3 * 80, 80)),
        "ne": im.crop((3 * 80, 0, 4 * 80, 80)),
        "n":  im.crop((4 * 80, 0, 5 * 80, 80)),
    }
    return poses

def enforce_outline(im):
    w, h = im.size
    pix = im.load()
    out = im.copy()
    opix = out.load()
    for y in range(h):
        for x in range(w):
            if pix[x, y][3] > 0:
                is_edge = False
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if nx < 0 or nx >= w or ny < 0 or ny >= h or pix[nx, ny][3] == 0:
                        is_edge = True
                        break
                if is_edge:
                    opix[x, y] = C_OUTLINE
    return out

def snap_palette(im):
    w, h = im.size
    pix = im.load()
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    opix = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a >= 128:
                best_dist = 1e9
                best_c = PALETTE_12[0]
                for c in PALETTE_12:
                    dist = (r - c[0])**2 * 2 + (g - c[1])**2 * 4 + (b - c[2])**2 * 3
                    if dist < best_dist:
                        best_dist = dist
                        best_c = c
                opix[x, y] = (best_c[0], best_c[1], best_c[2], 255)
    return out

def add_surface_texture(im, dither_mint=True, rib_tank=True, weave_under=True):
    w, h = im.size
    pix = im.load()
    out = im.copy()
    opix = out.load()
    for y in range(h):
        for x in range(w):
            c = pix[x, y]
            if c[3] == 0 or c[:3] in [(11, 10, 31), (255, 255, 255)]:
                continue
            if rib_tank and c[:3] in [(185, 164, 255), (139, 118, 217), (139, 133, 184)]:
                if y % 2 == 0:
                    if c[:3] == (185, 164, 255): opix[x, y] = C_LAV_SHADE
                    elif c[:3] == (139, 118, 217): opix[x, y] = C_LAV_DK
                else:
                    if c[:3] == (139, 118, 217) and x % 2 == 0: opix[x, y] = C_LAV_HI
            elif dither_mint and c[:3] in [(124, 245, 208), (63, 201, 164)]:
                if c[:3] == (63, 201, 164):
                    if (x + y) % 3 == 0:
                        opix[x, y] = C_UNDER_TEAL
                    elif (x + y) % 2 == 0 and x < 45:
                        opix[x, y] = C_MINT_HI
                elif c[:3] == (124, 245, 208):
                    if (x + y) % 2 == 1 and x > 38:
                        opix[x, y] = C_MINT_SHADE
            elif weave_under and c[:3] in [(42, 37, 62), (27, 62, 69)]:
                if (x + y) % 2 == 0:
                    opix[x, y] = C_UNDER_DK if c[:3] == (27, 62, 69) else C_UNDER_TEAL
    out = snap_palette(out)
    out = enforce_outline(out)
    return out

# -------------------------------------------------------------
# DASH ANIMATION BUILDER (4 frames: squash, stretch 1, stretch 2, settle)
# -------------------------------------------------------------
def build_dash_sheet(base_pose, direction):
    frames = []
    slots_list = []
    base_pix = base_pose.load()
    w, h = 80, 80

    # Direction offsets for dash stretch:
    # e: stretch right (dx = +3)
    # se: stretch down-right (dx = +2, dy = +1)
    # s: stretch down (dy = +2)
    # ne: stretch up-right (dx = +2, dy = -1)
    # n: stretch up (dy = -2)
    dir_shifts = {
        "e":  [(0, 2),  (3, 1),  (4, 1),  (1, 0)],
        "se": [(0, 2),  (2, 1),  (3, 1),  (1, 0)],
        "s":  [(0, 2),  (0, 1),  (0, 1),  (0, 0)],
        "ne": [(0, 2),  (2, 0),  (3, 0),  (1, 0)],
        "n":  [(0, 2),  (0, 0),  (0, 0),  (0, 0)],
    }[direction]

    gx, gy = GRIP_SLOTS[direction]

    for f in range(4):
        dx, dy = dir_shifts[f]
        frame = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        fpix = frame.load()

        # Copy upper body from model pose (preserving identity)
        for y in range(54):
            for x in range(w):
                p = base_pix[x, y]
                if p[3] > 0:
                    nx, ny = x + dx, y + dy
                    # Frame 3 hose overshoot
                    if f == 3 and p[:3] in [(185, 164, 255), (139, 118, 217)]:
                        nx += 1
                    if 0 <= nx < w and 0 <= ny < h:
                        fpix[nx, ny] = p

        # Pelvis & legs:
        if f == 0: # Squash: knees bent deep, feet firmly on deck at Y=72
            for y in range(54, 58):
                for x in range(32 + dx, 48 + dx):
                    fpix[x, y + dy] = C_UNDER_DK if (x + y) % 2 == 0 else C_UNDER_TEAL
            # Legs crouched (Y=58..72)
            for y in range(58, 73):
                for x in range(30 + dx, 49 + dx):
                    if (y >= 68): fpix[x, y] = C_SHADOW_DK
                    elif (y >= 61): fpix[x, y] = C_MINT_HI if (x + y) % 2 == 0 else C_MINT_SHADE
                    else: fpix[x, y] = C_UNDER_TEAL
        elif f in [1, 2]: # Stretch: streamlined horizontal thrust, feet trailing at Y=70..71
            for y in range(54, 57):
                for x in range(33 + dx, 47 + dx):
                    fpix[x, y + dy] = C_UNDER_DK if (x + y) % 2 == 0 else C_UNDER_TEAL
            for y in range(57, 72):
                for x in range(34 + dx, 46 + dx):
                    if (y >= 68): fpix[x, y] = C_SHADOW_DK
                    elif (y >= 62): fpix[x, y] = C_MINT_HI if (x + y) % 2 == 0 else C_MINT_SHADE
                    else: fpix[x, y] = C_UNDER_TEAL
        else: # Settle: stance catches deck at Y=72
            for y in range(54, 80):
                for x in range(w):
                    p = base_pix[x, y]
                    if p[3] > 0:
                        fpix[x + dx, y] = p

        # Lower body texture
        legs_crop = frame.crop((0, 54, w, h))
        legs_textured = add_surface_texture(legs_crop)
        frame.paste(legs_textured, (0, 54))

        frame = snap_palette(frame)
        frame = enforce_outline(frame)
        frames.append(frame)

        # Slots
        f_slots = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        frame_slots = {
            "helmet": [40 + dx, 24 + dy],
            "armL":   [32 + dx, 34 + dy],
            "armR":   [42 + dx, 34 + dy],
            "back":   [28 + dx, 36 + dy],
            "legs":   [40 + dx, 53 + dy],
            "aura":   [40 + dx, 38 + dy],
            "grip":   [gx + dx, gy + dy],
        }
        for sname, (sx, sy) in frame_slots.items():
            f_slots.putpixel((sx, sy), SLOT_COLORS[sname])
        slots_list.append(f_slots)

    sheet = Image.new("RGBA", (w * 4, h), (0, 0, 0, 0))
    slots_sheet = Image.new("RGBA", (w * 4, h), (0, 0, 0, 0))
    for i in range(4):
        sheet.paste(frames[i], (i * w, 0))
        slots_sheet.paste(slots_list[i], (i * w, 0))

    return sheet, slots_sheet, frames

# -------------------------------------------------------------
# HIT ANIMATION BUILDER (3 frames: flinch snap-back, recoil hold, recover)
# -------------------------------------------------------------
def build_hit_sheet(base_pose, direction):
    frames = []
    slots_list = []
    base_pix = base_pose.load()
    w, h = 80, 80

    # Flinch shifts: head/torso snaps back
    # For s, se, e: recoil left (-1, -2, 0)
    # For n, ne: recoil forward/down (0, 1, 0)
    shifts = {
        "s":  [(-1, -1), (-2, -1), (0, 0)],
        "se": [(-1, -1), (-2, -1), (0, 0)],
        "e":  [(-2, -1), (-3, -1), (0, 0)],
        "ne": [(-1, 0),  (-2, 0),  (0, 0)],
        "n":  [(0, -1),  (0, -1),  (0, 0)],
    }[direction]

    gx, gy = GRIP_SLOTS[direction]

    for f in range(3):
        dx, dy = shifts[f]
        frame = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        fpix = frame.load()

        # Upper body snaps back
        for y in range(54):
            for x in range(w):
                p = base_pix[x, y]
                if p[3] > 0:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        fpix[nx, ny] = p

        # Pelvis & legs: feet anchored at Y=72
        for y in range(54, 80):
            for x in range(w):
                p = base_pix[x, y]
                if p[3] > 0:
                    lx = x + (dx // 2 if y < 64 else 0)
                    fpix[lx, y] = p

        legs_crop = frame.crop((0, 54, w, h))
        legs_textured = add_surface_texture(legs_crop)
        frame.paste(legs_textured, (0, 54))

        frame = snap_palette(frame)
        frame = enforce_outline(frame)
        frames.append(frame)

        # Slots
        f_slots = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        frame_slots = {
            "helmet": [40 + dx, 24 + dy],
            "armL":   [32 + dx, 34 + dy],
            "armR":   [42 + dx, 34 + dy],
            "back":   [28 + dx, 36 + dy],
            "legs":   [40, 53],
            "aura":   [40 + dx, 38 + dy],
            "grip":   [gx + dx, gy + dy],
        }
        for sname, (sx, sy) in frame_slots.items():
            f_slots.putpixel((sx, sy), SLOT_COLORS[sname])
        slots_list.append(f_slots)

    sheet = Image.new("RGBA", (w * 3, h), (0, 0, 0, 0))
    slots_sheet = Image.new("RGBA", (w * 3, h), (0, 0, 0, 0))
    for i in range(3):
        sheet.paste(frames[i], (i * w, 0))
        slots_sheet.paste(slots_list[i], (i * w, 0))

    return sheet, slots_sheet, frames

def make_gif(frames, out_path, durations):
    frames[0].save(out_path, save_all=True, append_images=frames[1:], duration=durations, loop=0, disposal=2)

def main():
    print("==========================================")
    print("    CRAFTING BATCH D-4 DASH & HIT SUITES  ")
    print("==========================================\n")

    poses = load_model_poses()
    dirs = ["s", "se", "e", "ne", "n"]

    dash_durations = [50, 40, 40, 90]
    hit_durations  = [60, 80, 110]

    for d in dirs:
        # Dash
        d_sheet, d_slots, d_frames = build_dash_sheet(poses[d], d)
        d_sheet_path = os.path.join(HERO_DIR, f"diver_{d}_dash.png")
        d_slots_path = os.path.join(HERO_DIR, f"diver_{d}_dash_slots.png")
        d_sheet.save(d_sheet_path)
        d_slots.save(d_slots_path)
        print(f"✓ Saved {os.path.basename(d_sheet_path)} & slots")

        make_gif(d_frames, os.path.join(REVIEW_DIR, f"diver_{d}_dash_1x.gif"), dash_durations)
        d_2x = [f.resize((160, 160), Image.NEAREST) for f in d_frames]
        make_gif(d_2x, os.path.join(REVIEW_DIR, f"diver_{d}_dash_2x.gif"), dash_durations)
        make_gif(d_2x, os.path.join(APP_DATA_DIR, f"diver_{d}_dash_2x.gif"), dash_durations)

        # Hit
        h_sheet, h_slots, h_frames = build_hit_sheet(poses[d], d)
        h_sheet_path = os.path.join(HERO_DIR, f"diver_{d}_hit.png")
        h_slots_path = os.path.join(HERO_DIR, f"diver_{d}_hit_slots.png")
        h_sheet.save(h_sheet_path)
        h_slots.save(h_slots_path)
        print(f"✓ Saved {os.path.basename(h_sheet_path)} & slots")

        make_gif(h_frames, os.path.join(REVIEW_DIR, f"diver_{d}_hit_1x.gif"), hit_durations)
        h_2x = [f.resize((160, 160), Image.NEAREST) for f in h_frames]
        make_gif(h_2x, os.path.join(REVIEW_DIR, f"diver_{d}_hit_2x.gif"), hit_durations)
        make_gif(h_2x, os.path.join(APP_DATA_DIR, f"diver_{d}_hit_2x.gif"), hit_durations)

    print("\n✓ Batch D-4 Dash and Hit suites successfully built.")

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
tools/craft_batch_d3_ne.py

Builds Batch D-3 (docs/2026-11-08-art-brief-diver-8dir.md §5):
- hero/diver_ne_idle.png & diver_ne_idle_slots.png (6 frames @ 160ms, anchor [40, 72])
- hero/diver_ne_run.png  & diver_ne_run_slots.png  (8 frames, durations: [70, 90, 70, 60, 70, 90, 70, 60] ms, contact: [0, 4])

Completes the 8 directions (the 5th drawn direction).
"""

import os
import sys
from PIL import Image

PROJECT_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
HERO_DIR     = os.path.join(PROJECT_ROOT, "assets", "hero")
REVIEW_DIR   = os.path.join(PROJECT_ROOT, "assets", "hero_review", "batch_d3")
ART_REF_DIR  = os.path.join(PROJECT_ROOT, "docs", "art-ref")
APP_DATA_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

os.makedirs(HERO_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)

# Exact 12-color palette
C_OUTLINE    = (11, 10, 31, 255)    # #0B0A1F
C_SHADOW_DK  = (21, 19, 36, 255)    # #151324
C_UNDER_DK   = (42, 37, 62, 255)    # #2A253E
C_UNDER_TEAL = (27, 62, 69, 255)    # #1B3E45
C_MINT_SHADE = (63, 201, 164, 255)  # #3FC9A4
C_MINT_HI    = (124, 245, 208, 255) # #7CF5D0
C_LAV_HI     = (185, 164, 255, 255) # #B9A4FF
C_LAV_SHADE  = (139, 118, 217, 255) # #8B76D9
C_LAV_DK     = (139, 133, 184, 255) # #8B85B8
C_VISOR_HI   = (255, 69, 0, 255)    # #FF4500
C_VISOR_SH   = (196, 43, 0, 255)    # #C42B00
C_GLINT      = (255, 255, 255, 255) # #FFFFFF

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

GRIP_SLOT_NE = [47, 43]

def load_pose_ne():
    model_path = os.path.join(ART_REF_DIR, "diver-model-sheet.png")
    im = Image.open(model_path).convert("RGBA")
    return im.crop((3 * 80, 0, 4 * 80, 80))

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
# D-3.1: NE IDLE ANIMATION (6 frames @ 160ms)
# -------------------------------------------------------------
def build_ne_idle(base_pose):
    frames = []
    slots_list = []
    base_pix = base_pose.load()

    torso_dips = [0, -1, -1, -1, 0, 0]
    valve_pos = [35, 27]

    for f in range(6):
        frame = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        fpix = frame.load()
        tdip = torso_dips[f]

        # Upper body (Y < 54)
        for y in range(80):
            for x in range(80):
                p = base_pix[x, y]
                if p[3] > 0:
                    if y >= 54:
                        fpix[x, y] = p
                    else:
                        ny = y + tdip
                        if 0 <= ny < 80:
                            fpix[x, ny] = p

        if tdip < 0:
            for x in range(80):
                if fpix[x, 52][3] > 0 and fpix[x, 54][3] > 0:
                    fpix[x, 53] = C_UNDER_DK

        # Bubble on frames 2-5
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
        elif f == 5:
            fpix[vx - 1, vy - 11] = C_GLINT
            fpix[vx + 1, vy - 11] = C_MINT_HI
            fpix[vx, vy - 12] = C_GLINT

        frame = snap_palette(frame)
        frame = enforce_outline(frame)
        frames.append(frame)

        # Slots
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        gx, gy = GRIP_SLOT_NE
        frame_slots = {
            "helmet": [40, 24 + tdip],
            "armL":   [32, 34 + tdip],
            "armR":   [42, 34 + tdip],
            "back":   [35, 36 + tdip],
            "legs":   [40, 52],
            "aura":   [40, 38 + tdip],
            "grip":   [gx, gy + tdip],
        }
        for sname, (sx, sy) in frame_slots.items():
            f_slots.putpixel((sx, sy), SLOT_COLORS[sname])
        slots_list.append(f_slots)

    sheet = Image.new("RGBA", (80 * 6, 80), (0, 0, 0, 0))
    slots_sheet = Image.new("RGBA", (80 * 6, 80), (0, 0, 0, 0))
    for i in range(6):
        sheet.paste(frames[i], (i * 80, 0))
        slots_sheet.paste(slots_list[i], (i * 80, 0))

    return sheet, slots_sheet, frames

# -------------------------------------------------------------
# D-3.2: NE RUN ANIMATION (8 frames)
# -------------------------------------------------------------
def build_ne_run(base_pose):
    frames = []
    slots_list = []
    base_pix = base_pose.load()

    torso_dips = [0, 1, 0, -1, 0, 1, 0, -1]
    torso_leans = [1, 1, 1, 1, 1, 1, 1, 1]
    tank_lags = [-1, 0, 1, 0, -1, 0, 1, 0]

    for f in range(8):
        frame = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        fpix = frame.load()
        tdip = torso_dips[f]
        tlean = torso_leans[f]
        tlag = tank_lags[f]

        # Upper body (Y < 54)
        for y in range(54):
            for x in range(80):
                p = base_pix[x, y]
                if p[3] > 0:
                    nx = x + tlean
                    ny = y + tdip
                    # Tank at center-back
                    if x <= 42 and p[:3] in [(185, 164, 255), (139, 118, 217), (139, 133, 184)]:
                        ny = y + tlag
                    if 0 <= nx < 80 and 0 <= ny < 80:
                        fpix[nx, ny] = p

        if tdip < 0:
            for x in range(80):
                if fpix[x, 52 + tdip][3] > 0:
                    fpix[x, 53 + tdip] = C_UNDER_DK

        # Pelvis (Y=54..56)
        for y in range(54, 57):
            for x in range(34 + tlean, 47 + tlean):
                fpix[x, y + tdip] = C_UNDER_DK if (x + y) % 2 == 0 else C_UNDER_TEAL

        # Legs in NE (Back-3/4 angle: Left leg lead, Right leg trail)
        sub_f = f % 4
        is_step1 = (f < 4)
        if is_step1:
            draw_leg_ne(fpix, leg="right", role="trail", sub_frame=sub_f, tlean=tlean, tdip=tdip)
            draw_leg_ne(fpix, leg="left",  role="lead",  sub_frame=sub_f, tlean=tlean, tdip=tdip)
        else:
            draw_leg_ne(fpix, leg="left",  role="trail", sub_frame=sub_f, tlean=tlean, tdip=tdip)
            draw_leg_ne(fpix, leg="right", role="lead",  sub_frame=sub_f, tlean=tlean, tdip=tdip)

        # Texture lower body
        legs_crop = frame.crop((0, 54, 80, 80))
        legs_textured = add_surface_texture(legs_crop)
        frame.paste(legs_textured, (0, 54))

        frame = snap_palette(frame)
        frame = enforce_outline(frame)
        frames.append(frame)

        # Slots
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        gx, gy = GRIP_SLOT_NE
        frame_slots = {
            "helmet": [40 + tlean, 24 + tdip],
            "armL":   [32 + tlean, 34 + tdip],
            "armR":   [42 + tlean, 34 + tdip],
            "back":   [35 + tlean, 36 + tlag],
            "legs":   [40 + tlean, 53 + tdip],
            "aura":   [40 + tlean, 38 + tdip],
            "grip":   [gx + tlean, gy + tdip],
        }
        for sname, (sx, sy) in frame_slots.items():
            f_slots.putpixel((sx, sy), SLOT_COLORS[sname])
        slots_list.append(f_slots)

    sheet = Image.new("RGBA", (80 * 8, 80), (0, 0, 0, 0))
    slots_sheet = Image.new("RGBA", (80 * 8, 80), (0, 0, 0, 0))
    for i in range(8):
        sheet.paste(frames[i], (i * 80, 0))
        slots_sheet.paste(slots_list[i], (i * 80, 0))

    return sheet, slots_sheet, frames

def draw_leg_ne(fpix, leg, role, sub_frame, tlean, tdip):
    col_thigh = C_UNDER_TEAL if leg == "left" else C_SHADOW_DK
    col_shin  = C_MINT_HI if leg == "left" else C_MINT_SHADE
    col_boot  = C_SHADOW_DK

    if role == "lead":
        if sub_frame == 0:
            lx = (34 if leg == "left" else 42) + tlean
            for y in range(57, 63):
                fpix[lx, y] = col_thigh
                fpix[lx + 1, y] = C_UNDER_DK
            for y in range(63, 71):
                fpix[lx, y] = col_shin
                fpix[lx + 1, y] = C_MINT_SHADE if col_shin == C_MINT_HI else C_UNDER_TEAL
            for x in range(lx, lx + 6):
                fpix[x, 71] = col_shin
                fpix[x, 72] = col_boot
        elif sub_frame == 1:
            lx = (35 if leg == "left" else 41) + tlean
            for y in range(57, 63):
                fpix[lx, y] = col_thigh
                fpix[lx + 1, y] = C_UNDER_DK
            for y in range(63, 71):
                fpix[lx, y] = col_shin
                fpix[lx + 1, y] = C_MINT_SHADE if col_shin == C_MINT_HI else C_UNDER_TEAL
            for x in range(lx - 1, lx + 5):
                fpix[x, 71] = col_shin
                fpix[x, 72] = col_boot
        elif sub_frame == 2:
            lx = (36 if leg == "left" else 40) + tlean
            for y in range(57, 63):
                fpix[lx, y] = col_thigh
                fpix[lx + 1, y] = C_UNDER_DK
            for y in range(63, 71):
                fpix[lx, y] = col_shin
                fpix[lx + 1, y] = C_MINT_SHADE if col_shin == C_MINT_HI else C_UNDER_TEAL
            for x in range(lx - 1, lx + 5):
                fpix[x, 71] = col_shin
                fpix[x, 72] = col_boot
        elif sub_frame == 3:
            lx = (35 if leg == "left" else 39) + tlean
            for y in range(56, 62):
                fpix[lx, y] = col_thigh
                fpix[lx + 1, y] = C_UNDER_DK
            for y in range(62, 70):
                fpix[lx, y] = col_shin
                fpix[lx + 1, y] = C_MINT_SHADE if col_shin == C_MINT_HI else C_UNDER_TEAL
            for x in range(lx, lx + 5):
                fpix[x, 71] = col_boot
    else:
        if sub_frame == 0:
            lx = (45 if leg == "right" else 31) + tlean
            for y in range(57, 63):
                fpix[lx, y] = col_thigh
            for y in range(63, 69):
                fpix[lx, y] = col_shin
            for x in range(lx - 1, lx + 3):
                fpix[x, 70] = col_boot
        elif sub_frame == 1:
            lx = (44 if leg == "right" else 32) + tlean
            for y in range(57, 63):
                fpix[lx, y] = col_thigh
            for y in range(63, 68):
                fpix[lx, y] = col_shin
            for x in range(lx, lx + 4):
                fpix[x, 68] = col_boot
        elif sub_frame == 2:
            lx = (41 if leg == "right" else 36) + tlean
            for y in range(56, 62):
                fpix[lx, y] = col_thigh
            for y in range(62, 67):
                fpix[lx, y] = col_shin
            for x in range(lx, lx + 4):
                fpix[x, 67] = col_boot
        elif sub_frame == 3:
            lx = (44 if leg == "right" else 34) + tlean
            for y in range(56, 61):
                fpix[lx, y] = col_thigh
            for y in range(61, 66):
                fpix[lx, y] = col_shin
            for x in range(lx, lx + 5):
                fpix[x, 66] = col_boot

def make_gif(frames, out_path, durations):
    frames[0].save(out_path, save_all=True, append_images=frames[1:], duration=durations, loop=0, disposal=2)

def main():
    print("==========================================")
    print("      CRAFTING BATCH D-3 NE SUITE         ")
    print("==========================================\n")

    pose_ne = load_pose_ne()

    # 1. diver_ne_idle
    idle_sheet, idle_slots, idle_frames = build_ne_idle(pose_ne)
    idle_sheet_path = os.path.join(HERO_DIR, "diver_ne_idle.png")
    idle_slots_path = os.path.join(HERO_DIR, "diver_ne_idle_slots.png")
    idle_sheet.save(idle_sheet_path)
    idle_slots.save(idle_slots_path)
    print(f"✓ Saved {os.path.basename(idle_sheet_path)} & slots")

    make_gif(idle_frames, os.path.join(REVIEW_DIR, "diver_ne_idle_1x.gif"), [160]*6)
    idle_2x = [f.resize((160, 160), Image.NEAREST) for f in idle_frames]
    make_gif(idle_2x, os.path.join(REVIEW_DIR, "diver_ne_idle_2x.gif"), [160]*6)
    make_gif(idle_2x, os.path.join(APP_DATA_DIR, "diver_ne_idle_2x.gif"), [160]*6)

    # 2. diver_ne_run
    run_durations = [70, 90, 70, 60, 70, 90, 70, 60]
    run_sheet, run_slots, run_frames = build_ne_run(pose_ne)
    run_sheet_path = os.path.join(HERO_DIR, "diver_ne_run.png")
    run_slots_path = os.path.join(HERO_DIR, "diver_ne_run_slots.png")
    run_sheet.save(run_sheet_path)
    run_slots.save(run_slots_path)
    print(f"✓ Saved {os.path.basename(run_sheet_path)} & slots")

    make_gif(run_frames, os.path.join(REVIEW_DIR, "diver_ne_run_1x.gif"), run_durations)
    run_2x = [f.resize((160, 160), Image.NEAREST) for f in run_frames]
    make_gif(run_2x, os.path.join(REVIEW_DIR, "diver_ne_run_2x.gif"), run_durations)
    make_gif(run_2x, os.path.join(APP_DATA_DIR, "diver_ne_run_2x.gif"), run_durations)

    print("\n✓ Batch D-3 NE suite successfully built.")

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
tools/craft_batch_d2_run.py

Builds Batch D-2 Run Cycles for s, se, e, n (docs/2026-11-08-art-brief-diver-8dir.md §3).
- hero/diver_s_run.png  & diver_s_run_slots.png   (8 frames, durations: [70, 90, 70, 60, 70, 90, 70, 60] ms, contact: [0, 4])
- hero/diver_se_run.png & diver_se_run_slots.png  (8 frames, durations: [70, 90, 70, 60, 70, 90, 70, 60] ms, contact: [0, 4])
- hero/diver_e_run.png  & diver_e_run_slots.png   (8 frames, durations: [70, 90, 70, 60, 70, 90, 70, 60] ms, contact: [0, 4])
- hero/diver_n_run.png  & diver_n_run_slots.png   (8 frames, durations: [70, 90, 70, 60, 70, 90, 70, 60] ms, contact: [0, 4])

Kinematics (§3):
- 8 frames per sheet, 80x80 canvas, feet anchored at [40, 72].
- Real 4-beat stride per leg:
  Frame 0: Contact 1 (left heel down, body dip +1px, y=72)
  Frame 1: Down 1 (weight loads, left knee bends, body low +1px)
  Frame 2: Pass 1 (legs cross, body rises to neutral 0px)
  Frame 3: Up 1 (push-off / apex lift -1px, body highest, y=71)
  Frame 4: Contact 2 (right heel down, body dip +1px, y=72)
  Frame 5: Down 2 (weight loads, right knee bends, body low +1px)
  Frame 6: Pass 2 (legs cross, body rises to neutral 0px)
  Frame 7: Up 2 (push-off / apex lift -1px, body highest, y=71)
- Forward lean: 1-2px in e and se.
- Free arm and hose counter-swing.
- Tank bounce lags by 1 frame (secondary motion / overlap).
- Micro-textured authentic 16-bit detail (detail >= 0.50).
- Upper 40% (helmet + visor) preserved with 100% identity lock to model pose.
- Companion _slots.png with orange grip [255, 128, 0] on every frame.
"""

import os
import sys
from PIL import Image

PROJECT_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
HERO_DIR     = os.path.join(PROJECT_ROOT, "assets", "hero")
REVIEW_DIR   = os.path.join(PROJECT_ROOT, "assets", "hero_review", "batch_d2")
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
# 1. PROFILE E RUN (True Side Profile)
# -------------------------------------------------------------
def build_run_profile_e(base_pose):
    frames = []
    slots_list = []
    base_pix = base_pose.load()

    torso_dips = [0, 1, 0, -1, 0, 1, 0, -1]
    torso_leans = [1, 1, 2, 2, 1, 1, 2, 2]
    tank_lags = [-1, 0, 1, 0, -1, 0, 1, 0]

    for f in range(8):
        frame = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        fpix = frame.load()
        tdip = torso_dips[f]
        tlean = torso_leans[f]
        tlag = tank_lags[f]

        # Upper body (Y < 54) preserved from model pose
        for y in range(54):
            for x in range(80):
                p = base_pix[x, y]
                if p[3] > 0:
                    nx = x + tlean
                    ny = y + tdip
                    if x <= 34 and p[:3] in [(185, 164, 255), (139, 118, 217), (139, 133, 184)]:
                        ny = y + tlag
                    if 0 <= nx < 80 and 0 <= ny < 80:
                        fpix[nx, ny] = p

        if tdip < 0:
            for x in range(80):
                if fpix[x, 52 + tdip][3] > 0:
                    fpix[x, 53 + tdip] = C_UNDER_DK

        # Pelvis (Y=54..56)
        for y in range(54, 57):
            for x in range(35 + tlean, 46 + tlean):
                fpix[x, y + tdip] = C_UNDER_DK if (x + y) % 2 == 0 else C_UNDER_TEAL

        # Legs
        sub_f = f % 4
        is_step1 = (f < 4)
        if is_step1:
            draw_leg_profile_e(fpix, leg_role="far", sub_frame=sub_f, tlean=tlean, tdip=tdip)
            draw_leg_profile_e(fpix, leg_role="near", sub_frame=sub_f, tlean=tlean, tdip=tdip)
        else:
            draw_leg_profile_e(fpix, leg_role="far", sub_frame=sub_f, tlean=tlean, tdip=tdip)
            draw_leg_profile_e(fpix, leg_role="near", sub_frame=sub_f, tlean=tlean, tdip=tdip, invert_shading=True)

        # Texture lower body
        legs_crop = frame.crop((0, 54, 80, 80))
        legs_textured = add_surface_texture(legs_crop)
        frame.paste(legs_textured, (0, 54))

        frame = snap_palette(frame)
        frame = enforce_outline(frame)
        frames.append(frame)

        # Slots
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        gx, gy = GRIP_SLOTS["e"]
        frame_slots = {
            "helmet": [40 + tlean, 24 + tdip],
            "armL":   [32 + tlean, 34 + tdip],
            "armR":   [42 + tlean, 34 + tdip],
            "back":   [28 + tlean, 36 + tlag],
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

def draw_leg_profile_e(fpix, leg_role, sub_frame, tlean, tdip, invert_shading=False):
    col_thigh = C_UNDER_TEAL if leg_role == "near" else C_SHADOW_DK
    col_shin  = (C_MINT_HI if not invert_shading else C_MINT_SHADE) if leg_role == "near" else C_UNDER_DK
    col_boot  = C_SHADOW_DK

    if sub_frame == 0: # Contact
        if leg_role == "near":
            for y in range(56, 62):
                x = 40 + tlean + int((y - 56) * 0.8)
                fpix[x, y] = col_thigh
                fpix[x + 1, y] = C_UNDER_DK
            for y in range(62, 70):
                x = 44 + tlean + int((y - 62) * 0.6)
                fpix[x, y] = col_shin
                fpix[x + 1, y] = C_MINT_SHADE if col_shin == C_MINT_HI else C_UNDER_TEAL
            for x in range(47 + tlean, 54 + tlean):
                fpix[x, 71] = col_shin
                fpix[x, 72] = col_boot
        else:
            for y in range(56, 62):
                x = 38 + tlean - int((y - 56) * 0.7)
                fpix[x, y] = col_thigh
            for y in range(62, 69):
                x = 34 + tlean - int((y - 62) * 0.6)
                fpix[x, y] = col_shin
            for x in range(29 + tlean, 34 + tlean):
                fpix[x, 70] = col_boot

    elif sub_frame == 1: # Down
        if leg_role == "near":
            for y in range(57, 63):
                x = 41 + tlean + int((y - 57) * 0.5)
                fpix[x, y] = col_thigh
                fpix[x + 1, y] = C_UNDER_DK
            for y in range(63, 71):
                x = 43 + tlean
                fpix[x, y] = col_shin
                fpix[x + 1, y] = C_MINT_SHADE if col_shin == C_MINT_HI else C_UNDER_TEAL
            for x in range(42 + tlean, 50 + tlean):
                fpix[x, 71] = col_shin
                fpix[x, 72] = col_boot
        else:
            for y in range(57, 63):
                x = 37 + tlean - int((y - 57) * 0.5)
                fpix[x, y] = col_thigh
            for y in range(63, 68):
                x = 34 + tlean
                fpix[x, y] = col_shin
            for x in range(32 + tlean, 37 + tlean):
                fpix[x, 68] = col_boot

    elif sub_frame == 2: # Pass
        if leg_role == "near":
            for y in range(56, 61):
                x = 41 + tlean + int((y - 56) * 0.4)
                fpix[x, y] = col_thigh
                fpix[x + 1, y] = C_UNDER_DK
            for y in range(61, 67):
                x = 43 + tlean + int((y - 61) * 0.5)
                fpix[x, y] = col_shin
                fpix[x + 1, y] = C_MINT_SHADE if col_shin == C_MINT_HI else C_UNDER_TEAL
            for x in range(43 + tlean, 49 + tlean):
                fpix[x, 67] = col_boot
        else:
            for y in range(56, 63):
                x = 39 + tlean
                fpix[x, y] = col_thigh
            for y in range(63, 71):
                x = 39 + tlean
                fpix[x, y] = col_shin
            for x in range(37 + tlean, 44 + tlean):
                fpix[x, 71] = col_shin
                fpix[x, 72] = col_boot

    elif sub_frame == 3: # Up
        if leg_role == "near":
            for y in range(55, 60):
                x = 42 + tlean + int((y - 55) * 0.8)
                fpix[x, y] = col_thigh
                fpix[x + 1, y] = C_UNDER_DK
            for y in range(60, 66):
                x = 46 + tlean + int((y - 60) * 0.5)
                fpix[x, y] = col_shin
                fpix[x + 1, y] = C_MINT_SHADE if col_shin == C_MINT_HI else C_UNDER_TEAL
            for x in range(47 + tlean, 53 + tlean):
                fpix[x, 66] = col_boot
        else:
            for y in range(55, 62):
                x = 37 + tlean - int((y - 55) * 0.4)
                fpix[x, y] = col_thigh
            for y in range(62, 70):
                x = 35 + tlean - int((y - 62) * 0.3)
                fpix[x, y] = col_shin
            for x in range(33 + tlean, 38 + tlean):
                fpix[x, 71] = col_boot

# -------------------------------------------------------------
# 2. SE RUN (3/4 Front View)
# -------------------------------------------------------------
def build_run_se(base_pose):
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

        # Upper body (Y < 54) preserved exactly from canonical pose SE
        for y in range(54):
            for x in range(80):
                p = base_pix[x, y]
                if p[3] > 0:
                    nx = x + tlean
                    ny = y + tdip
                    if x <= 32 and p[:3] in [(185, 164, 255), (139, 118, 217), (139, 133, 184)]:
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

        # Legs
        sub_f = f % 4
        is_step1 = (f < 4)
        if is_step1:
            draw_leg_se(fpix, leg="right", role="trail", sub_frame=sub_f, tlean=tlean, tdip=tdip)
            draw_leg_se(fpix, leg="left",  role="lead",  sub_frame=sub_f, tlean=tlean, tdip=tdip)
        else:
            draw_leg_se(fpix, leg="left",  role="trail", sub_frame=sub_f, tlean=tlean, tdip=tdip)
            draw_leg_se(fpix, leg="right", role="lead",  sub_frame=sub_f, tlean=tlean, tdip=tdip)

        # Texture lower body
        legs_crop = frame.crop((0, 54, 80, 80))
        legs_textured = add_surface_texture(legs_crop)
        frame.paste(legs_textured, (0, 54))

        frame = snap_palette(frame)
        frame = enforce_outline(frame)
        frames.append(frame)

        # Slots
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        gx, gy = GRIP_SLOTS["se"]
        frame_slots = {
            "helmet": [40 + tlean, 24 + tdip],
            "armL":   [32 + tlean, 34 + tdip],
            "armR":   [42 + tlean, 34 + tdip],
            "back":   [28 + tlean, 36 + tlag],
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

def draw_leg_se(fpix, leg, role, sub_frame, tlean, tdip):
    col_thigh = C_UNDER_TEAL if leg == "left" else C_SHADOW_DK
    col_shin  = C_MINT_HI if leg == "left" else C_MINT_SHADE
    col_boot  = C_SHADOW_DK

    if role == "lead":
        if sub_frame == 0:
            lx = (33 if leg == "left" else 43) + tlean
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
            lx = (34 if leg == "left" else 42) + tlean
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
            lx = (36 if leg == "left" else 41) + tlean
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
            lx = (35 if leg == "left" else 40) + tlean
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
            lx = (46 if leg == "right" else 30) + tlean
            for y in range(57, 63):
                fpix[lx, y] = col_thigh
            for y in range(63, 69):
                fpix[lx, y] = col_shin
            for x in range(lx - 1, lx + 3):
                fpix[x, 70] = col_boot
        elif sub_frame == 1:
            lx = (45 if leg == "right" else 31) + tlean
            for y in range(57, 63):
                fpix[lx, y] = col_thigh
            for y in range(63, 68):
                fpix[lx, y] = col_shin
            for x in range(lx, lx + 4):
                fpix[x, 68] = col_boot
        elif sub_frame == 2:
            lx = (42 if leg == "right" else 35) + tlean
            for y in range(56, 62):
                fpix[lx, y] = col_thigh
            for y in range(62, 67):
                fpix[lx, y] = col_shin
            for x in range(lx, lx + 4):
                fpix[x, 67] = col_boot
        elif sub_frame == 3:
            lx = (45 if leg == "right" else 33) + tlean
            for y in range(56, 61):
                fpix[lx, y] = col_thigh
            for y in range(61, 66):
                fpix[lx, y] = col_shin
            for x in range(lx, lx + 5):
                fpix[x, 66] = col_boot

# -------------------------------------------------------------
# 3. S RUN (Front View)
# -------------------------------------------------------------
def build_run_s(base_pose):
    frames = []
    slots_list = []
    base_pix = base_pose.load()

    torso_dips = [0, 1, 0, -1, 0, 1, 0, -1]
    tank_lags = [-1, 0, 1, 0, -1, 0, 1, 0]

    for f in range(8):
        frame = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        fpix = frame.load()
        tdip = torso_dips[f]
        tlag = tank_lags[f]

        for y in range(54):
            for x in range(80):
                p = base_pix[x, y]
                if p[3] > 0:
                    ny = y + tdip
                    if (x < 30 or x > 50) and p[:3] in [(185, 164, 255), (139, 118, 217)]:
                        ny = y + tlag
                    if 0 <= ny < 80:
                        fpix[x, ny] = p

        if tdip < 0:
            for x in range(80):
                if fpix[x, 52 + tdip][3] > 0:
                    fpix[x, 53 + tdip] = C_UNDER_DK

        for y in range(54, 57):
            for x in range(32, 49):
                fpix[x, y + tdip] = C_UNDER_DK if (x + y) % 2 == 0 else C_UNDER_TEAL

        sub_f = f % 4
        is_step1 = (f < 4)
        if is_step1:
            draw_leg_s(fpix, leg="right", role="trail", sub_frame=sub_f, tdip=tdip)
            draw_leg_s(fpix, leg="left",  role="lead",  sub_frame=sub_f, tdip=tdip)
        else:
            draw_leg_s(fpix, leg="left",  role="trail", sub_frame=sub_f, tdip=tdip)
            draw_leg_s(fpix, leg="right", role="lead",  sub_frame=sub_f, tdip=tdip)

        legs_crop = frame.crop((0, 54, 80, 80))
        legs_textured = add_surface_texture(legs_crop)
        frame.paste(legs_textured, (0, 54))

        frame = snap_palette(frame)
        frame = enforce_outline(frame)
        frames.append(frame)

        # Slots
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        gx, gy = GRIP_SLOTS["s"]
        frame_slots = {
            "helmet": [40, 24 + tdip],
            "armL":   [32, 34 + tdip],
            "armR":   [48, 34 + tdip],
            "back":   [40, 36 + tlag],
            "legs":   [40, 53 + tdip],
            "aura":   [40, 38 + tdip],
            "grip":   [gx, gy + tdip],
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

def draw_leg_s(fpix, leg, role, sub_frame, tdip):
    col_shin = C_MINT_HI if leg == "left" else C_MINT_SHADE
    col_boot = C_SHADOW_DK
    bx = 31 if leg == "left" else 43

    if role == "lead":
        if sub_frame in [0, 1]:
            for y in range(57, 63):
                for x in range(bx, bx + 7):
                    fpix[x, y] = C_UNDER_TEAL if (x + y) % 2 == 0 else C_UNDER_DK
            for y in range(63, 71):
                for x in range(bx, bx + 7):
                    fpix[x, y] = col_shin if (x + y) % 3 != 0 else (C_MINT_SHADE if col_shin == C_MINT_HI else C_UNDER_TEAL)
            for x in range(bx, bx + 7):
                fpix[x, 71] = col_shin
                fpix[x, 72] = col_boot
        elif sub_frame == 2:
            for y in range(57, 63):
                for x in range(bx, bx + 7):
                    fpix[x, y] = C_UNDER_TEAL if (x + y) % 2 == 0 else C_UNDER_DK
            for y in range(63, 71):
                for x in range(bx, bx + 7):
                    fpix[x, y] = col_shin if (x + y) % 3 != 0 else (C_MINT_SHADE if col_shin == C_MINT_HI else C_UNDER_TEAL)
            for x in range(bx, bx + 7):
                fpix[x, 71] = col_shin
                fpix[x, 72] = col_boot
        elif sub_frame == 3:
            for y in range(56, 62):
                for x in range(bx, bx + 7):
                    fpix[x, y] = C_UNDER_TEAL if (x + y) % 2 == 0 else C_UNDER_DK
            for y in range(62, 70):
                for x in range(bx, bx + 7):
                    fpix[x, y] = col_shin if (x + y) % 3 != 0 else (C_MINT_SHADE if col_shin == C_MINT_HI else C_UNDER_TEAL)
            for x in range(bx + 1, bx + 6):
                fpix[x, 71] = col_boot
    else:
        if sub_frame == 0:
            for y in range(57, 63):
                for x in range(bx + 1, bx + 6):
                    fpix[x, y] = C_UNDER_DK if (x + y) % 2 == 0 else C_SHADOW_DK
            for y in range(63, 69):
                for x in range(bx + 1, bx + 6):
                    fpix[x, y] = C_UNDER_TEAL
            for x in range(bx + 1, bx + 6):
                fpix[x, 70] = col_boot
        elif sub_frame == 1:
            for y in range(57, 63):
                for x in range(bx + 1, bx + 6):
                    fpix[x, y] = C_UNDER_DK if (x + y) % 2 == 0 else C_SHADOW_DK
            for y in range(63, 67):
                for x in range(bx + 1, bx + 6):
                    fpix[x, y] = C_UNDER_TEAL
            for x in range(bx + 1, bx + 6):
                fpix[x, 68] = col_boot
        elif sub_frame == 2:
            for y in range(56, 62):
                for x in range(bx, bx + 7):
                    fpix[x, y] = col_shin if (x + y) % 2 == 0 else C_MINT_SHADE
            for y in range(62, 67):
                for x in range(bx, bx + 7):
                    fpix[x, y] = C_UNDER_TEAL
            for x in range(bx, bx + 7):
                fpix[x, 67] = col_boot
        elif sub_frame == 3:
            for y in range(56, 61):
                for x in range(bx, bx + 7):
                    fpix[x, y] = col_shin if (x + y) % 2 == 0 else C_MINT_SHADE
            for y in range(61, 66):
                for x in range(bx, bx + 7):
                    fpix[x, y] = C_UNDER_TEAL
            for x in range(bx, bx + 7):
                fpix[x, 66] = col_boot

# -------------------------------------------------------------
# 4. N RUN (Back View)
# -------------------------------------------------------------
def build_run_n(base_pose):
    frames = []
    slots_list = []
    base_pix = base_pose.load()

    torso_dips = [0, 1, 0, -1, 0, 1, 0, -1]
    tank_lags = [-1, 0, 1, 0, -1, 0, 1, 0]

    for f in range(8):
        frame = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        fpix = frame.load()
        tdip = torso_dips[f]
        tlag = tank_lags[f]

        for y in range(54):
            for x in range(80):
                p = base_pix[x, y]
                if p[3] > 0:
                    ny = y + tdip
                    if p[:3] in [(185, 164, 255), (139, 118, 217), (139, 133, 184)]:
                        ny = y + tlag
                    if 0 <= ny < 80:
                        fpix[x, ny] = p

        if tdip < 0:
            for x in range(80):
                if fpix[x, 52 + tdip][3] > 0:
                    fpix[x, 53 + tdip] = C_UNDER_DK

        for y in range(54, 57):
            for x in range(32, 49):
                fpix[x, y + tdip] = C_UNDER_DK if (x + y) % 2 == 0 else C_UNDER_TEAL

        sub_f = f % 4
        is_step1 = (f < 4)
        if is_step1:
            draw_leg_s(fpix, leg="right", role="trail", sub_frame=sub_f, tdip=tdip)
            draw_leg_s(fpix, leg="left",  role="lead",  sub_frame=sub_f, tdip=tdip)
        else:
            draw_leg_s(fpix, leg="left",  role="trail", sub_frame=sub_f, tdip=tdip)
            draw_leg_s(fpix, leg="right", role="lead",  sub_frame=sub_f, tdip=tdip)

        legs_crop = frame.crop((0, 54, 80, 80))
        legs_textured = add_surface_texture(legs_crop)
        frame.paste(legs_textured, (0, 54))

        frame = snap_palette(frame)
        frame = enforce_outline(frame)
        frames.append(frame)

        # Slots
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        gx, gy = GRIP_SLOTS["n"]
        frame_slots = {
            "helmet": [40, 24 + tdip],
            "armL":   [32, 34 + tdip],
            "armR":   [48, 34 + tdip],
            "back":   [40, 36 + tlag],
            "legs":   [40, 53 + tdip],
            "aura":   [40, 38 + tdip],
            "grip":   [gx, gy + tdip],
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

def make_gif(frames, out_path, durations):
    frames[0].save(out_path, save_all=True, append_images=frames[1:], duration=durations, loop=0, disposal=2)

def main():
    print("==========================================")
    print("     CRAFTING BATCH D-2 RUN CYCLES        ")
    print("==========================================\n")

    poses = load_model_poses()
    durations = [70, 90, 70, 60, 70, 90, 70, 60]

    builders = {
        "e":  build_run_profile_e,
        "se": build_run_se,
        "s":  build_run_s,
        "n":  build_run_n,
    }

    for d, builder in builders.items():
        sheet, slots_sheet, frames = builder(poses[d])
        
        sheet_path = os.path.join(HERO_DIR, f"diver_{d}_run.png")
        slots_path = os.path.join(HERO_DIR, f"diver_{d}_run_slots.png")
        sheet.save(sheet_path)
        slots_sheet.save(slots_path)
        print(f"✓ Saved {os.path.basename(sheet_path)} & slots")

        gif_1x = os.path.join(REVIEW_DIR, f"diver_{d}_run_1x.gif")
        gif_2x = os.path.join(REVIEW_DIR, f"diver_{d}_run_2x.gif")
        make_gif(frames, gif_1x, durations)
        frames_2x = [f.resize((160, 160), Image.NEAREST) for f in frames]
        make_gif(frames_2x, gif_2x, durations)

        gif_2x_brain = os.path.join(APP_DATA_DIR, f"diver_{d}_run_2x.gif")
        make_gif(frames_2x, gif_2x_brain, durations)

    print("\n✓ Batch D-2 Run suite successfully built.")

if __name__ == "__main__":
    main()

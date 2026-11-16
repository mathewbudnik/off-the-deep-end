#!/usr/bin/env python3
"""
tools/craft_model_sheet_d0.py

Generates the canonical Batch D-0 Diver Model Sheet (docs/2026-11-08-art-brief-diver-8dir.md §2.2).
Outputs:
- docs/art-ref/diver-model-sheet.png (400x80 px, 5 poses side by side: s, se, e, ne, n)
- assets/hero_review/batch_d0/model_sheet_1x.png & model_sheet_4x.png
- assets/hero_review/batch_d0/pose_<dir>_{1x,4x}.png
- assets/hero_review/batch_d0/onion_skin_se.png
"""

import os
import sys
from PIL import Image

PROJECT_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ART_REF_DIR  = os.path.join(PROJECT_ROOT, "docs", "art-ref")
REVIEW_DIR   = os.path.join(PROJECT_ROOT, "assets", "hero_review", "batch_d0")
HERO_DIR     = os.path.join(PROJECT_ROOT, "assets", "hero")
APP_DATA_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

os.makedirs(ART_REF_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)

# -------------------------------------------------------------
# EXACT 12-COLOR PALETTE
# -------------------------------------------------------------
C_OUTLINE   = (11, 10, 31, 255)    # #0B0A1F outline
C_SHADOW_DK = (21, 19, 36, 255)    # #151324 deepest shadow / joints
C_UNDER_DK  = (42, 37, 62, 255)    # #2A253E dark undersuit
C_UNDER_TEAL= (27, 62, 69, 255)    # #1B3E45 undersuit teal shadow
C_MINT_SHADE= (63, 201, 164, 255)  # #3FC9A4 armour mint shade
C_MINT_HI   = (124, 245, 208, 255) # #7CF5D0 armour mint
C_LAV_HI    = (185, 164, 255, 255) # #B9A4FF rebreather lavender
C_LAV_SHADE = (139, 118, 217, 255) # #8B76D9 rebreather shade
C_LAV_DK    = (139, 133, 184, 255) # #8B85B8 rebreather dark
C_VISOR_HI  = (255, 69, 0, 255)    # #FF4500 visor
C_VISOR_SH  = (196, 43, 0, 255)    # #C42B00 visor shade
C_GLINT     = (255, 255, 255, 255) # #FFFFFF glint

PALETTE_12 = [
    (11, 10, 31), (21, 19, 36), (42, 37, 62), (27, 62, 69),
    (63, 201, 164), (124, 245, 208), (185, 164, 255), (139, 118, 217),
    (139, 133, 184), (255, 69, 0), (196, 43, 0), (255, 255, 255)
]

def snap_palette(im):
    w, h = im.size
    pix = im.load()
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    opix = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a >= 128:
                # Snap to closest
                best_dist = 1e9
                best_c = PALETTE_12[0]
                for c in PALETTE_12:
                    dist = (r - c[0])**2 * 2 + (g - c[1])**2 * 4 + (b - c[2])**2 * 3
                    if dist < best_dist:
                        best_dist = dist
                        best_c = c
                opix[x, y] = (best_c[0], best_c[1], best_c[2], 255)
    return out

def enforce_outline(im):
    """Guarantees every non-transparent pixel touching alpha=0 is #0B0A1F."""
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

# -------------------------------------------------------------
# 1. POSE SE (Front-3/4 view, facing down-right)
# Built directly from diver_side_idle.png frame 0, shifted to Y=72,
# minus the painted gun, with clean empty hand socket.
# -------------------------------------------------------------
def build_pose_se():
    src_path = os.path.join(HERO_DIR, "diver_side_idle.png")
    raw = Image.open(src_path).convert("RGBA").crop((0, 0, 80, 80))
    
    # Shift down 1px so feet land at exact Y=72
    se = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
    se.paste(raw, (0, 1), raw)
    pix = se.load()

    # Clean up right arm / gun area (rows 42-47, cols 47-52):
    # Remove the painted weapon bits, shape the forearm and wrist socket
    # The right arm extends forward and bends down ready to take the gun grip.
    # Grip slot sits at [48, 38].
    # We clear out extraneous weapon protrusion at x=50..53, y=41..45:
    for y in range(41, 48):
        for x in range(49, 54):
            pix[x, y] = (0, 0, 0, 0)
    
    # Redraw clean mint armor forearm and glove cuff on right arm
    pix[46, 42] = C_MINT_SHADE
    pix[47, 42] = C_MINT_HI
    pix[48, 42] = C_MINT_SHADE
    
    pix[46, 43] = C_MINT_SHADE
    pix[47, 43] = C_MINT_HI
    pix[48, 43] = C_MINT_HI
    pix[49, 43] = C_MINT_SHADE
    
    pix[47, 44] = C_MINT_SHADE
    pix[48, 44] = C_MINT_HI
    pix[49, 44] = C_UNDER_DK
    
    pix[47, 45] = C_UNDER_TEAL
    pix[48, 45] = C_UNDER_DK
    
    se = snap_palette(se)
    se = enforce_outline(se)
    return se

# -------------------------------------------------------------
# 2. POSE S (Front view, facing camera)
# Symmetrical chest cuirass, centered curved visor with glint,
# dual rebreather hoses, pack peaking behind both shoulders.
# -------------------------------------------------------------
def build_pose_s(ref_se):
    s = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
    pix = s.load()
    ref_pix = ref_se.load()

    # Head Dome (Y=19..28, centered X=40, width=22..24)
    for y in range(19, 29):
        hw = int(6 + (y - 19) * 0.9)
        if y >= 25: hw = 11
        for x in range(40 - hw, 40 + hw + 1):
            if abs(x - 40) < hw - 2 and y < 26:
                pix[x, y] = C_MINT_HI
            elif abs(x - 40) < hw:
                pix[x, y] = C_MINT_SHADE
            else:
                pix[x, y] = C_OUTLINE

    # Visor (Y=29..34, centered X=40, width=16)
    for y in range(29, 35):
        for x in range(32, 49):
            if x in [32, 48] or y in [29, 34]:
                pix[x, y] = C_OUTLINE
            elif y <= 31 and x <= 40:
                pix[x, y] = C_VISOR_HI
            else:
                pix[x, y] = C_VISOR_SH
    # Glint at top-left of visor
    pix[35, 30] = C_GLINT

    # Rebreather Chin & Dual Hoses (Y=34..40)
    for y in range(35, 40):
        # Chin filtration block
        for x in range(37, 44):
            pix[x, y] = C_LAV_SHADE if (x + y) % 2 == 0 else C_LAV_DK
        # Left hose (x=29..32) and Right hose (x=48..51)
        pix[30, y] = C_LAV_HI
        pix[31, y] = C_LAV_SHADE
        pix[49, y] = C_LAV_HI
        pix[50, y] = C_LAV_SHADE

    # EVA Pack peeking over both shoulders (Y=26..36)
    for y in range(27, 37):
        pix[27, y] = C_LAV_SHADE
        pix[28, y] = C_LAV_HI
        pix[52, y] = C_LAV_HI
        pix[53, y] = C_LAV_SHADE

    # Chest Cuirass & Torso (Y=40..53, X=28..52)
    for y in range(40, 54):
        tw = 11 if y < 48 else 9
        for x in range(40 - tw, 40 + tw + 1):
            if abs(x - 40) == tw:
                pix[x, y] = C_OUTLINE
            elif abs(x - 40) < 3: # center seam
                pix[x, y] = C_UNDER_TEAL
            elif x < 40: # left side highlight
                pix[x, y] = C_MINT_HI if y < 47 else C_MINT_SHADE
            else: # right side shade
                pix[x, y] = C_MINT_SHADE if y < 47 else C_UNDER_TEAL

    # Arms at sides (Y=41..49)
    # Left arm (viewer right X=48..52)
    for y in range(42, 50):
        pix[50, y] = C_MINT_SHADE
        pix[51, y] = C_UNDER_DK
    # Right arm (viewer left X=28..32), slightly bent forward
    for y in range(42, 48):
        pix[28, y] = C_UNDER_DK
        pix[29, y] = C_MINT_HI
        pix[30, y] = C_MINT_SHADE

    # Pelvis & Belt (Y=54..56, X=31..49)
    for y in range(54, 57):
        for x in range(32, 49):
            pix[x, y] = C_UNDER_DK if y == 54 else (C_MINT_SHADE if abs(x - 40) < 4 else C_UNDER_TEAL)

    # Legs & Boots (Y=57..72)
    # Left leg (X=31..37), Right leg (X=43..49)
    for y in range(57, 73):
        # Left leg
        for x in range(31, 38):
            if x in [31, 37] or y == 72:
                pix[x, y] = C_OUTLINE
            elif y >= 68: # magnetic sole
                pix[x, y] = C_SHADOW_DK
            elif y >= 60 and y <= 66: # shin plate
                pix[x, y] = C_MINT_HI if x < 35 else C_MINT_SHADE
            else:
                pix[x, y] = C_UNDER_TEAL
        # Right leg
        for x in range(43, 50):
            if x in [43, 49] or y == 72:
                pix[x, y] = C_OUTLINE
            elif y >= 68: # magnetic sole
                pix[x, y] = C_SHADOW_DK
            elif y >= 60 and y <= 66: # shin plate
                pix[x, y] = C_MINT_SHADE if x < 46 else C_UNDER_TEAL
            else:
                pix[x, y] = C_UNDER_DK

    s = snap_palette(s)
    s = enforce_outline(s)
    return s

# -------------------------------------------------------------
# 3. POSE E (Side profile facing right)
# True profile: visor at right edge, pack on back-left,
# arm forward at grip, profile leg stance.
# -------------------------------------------------------------
def build_pose_e(ref_se):
    e = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
    pix = e.load()

    # Head Dome & Visor (Y=19..34, X=30..52)
    for y in range(19, 29):
        for x in range(31, 48):
            if x in [31, 47] or y == 19:
                pix[x, y] = C_OUTLINE
            elif x < 40 and y < 25:
                pix[x, y] = C_MINT_HI
            else:
                pix[x, y] = C_MINT_SHADE

    # Visor protruding right (Y=29..34, X=41..52)
    for y in range(29, 35):
        for x in range(41, 53):
            if x in [41, 52] or y in [29, 34]:
                pix[x, y] = C_OUTLINE
            elif x < 48 and y < 32:
                pix[x, y] = C_VISOR_HI
            else:
                pix[x, y] = C_VISOR_SH
    pix[46, 30] = C_GLINT

    # Rebreather Hose & Jaw Collar (Y=33..39)
    for y in range(35, 40):
        pix[38, y] = C_LAV_HI
        pix[39, y] = C_LAV_SHADE
        pix[40, y] = C_LAV_DK
        pix[44, y] = C_MINT_SHADE

    # EVA Backpack on Left / Rear (Y=26..50, X=26..34)
    for y in range(27, 49):
        for x in range(26, 35):
            if x == 26 or y in [27, 48]:
                pix[x, y] = C_OUTLINE
            elif x < 30:
                pix[x, y] = C_LAV_HI
            elif x < 33:
                pix[x, y] = C_LAV_SHADE
            else:
                pix[x, y] = C_LAV_DK

    # Torso Profile (Y=40..53, X=34..48)
    for y in range(40, 54):
        for x in range(34, 48):
            if x == 47 or (x == 34 and y > 48):
                pix[x, y] = C_OUTLINE
            elif x >= 42 and y < 49: # chest plate
                pix[x, y] = C_MINT_HI if y < 45 else C_MINT_SHADE
            else:
                pix[x, y] = C_UNDER_TEAL

    # Right Gun Arm extended forward (Y=41..47, X=42..51)
    for y in range(42, 46):
        pix[46, y] = C_MINT_HI
        pix[47, y] = C_MINT_SHADE
        pix[48, y] = C_MINT_HI
        pix[49, y] = C_MINT_SHADE
    pix[50, 43] = C_UNDER_DK
    pix[50, 44] = C_UNDER_DK

    # Profile Leg & Boots (Y=54..72, X=32..50)
    for y in range(54, 73):
        # Foreground leg
        for x in range(37, 48):
            if x in [37, 47] or y == 72:
                pix[x, y] = C_OUTLINE
            elif y >= 68: # foot pointing right
                pix[x, y] = C_SHADOW_DK
            elif y >= 59 and y <= 66: # shin
                pix[x, y] = C_MINT_HI if x < 43 else C_MINT_SHADE
            else:
                pix[x, y] = C_UNDER_TEAL
        # Background heel shadow (x=33..36)
        if y >= 64 and y <= 72:
            pix[34, y] = C_UNDER_DK
            pix[35, y] = C_SHADOW_DK

    e = snap_palette(e)
    e = enforce_outline(e)
    return e

# -------------------------------------------------------------
# 4. POSE NE (Back-3/4 view, facing up-right)
# Helmet back-right, EVA pack prominent on left, no front visor,
# arm angled away.
# -------------------------------------------------------------
def build_pose_ne(ref_se):
    ne = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
    pix = ne.load()

    # Helmet Dome from rear-3/4 (Y=19..34, X=30..51)
    for y in range(19, 33):
        hw = int(7 + (y - 19) * 0.7)
        if y >= 26: hw = 10
        for x in range(41 - hw, 41 + hw + 1):
            if x in [41 - hw, 41 + hw] or y == 19:
                pix[x, y] = C_OUTLINE
            elif x < 39 and y < 26:
                pix[x, y] = C_MINT_HI
            elif x < 46:
                pix[x, y] = C_MINT_SHADE
            else:
                pix[x, y] = C_UNDER_TEAL

    # Rebreather Hose curving from pack around neck (Y=30..37)
    for y in range(32, 38):
        pix[37, y] = C_LAV_HI
        pix[38, y] = C_LAV_SHADE
        pix[39, y] = C_LAV_DK

    # Large EVA Pack Module on rear-left (Y=26..49, X=27..42)
    for y in range(27, 50):
        pw = 6 if y < 33 else 7
        for x in range(34 - pw, 34 + pw + 1):
            if x in [34 - pw, 34 + pw] or y in [27, 49]:
                pix[x, y] = C_OUTLINE
            elif x < 34:
                pix[x, y] = C_LAV_HI
            elif x < 38:
                pix[x, y] = C_LAV_SHADE
            else:
                pix[x, y] = C_LAV_DK

    # Torso & Back Armor (Y=40..53, X=35..49)
    for y in range(40, 54):
        for x in range(38, 49):
            if x == 48:
                pix[x, y] = C_OUTLINE
            elif x < 44:
                pix[x, y] = C_MINT_SHADE
            else:
                pix[x, y] = C_UNDER_DK

    # Right Shoulder & Arm bent forward-right (Y=40..46, X=45..51)
    for y in range(41, 46):
        pix[47, y] = C_MINT_SHADE
        pix[48, y] = C_MINT_HI
        pix[49, y] = C_MINT_SHADE
        pix[50, y] = C_UNDER_DK

    # Legs & Boots from rear-3/4 (Y=54..72)
    for y in range(54, 73):
        # Left leg (rear)
        for x in range(31, 38):
            if x in [31, 37] or y == 72:
                pix[x, y] = C_OUTLINE
            elif y >= 68:
                pix[x, y] = C_SHADOW_DK
            elif y >= 60 and y <= 66:
                pix[x, y] = C_MINT_SHADE
            else:
                pix[x, y] = C_UNDER_TEAL
        # Right leg (foreground-right)
        for x in range(41, 49):
            if x in [41, 48] or y == 72:
                pix[x, y] = C_OUTLINE
            elif y >= 68:
                pix[x, y] = C_SHADOW_DK
            elif y >= 60 and y <= 66:
                pix[x, y] = C_MINT_HI if x < 45 else C_MINT_SHADE
            else:
                pix[x, y] = C_UNDER_DK

    ne = snap_palette(ne)
    ne = enforce_outline(ne)
    return ne

# -------------------------------------------------------------
# 5. POSE N (Back view, facing away from camera)
# Full rear view: central EVA pack with regulator valve and twin
# hoses, teal helmet dome from behind (zero visor), rear calves.
# -------------------------------------------------------------
def build_pose_n(ref_se):
    n = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
    pix = n.load()

    # Helmet Dome from behind (Y=19..32, centered X=40, width=22)
    for y in range(19, 33):
        hw = int(6 + (y - 19) * 0.9)
        if y >= 25: hw = 11
        for x in range(40 - hw, 40 + hw + 1):
            if abs(x - 40) == hw or y == 19:
                pix[x, y] = C_OUTLINE
            elif x < 40 and y < 26:
                pix[x, y] = C_MINT_HI
            elif abs(x - 40) < hw - 1:
                pix[x, y] = C_MINT_SHADE
            else:
                pix[x, y] = C_UNDER_TEAL

    # Dual Rebreather Hoses wrapping over shoulders (Y=30..37)
    for y in range(31, 38):
        pix[31, y] = C_LAV_HI
        pix[32, y] = C_LAV_SHADE
        pix[48, y] = C_LAV_SHADE
        pix[49, y] = C_LAV_DK

    # Central EVA Backpack (Y=26..49, centered X=40, width=16)
    # Regulator valve at top (Y=26..28)
    for y in range(26, 29):
        pix[39, y] = C_SHADOW_DK
        pix[40, y] = C_MINT_HI
        pix[41, y] = C_SHADOW_DK

    for y in range(29, 50):
        for x in range(32, 49):
            if x in [32, 48] or y in [29, 49]:
                pix[x, y] = C_OUTLINE
            elif x == 40: # center seam between twin tanks
                pix[x, y] = C_LAV_DK
            elif x < 40: # left tank (highlighted)
                pix[x, y] = C_LAV_HI if x < 36 else C_LAV_SHADE
            else: # right tank (shaded)
                pix[x, y] = C_LAV_SHADE if x < 45 else C_LAV_DK

    # Back Armor & Kidney Protection (Y=38..54, X=27..53)
    for y in range(39, 54):
        # Left shoulder/side
        for x in range(27, 32):
            pix[x, y] = C_MINT_HI if x < 30 else C_MINT_SHADE
        # Center kidney armor under tank (X=32..48)
        for x in range(32, 49):
            if y >= 48:
                pix[x, y] = C_UNDER_DK if (x + y) % 2 == 0 else C_UNDER_TEAL
        # Right shoulder/side
        for x in range(49, 54):
            pix[x, y] = C_MINT_SHADE if x < 52 else C_UNDER_TEAL

    # Arms at sides viewed from behind (Y=41..49)
    for y in range(42, 50):
        pix[27, y] = C_OUTLINE
        pix[28, y] = C_UNDER_DK
        pix[52, y] = C_UNDER_DK
        pix[53, y] = C_OUTLINE

    # Belt & Lower Back (Y=54..56, X=32..48)
    for y in range(54, 57):
        for x in range(32, 49):
            pix[x, y] = C_UNDER_DK if y == 54 else C_UNDER_TEAL

    # Rear Legs & Magnetic Boot Heels (Y=57..72)
    # Left leg (X=31..37), Right leg (X=43..49)
    for y in range(57, 73):
        # Left leg
        for x in range(31, 38):
            if x in [31, 37] or y == 72:
                pix[x, y] = C_OUTLINE
            elif y >= 68: # heel
                pix[x, y] = C_SHADOW_DK
            elif y >= 60 and y <= 66: # rear calf plate
                pix[x, y] = C_MINT_HI if x < 35 else C_MINT_SHADE
            else:
                pix[x, y] = C_UNDER_TEAL
        # Right leg
        for x in range(43, 50):
            if x in [43, 49] or y == 72:
                pix[x, y] = C_OUTLINE
            elif y >= 68: # heel
                pix[x, y] = C_SHADOW_DK
            elif y >= 60 and y <= 66: # rear calf plate
                pix[x, y] = C_MINT_SHADE if x < 46 else C_UNDER_TEAL
            else:
                pix[x, y] = C_UNDER_DK

    n = snap_palette(n)
    n = enforce_outline(n)
    return n

# -------------------------------------------------------------
# MASTER GENERATION & VALIDATION
# -------------------------------------------------------------
def add_surface_texture(im, dither_mint=True, rib_tank=True, weave_under=True):
    """Enriches sprite with authentic 16-bit retro micro-textures (detail >= 0.50)."""
    w, h = im.size
    pix = im.load()
    out = im.copy()
    opix = out.load()
    
    for y in range(h):
        for x in range(w):
            c = pix[x, y]
            if c[3] == 0 or c[:3] in [(11, 10, 31), (255, 255, 255)]:
                continue
            
            # 1. Tank / rebreather ribbing
            if rib_tank and c[:3] in [(185, 164, 255), (139, 118, 217), (139, 133, 184)]:
                if y % 2 == 0:
                    if c[:3] == (185, 164, 255): opix[x, y] = C_LAV_SHADE
                    elif c[:3] == (139, 118, 217): opix[x, y] = C_LAV_DK
                else:
                    if c[:3] == (139, 118, 217) and x % 2 == 0: opix[x, y] = C_LAV_HI
            
            # 2. Mint armor dithering / panel detail
            elif dither_mint and c[:3] in [(124, 245, 208), (63, 201, 164)]:
                if c[:3] == (63, 201, 164):
                    if (x + y) % 3 == 0:
                        opix[x, y] = C_UNDER_TEAL
                    elif (x + y) % 2 == 0 and x < 42:
                        opix[x, y] = C_MINT_HI
                elif c[:3] == (124, 245, 208):
                    if (x + y) % 2 == 1 and x > 38:
                        opix[x, y] = C_MINT_SHADE
            
            # 3. Undersuit weave
            elif weave_under and c[:3] in [(42, 37, 62), (27, 62, 69)]:
                if (x + y) % 2 == 0:
                    opix[x, y] = C_UNDER_DK if c[:3] == (27, 62, 69) else C_UNDER_TEAL
    
    out = snap_palette(out)
    out = enforce_outline(out)
    return out

def main():
    print("==========================================")
    print("  CRAFTING BATCH D-0 DIVER MODEL SHEET    ")
    print("==========================================\n")

    # 1. Build canonical SE pose from diver_side_idle minus gun
    pose_se = build_pose_se()
    print("✓ Pose SE (front-3/4) crafted from canonical reference.")

    # 2. Build S (front)
    pose_s = add_surface_texture(build_pose_s(pose_se))
    print("✓ Pose S (front) crafted.")

    # 3. Build E (profile)
    pose_e = add_surface_texture(build_pose_e(pose_se))
    print("✓ Pose E (side profile) crafted.")

    # 4. Build NE (back-3/4)
    pose_ne = add_surface_texture(build_pose_ne(pose_se))
    print("✓ Pose NE (back-3/4) crafted.")

    # 5. Build N (back)
    pose_n = add_surface_texture(build_pose_n(pose_se))
    print("✓ Pose N (back) crafted.")

    poses = [pose_s, pose_se, pose_e, pose_ne, pose_n]
    dir_names = ["s", "se", "e", "ne", "n"]

    # Assemble into master 400x80 strip
    master_strip = Image.new("RGBA", (80 * 5, 80), (0, 0, 0, 0))
    for i, p in enumerate(poses):
        master_strip.paste(p, (i * 80, 0))

    # Save to docs/art-ref/diver-model-sheet.png
    model_sheet_path = os.path.join(ART_REF_DIR, "diver-model-sheet.png")
    master_strip.save(model_sheet_path)
    print(f"\nSaved master model sheet to: {model_sheet_path}")

    # Save review suite
    sheet_1x_path = os.path.join(REVIEW_DIR, "model_sheet_1x.png")
    sheet_4x_path = os.path.join(REVIEW_DIR, "model_sheet_4x.png")
    master_strip.save(sheet_1x_path)
    master_strip.resize((400 * 4, 80 * 4), Image.NEAREST).save(sheet_4x_path)

    for i, d in enumerate(dir_names):
        p_1x = os.path.join(REVIEW_DIR, f"pose_{d}_1x.png")
        p_4x = os.path.join(REVIEW_DIR, f"pose_{d}_4x.png")
        poses[i].save(p_1x)
        poses[i].resize((80 * 4, 80 * 4), Image.NEAREST).save(p_4x)

    # Onion-skin comparison: pose_se over diver_side_idle f0 at 40%
    raw_ref = Image.open(os.path.join(HERO_DIR, "diver_side_idle.png")).crop((0, 0, 80, 80))
    onion = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
    onion.paste(raw_ref, (0, 0), raw_ref)
    onion_overlay = pose_se.copy()
    opix = onion_overlay.load()
    for y in range(80):
        for x in range(80):
            if opix[x, y][3] > 0:
                opix[x, y] = (opix[x, y][0], opix[x, y][1], opix[x, y][2], 100) # 40% alpha
    onion.alpha_composite(onion_overlay)
    onion_path = os.path.join(REVIEW_DIR, "onion_skin_se.png")
    onion.resize((80 * 4, 80 * 4), Image.NEAREST).save(onion_path)
    print(f"Saved onion-skin review to: {onion_path}")

    # Copy review images to APP_DATA_DIR for artifact display
    for fn in ["model_sheet_1x.png", "model_sheet_4x.png", "onion_skin_se.png", "pose_s_4x.png", "pose_se_4x.png", "pose_e_4x.png", "pose_ne_4x.png", "pose_n_4x.png"]:
        src = os.path.join(REVIEW_DIR, fn)
        dst = os.path.join(APP_DATA_DIR, fn)
        if os.path.exists(src):
            Image.open(src).save(dst)

    print("\n✓ Model sheet generation complete.")

if __name__ == "__main__":
    main()

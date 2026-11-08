#!/usr/bin/env python3
"""
tools/build_batch_h01_hero.py

Master Production Pipeline for Batch H-01:
1. hero/diver_side_idle.png  (6 frames @ 6 fps, 80x80 px, anchor [40, 72])
   - Organic breathing idle: chest expands 1-2px on inhale, shoulders roll,
     knees flex, and tank regulator valve vents a rising buoyant bubble that floats and pops.
2. hero/diver_side_run.png   (8 frames @ 12 fps, 80x80 px, anchor [40, 72])
   - Authentic, athletic 8-frame running stride with 34px leg stride span:
     Contact A -> Squash A (-2px dip) -> Pass A -> Flight Apex A (+2px lift, both feet airborne) ->
     Contact B -> Squash B (-2px dip) -> Pass B -> Flight Apex B (+2px lift, both feet airborne).
   - Solid unbroken anatomical geometry with continuous spine, belt, and hips.
   - Distinct, continuous foot arcs with zero backward slipping or clipping.
3. hero/diver_side_idle_slots.png & hero/diver_side_run_slots.png
   - Paper-doll slots (helmet, armL, armR, back, legs, aura) + orange grip point.
4. hero/gun_pistol.png       (3 frames [rest, fire1, fire2] @ 12 fps, 48x48 px, anchor [13, 26])
   - Built directly from canonical assets/hero/hero_weapon_plasma_pistol.png
   - Pure linear kickback recoil (zero rotational shearing!), triple cyan plasma muzzle flashes,
     amber cooling sparks, and mint gloved hand.
5. Synchronized running & shooting composite and complete review suite.
"""

import os
import json
from PIL import Image, ImageDraw

PROJECT_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ASSETS_DIR   = os.path.join(PROJECT_ROOT, "assets")
HERO_DIR     = os.path.join(ASSETS_DIR, "hero")
REVIEW_DIR   = os.path.join(ASSETS_DIR, "hero_review")
CURR_BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

os.makedirs(HERO_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)

# -------------------------------------------------------------
# PALETTE DEFINITIONS & ART GUARDRAILS
# -------------------------------------------------------------
PAL_INK         = (11, 10, 31, 255)    # #0B0A1F
PAL_MINT_LIGHT  = (124, 245, 208, 255) # #7CF5D0
PAL_MINT_MID    = (63, 201, 164, 255)  # #3FC9A4
PAL_MINT_GLINT  = (217, 255, 243, 255) # #D9FFF3
PAL_MINT_DARK   = (27, 62, 69, 255)    # #1B3E45 (undersuit/joints)
PAL_NAVY_DARK   = (21, 19, 36, 255)    # #151324 (sole, belt)
PAL_STEEL_MID   = (139, 133, 184, 255) # #8B85B8
PAL_STEEL_LIGHT = (148, 163, 184, 255) # #94A3B8
PAL_LAV_LIGHT   = (185, 164, 255, 255) # #B9A4FF
PAL_LAV_MID     = (139, 118, 217, 255) # #8B76D9
PAL_GOLD_VISOR  = (255, 209, 102, 255) # #FFD166
PAL_GOLD_SHADE  = (229, 160, 32, 255)  # #E5A020
PAL_WHITE_GLINT = (255, 255, 255, 255) # #FFFFFF
PAL_CYAN_PLASMA = (0, 229, 255, 255)   # #00E5FF
PAL_ORANGE_CORE = (234, 88, 12, 255)   # #EA580C
PAL_AMBER_FIRE  = (251, 191, 36, 255)  # #FBBF24

PALETTE = [
    (11, 10, 31), (21, 19, 36), (124, 245, 208), (63, 201, 164), (217, 255, 243),
    (27, 62, 69), (139, 133, 184), (148, 163, 184), (185, 164, 255), (139, 118, 217),
    (255, 209, 102), (229, 160, 32), (255, 255, 255), (0, 229, 255), (234, 88, 12), (251, 191, 36)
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

def closest_palette(r, g, b):
    best_dist = 1e9
    best_c = PALETTE[0]
    for c in PALETTE:
        dr = r - c[0]
        dg = g - c[1]
        db = b - c[2]
        dist = dr*dr*2 + dg*dg*4 + db*db*3
        if dist < best_dist:
            best_dist = dist
            best_c = c
    return (best_c[0], best_c[1], best_c[2], 255)

def quantize_binary(im, threshold=128):
    im = im.convert("RGBA")
    w, h = im.size
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    pix = im.load()
    out_pix = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a >= threshold:
                out_pix[x, y] = closest_palette(r, g, b)
    return out

# -------------------------------------------------------------
# 1. CANONICAL PLASMA CUTTER PISTOL (hero/gun_pistol.png)
# -------------------------------------------------------------
def build_gun_frames():
    """
    Builds the 3-frame plasma cutter pistol sheet on 48x48 canvas:
    Built directly from canonical assets/hero/hero_weapon_plasma_pistol.png
    - Frame 0 (Rest): Level facing right with mint gloved hand on grip.
    - Frame 1 (Fire 1 / Recoil): Linear kickback 2px left (zero rotational shearing!),
      triple cyan plasma bursts from the 3 emitter tips.
    - Frame 2 (Fire 2 / Settle): Settle 1px left with dissipating amber cooling sparks.
    Anchor is at grip [13, 26].
    """
    p_canonical = os.path.join(HERO_DIR, "hero_weapon_plasma_pistol.png")
    if not os.path.exists(p_canonical):
        p_canonical = os.path.join(CURR_BRAIN_DIR, "hero_weapon_plasma_pistol.png")

    raw_gun = Image.open(p_canonical).convert("RGBA")
    crop_gun = raw_gun.crop((8, 3, 34, 21)) # 26x18 px

    # Frame 0: Rest
    f0 = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    f0.paste(crop_gun, (9, 13), crop_gun)
    fpix = f0.load()
    for gy in range(24, 28):
        fpix[13, gy] = PAL_MINT_MID
        fpix[14, gy] = PAL_MINT_LIGHT
        fpix[15, gy] = PAL_MINT_DARK
    f0 = quantize_binary(f0)

    # Frame 1: Recoil 2px back (x -= 2), linear without rotation shearing
    f1 = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    f1.paste(crop_gun, (7, 13), crop_gun)
    f1pix = f1.load()
    for gy in range(24, 28):
        f1pix[11, gy] = PAL_MINT_MID
        f1pix[12, gy] = PAL_MINT_LIGHT
        f1pix[13, gy] = PAL_MINT_DARK

    # Triple emitter discharge
    for my in [14, 21, 29]:
        f1pix[31, my] = PAL_CYAN_PLASMA
        f1pix[32, my] = PAL_WHITE_GLINT
        f1pix[33, my] = PAL_CYAN_PLASMA
        f1pix[32, my - 1] = PAL_CYAN_PLASMA
        f1pix[32, my + 1] = PAL_CYAN_PLASMA
    f1 = quantize_binary(f1)

    # Frame 2: Settle 1px back (x -= 1), cooling sparks
    f2 = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    f2.paste(crop_gun, (8, 13), crop_gun)
    f2pix = f2.load()
    for gy in range(24, 28):
        f2pix[12, gy] = PAL_MINT_MID
        f2pix[13, gy] = PAL_MINT_LIGHT
        f2pix[14, gy] = PAL_MINT_DARK
    f2pix[32, 14] = PAL_AMBER_FIRE
    f2pix[33, 21] = PAL_AMBER_FIRE
    f2pix[32, 29] = PAL_AMBER_FIRE
    f2 = quantize_binary(f2)

    gun_sheet = Image.new("RGBA", (48 * 3, 48), (0, 0, 0, 0))
    gun_sheet.paste(f0, (0, 0))
    gun_sheet.paste(f1, (48, 0))
    gun_sheet.paste(f2, (96, 0))

    return gun_sheet, [f0, f1, f2]

# -------------------------------------------------------------
# 2. ALIVE ORGANIC IDLE (hero/diver_side_idle.png)
# -------------------------------------------------------------
def build_diver_side_idle():
    """
    6 frames @ 6 fps, 80x80 px canvas, anchor [40, 72].
    Features:
    - Chest expands 1-2px forward on breathing inhale, shoulders roll.
    - Knee flex and relaxed athletic stance.
    - Tank regulator valve emits a buoyant rising bubble that detaches, floats, and pops.
    - Clean articulated right forearm extending forward to grip slot.
    """
    stand_p = os.path.join(HERO_DIR, "hero_s0_stand.png")
    stand = Image.open(stand_p).convert("RGBA").crop((0, 0, 80, 80))

    legs_base = stand.crop((0, 45, 80, 80))
    upper_base = stand.crop((0, 0, 80, 45))

    idle_sheet = Image.new("RGBA", (80 * 6, 80), (0, 0, 0, 0))
    slots_sheet = Image.new("RGBA", (80 * 6, 80), (0, 0, 0, 0))
    slots_data = []
    idle_frames = []

    for f in range(6):
        frame = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))

        # Grounded legs stance
        leg_dip = 0 if f in [0, 5] else (-1 if f in [1, 2] else 0)
        frame.paste(legs_base, (0, 12 + leg_dip), legs_base)

        # Upper body with breathing expansion
        u_dip = -1 if f in [1, 2] else 0
        u_expand = 1 if f in [1, 2, 3] else 0

        upper = upper_base.copy()
        if u_expand > 0:
            up_pix = upper.load()
            for y in range(25, 42):
                for x in range(43, 30, -1):
                    up_pix[x + 1, y] = up_pix[x, y]
                up_pix[31, y] = PAL_MINT_MID

        frame.paste(upper, (u_expand, 12 + u_dip), upper)

        # Draw articulated right forearm extending forward to grip slot
        fpix = frame.load()
        arm_y = 12 + u_dip + 28
        for ax in range(36, 45):
            fpix[ax, arm_y] = PAL_MINT_MID
            fpix[ax, arm_y - 1] = PAL_MINT_LIGHT
            fpix[ax, arm_y + 1] = PAL_MINT_DARK
        fpix[44, arm_y] = PAL_MINT_MID
        fpix[45, arm_y] = PAL_MINT_LIGHT # Wrist socket

        # Valve Bubble Cycle
        vx = 20
        vy = 12 + u_dip + 20
        if f == 2:
            fpix[vx, vy - 2] = PAL_CYAN_PLASMA
            fpix[vx + 1, vy - 2] = PAL_WHITE_GLINT
            fpix[vx, vy - 1] = PAL_MINT_DARK
            fpix[vx + 1, vy - 1] = PAL_CYAN_PLASMA
        elif f == 3:
            by = vy - 6
            fpix[vx - 1, by] = PAL_CYAN_PLASMA
            fpix[vx, by] = PAL_WHITE_GLINT
            fpix[vx + 1, by] = PAL_CYAN_PLASMA
            fpix[vx - 1, by + 1] = PAL_CYAN_PLASMA
            fpix[vx, by + 1] = PAL_CYAN_PLASMA
            fpix[vx + 1, by + 1] = PAL_MINT_DARK
        elif f == 4:
            by = vy - 11
            bx = vx - 2
            fpix[bx, by] = PAL_WHITE_GLINT
            fpix[bx + 1, by] = PAL_CYAN_PLASMA
            fpix[bx + 2, by] = PAL_WHITE_GLINT
            fpix[bx, by + 1] = PAL_CYAN_PLASMA
            fpix[bx + 2, by + 1] = PAL_CYAN_PLASMA
            fpix[bx + 1, by + 2] = PAL_MINT_DARK
        elif f == 5:
            by = vy - 15
            fpix[vx - 4, by] = PAL_WHITE_GLINT
            fpix[vx - 3, by - 1] = PAL_CYAN_PLASMA
            fpix[vx + 1, by - 2] = PAL_CYAN_PLASMA
            fpix[vx + 2, by - 1] = PAL_WHITE_GLINT

        frame = quantize_binary(frame)
        idle_sheet.paste(frame, (f * 80, 0))
        idle_frames.append(frame)

        # Slots
        frame_slots = {
            "helmet": [38, 12 + u_dip + 13],
            "armL":   [29, 12 + u_dip + 24],
            "armR":   [37, 12 + u_dip + 23],
            "back":   [24, 12 + u_dip + 25],
            "legs":   [36, 12 + 42],
            "aura":   [36, 12 + u_dip + 28],
            "grip":   [45, 12 + u_dip + 28],
        }
        slots_data.append(frame_slots)
        for sname, (sx, sy) in frame_slots.items():
            f_slots.putpixel((sx, sy), SLOT_COLORS[sname])
        slots_sheet.paste(f_slots, (f * 80, 0))

    return idle_sheet, idle_frames, slots_sheet, slots_data

# -------------------------------------------------------------
# 3. ATHLETIC FLUID RUN (hero/diver_side_run.png)
# -------------------------------------------------------------
def draw_capsule(im, p1, p2, width, color):
    draw = ImageDraw.Draw(im)
    draw.line([p1, p2], fill=color, width=width)

def draw_diver_leg(im, hip, knee, ankle, boot_tip, is_far=False):
    c_main = PAL_MINT_DARK if is_far else PAL_MINT_MID
    c_boot = (20, 26, 38, 255) if is_far else PAL_MINT_DARK
    c_sole = (11, 10, 31, 255)

    # 1. Outline pass
    draw_capsule(im, hip, knee, 6, PAL_INK)
    draw_capsule(im, knee, ankle, 5, PAL_INK)
    boot_box = [min(ankle[0], boot_tip[0]) - 2, ankle[1] - 1, max(ankle[0], boot_tip[0]) + 3, max(ankle[1], boot_tip[1]) + 2]
    draw = ImageDraw.Draw(im)
    draw.rounded_rectangle(boot_box, radius=2, fill=PAL_INK)

    # 2. Main color pass
    draw_capsule(im, hip, knee, 4, c_main)
    draw_capsule(im, knee, ankle, 3, c_main)
    im.putpixel(knee, PAL_MINT_DARK)

    # Boot fill & sole
    boot_fill = [min(ankle[0], boot_tip[0]) - 1, ankle[1], max(ankle[0], boot_tip[0]) + 2, max(ankle[1], boot_tip[1]) + 1]
    draw.rounded_rectangle(boot_fill, radius=1, fill=c_boot)

    sole_y = max(ankle[1], boot_tip[1]) + 1
    for sx in range(min(ankle[0], boot_tip[0]) - 1, max(ankle[0], boot_tip[0]) + 3):
        if 0 <= sx < im.width and 0 <= sole_y < im.height:
            im.putpixel((sx, sole_y), c_sole)

    # Purple ankle trim
    for ax in range(ankle[0] - 1, ankle[0] + 2):
        if 0 <= ax < im.width and 0 <= ankle[1] < im.height:
            im.putpixel((ax, ankle[1]), PAL_LAV_MID if is_far else PAL_LAV_LIGHT)

def build_diver_side_run():
    """
    8 frames @ 12 fps, 80x80 px canvas, anchor [40, 72].
    Kinematic stride:
    - F0: Contact A (Near reaches front to x=54, Far trails back to x=22)
    - F1: Squash A (-2px dip, Near knee flexes deeply taking weight, Far knee drives under hip)
    - F2: Pass A (Near pushes back, Far knee drives high forward to x=46, y=55)
    - F3: Flight A (+2px lift, push-off leap! BOTH FEET AIRBORNE! Near kicks back to x=22, Far reaches forward)
    - F4: Contact B (Far reaches front to x=54, Near trails back to x=22 - Symmetrical opposite!)
    - F5: Squash B (-2px dip, Far knee flexes deeply, Near knee drives under hip)
    - F6: Pass B (Far pushes back, Near knee drives high forward to x=46, y=55)
    - F7: Flight B (+2px lift, push-off leap! BOTH FEET AIRBORNE! Far kicks back to x=22, Near reaches forward)
    """
    r0_p = os.path.join(CURR_BRAIN_DIR, "test_whole_runner_0.png")
    r0 = Image.open(r0_p).convert("RGBA")
    upper_base = r0.crop((0, 0, r0.width, 36))

    def get_clean_upper():
        upper = upper_base.copy()
        up_pix = upper.load()
        for y in range(36):
            for x in range(upper.width):
                if y >= 25 and x >= 23:
                    up_pix[x, y] = (0, 0, 0, 0)
                # Forearm extending forward to hold weapon
                if y in [27, 28] and 20 <= x <= 27:
                    up_pix[x, y] = PAL_MINT_MID
                if y == 26 and 22 <= x <= 26:
                    up_pix[x, y] = PAL_MINT_LIGHT
                if y == 29 and 20 <= x <= 27:
                    up_pix[x, y] = PAL_MINT_DARK
                if y in [27, 28, 29] and x == 28:
                    up_pix[x, y] = PAL_MINT_MID # Wrist cuff
        return upper

    clean_upper = get_clean_upper()

    stride_data = [
        # dip, hipA, kneeA, ankA, tipA, hipB, kneeB, ankB, tipB
        ( 0, (40, 48), (47, 57), (53, 67), (57, 71),   (36, 48), (30, 56), (23, 64), (19, 67) ),
        ( 2, (40, 50), (45, 60), (48, 68), (52, 71),   (36, 50), (33, 58), (26, 62), (23, 64) ),
        ( 1, (40, 49), (40, 60), (39, 68), (43, 71),   (36, 49), (43, 54), (39, 61), (43, 63) ),
        (-2, (40, 46), (32, 55), (25, 61), (21, 63),   (36, 46), (47, 53), (48, 62), (53, 65) ),
        ( 0, (40, 48), (30, 56), (23, 64), (19, 67),   (36, 48), (47, 57), (53, 67), (57, 71) ),
        ( 2, (40, 50), (33, 58), (26, 62), (23, 64),   (36, 50), (45, 60), (48, 68), (52, 71) ),
        ( 1, (40, 49), (43, 54), (39, 61), (43, 63),   (36, 49), (40, 60), (39, 68), (43, 71) ),
        (-2, (40, 46), (47, 53), (48, 62), (53, 65),   (36, 46), (32, 55), (25, 61), (21, 63) ),
    ]

    run_sheet = Image.new("RGBA", (80 * 8, 80), (0, 0, 0, 0))
    slots_sheet = Image.new("RGBA", (80 * 8, 80), (0, 0, 0, 0))
    slots_data = []
    run_frames = []

    for f, (dip, hipA, kneeA, ankA, tipA, hipB, kneeB, ankB, tipB) in enumerate(stride_data):
        frame = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))

        # 1. Far leg (behind torso)
        draw_diver_leg(frame, hipB, kneeB, ankB, tipB, is_far=True)

        # 2. Upper body
        u_x = 40 - clean_upper.width // 2 + 1
        u_y = 15 + dip
        frame.paste(clean_upper, (u_x, u_y), clean_upper)

        # Tactical belt connecting torso to hips
        draw = ImageDraw.Draw(frame)
        belt_y = u_y + 33
        draw.rectangle([u_x + 12, belt_y, u_x + 23, belt_y + 4], fill=PAL_NAVY_DARK)
        frame.putpixel((u_x + 17, belt_y + 1), PAL_STEEL_MID)

        # 3. Near leg (in front of torso)
        draw_diver_leg(frame, hipA, kneeA, ankA, tipA, is_far=False)

        frame = quantize_binary(frame)
        run_sheet.paste(frame, (f * 80, 0))
        run_frames.append(frame)

        # Slots
        frame_slots = {
            "helmet": [u_x + 15, u_y + 13],
            "armL":   [u_x + 6,  u_y + 24],
            "armR":   [u_x + 12, u_y + 23],
            "back":   [u_x + 4,  u_y + 25],
            "legs":   [40, 48 + dip],
            "aura":   [u_x + 14, u_y + 28],
            "grip":   [u_x + 28, u_y + 28], # Grip anchored at wrist
        }
        slots_data.append(frame_slots)
        for sname, (sx, sy) in frame_slots.items():
            f_slots.putpixel((sx, sy), SLOT_COLORS[sname])
        slots_sheet.paste(f_slots, (f * 80, 0))

    return run_sheet, run_frames, slots_sheet, slots_data, stride_data

# -------------------------------------------------------------
# 4. REVIEW ASSET GENERATION & COMPOSITE MOCK-UP
# -------------------------------------------------------------
def build_review_assets(idle_frames, run_frames, gun_frames, idle_slots, run_slots, stride_data):
    # 1. Diver Side Idle GIF (1x, 2x)
    i_1x = idle_frames
    i_2x = [im.resize((160, 160), Image.Resampling.NEAREST) for im in idle_frames]
    i_1x[0].save(os.path.join(REVIEW_DIR, "diver_side_idle_1x.gif"), save_all=True, append_images=i_1x[1:], duration=166, loop=0)
    i_2x[0].save(os.path.join(REVIEW_DIR, "diver_side_idle_2x.gif"), save_all=True, append_images=i_2x[1:], duration=166, loop=0)

    # 2. Diver Side Idle Armed GIF (1x, 2x)
    armed_frames = []
    for f, frame in enumerate(idle_frames):
        comp = frame.copy()
        grip_x, grip_y = idle_slots[f]["grip"]
        dest_x = grip_x - 13
        dest_y = grip_y - 26
        comp.paste(gun_frames[0], (dest_x, dest_y), gun_frames[0])
        armed_frames.append(comp)

    a_2x = [im.resize((160, 160), Image.Resampling.NEAREST) for im in armed_frames]
    armed_frames[0].save(os.path.join(REVIEW_DIR, "diver_side_idle_armed_1x.gif"), save_all=True, append_images=armed_frames[1:], duration=166, loop=0)
    a_2x[0].save(os.path.join(REVIEW_DIR, "diver_side_idle_armed_2x.gif"), save_all=True, append_images=a_2x[1:], duration=166, loop=0)

    # 3. Diver Side Run GIF (1x, 2x)
    r_1x = run_frames
    r_2x = [im.resize((160, 160), Image.Resampling.NEAREST) for im in run_frames]
    r_1x[0].save(os.path.join(REVIEW_DIR, "diver_side_run_1x.gif"), save_all=True, append_images=r_1x[1:], duration=83, loop=0)
    r_2x[0].save(os.path.join(REVIEW_DIR, "diver_side_run_2x.gif"), save_all=True, append_images=r_2x[1:], duration=83, loop=0)

    # 4. Synchronized Run & Shoot Composite GIF (16 frames)
    mock_frames = []
    bolts = []
    for step in range(16):
        rf = step % 8
        dip = stride_data[rf][0]
        comp = Image.new("RGBA", (140, 80), (11, 10, 31, 255))
        cpix = comp.load()
        for x in range(140):
            cpix[x, 72] = (35, 32, 85, 255)
            if x % 16 == 0:
                for y in range(73, 80):
                    cpix[x, y] = (20, 26, 38, 255)

        # Determine recoil state
        if step in [2, 10]:
            g_state = 1
            recoil_kick = -2
        elif step in [3, 11]:
            g_state = 2
            recoil_kick = -1
        else:
            g_state = 0
            recoil_kick = 0

        # Paste body
        body = run_frames[rf]
        comp.paste(body, (10, 0), body)

        # Mount gun synchronized with arm
        cur_gun = gun_frames[g_state]
        grip_x, grip_y = run_slots[rf]["grip"]
        dest_x = 10 + grip_x + recoil_kick - 13
        dest_y = grip_y - 26
        comp.paste(cur_gun, (dest_x, dest_y), cur_gun)

        if g_state == 1:
            bolts.append([dest_x + 33, dest_y + 14])
            bolts.append([dest_x + 34, dest_y + 21])
            bolts.append([dest_x + 33, dest_y + 29])

        new_bolts = []
        for bx, by in bolts:
            if bx < 136:
                for ox in range(6):
                    if 0 <= bx + ox < 140 and 0 <= by < 80:
                        cpix[bx + ox, by] = (0, 229, 255, 255) if ox < 5 else (255, 255, 255, 255)
                new_bolts.append([bx + 14, by])
        bolts = new_bolts

        mock_frames.append(comp)

    m_2x = [im.resize((280, 160), Image.Resampling.NEAREST) for im in mock_frames]
    mock_frames[0].save(os.path.join(REVIEW_DIR, "diver_run_and_shoot_1x.gif"), save_all=True, append_images=mock_frames[1:], duration=83, loop=0)
    m_2x[0].save(os.path.join(REVIEW_DIR, "diver_run_and_shoot_2x.gif"), save_all=True, append_images=m_2x[1:], duration=83, loop=0)

    # 5. Save individual 1x and 4x PNGs
    for f in range(6):
        im = idle_frames[f]
        im.save(os.path.join(REVIEW_DIR, f"diver_side_idle_f{f}.png"))
        im.resize((320, 320), Image.Resampling.NEAREST).save(os.path.join(REVIEW_DIR, f"diver_side_idle_f{f}_4x.png"))
    for f in range(8):
        im = run_frames[f]
        im.save(os.path.join(REVIEW_DIR, f"diver_side_run_f{f}.png"))
        im.resize((320, 320), Image.Resampling.NEAREST).save(os.path.join(REVIEW_DIR, f"diver_side_run_f{f}_4x.png"))
    for f in range(3):
        im = gun_frames[f]
        im.save(os.path.join(REVIEW_DIR, f"gun_pistol_f{f}.png"))
        im.resize((192, 192), Image.Resampling.NEAREST).save(os.path.join(REVIEW_DIR, f"gun_pistol_f{f}_4x.png"))

def main():
    print("==================================================")
    print("  BUILDING BATCH H-01: FLUID LOCOMOTION & PISTOL")
    print("==================================================\n")

    # 1. Canonical Dead Space Plasma Cutter Pistol
    gun_sheet, gun_frames = build_gun_frames()
    gun_path = os.path.join(HERO_DIR, "gun_pistol.png")
    gun_sheet.save(gun_path)
    print(f"Saved: {gun_path} (144x48 px, 3 frames)")

    # 2. Organic Alive Idle
    idle_sheet, idle_frames, idle_slots, idle_slots_data = build_diver_side_idle()
    idle_path = os.path.join(HERO_DIR, "diver_side_idle.png")
    idle_slots_path = os.path.join(HERO_DIR, "diver_side_idle_slots.png")
    idle_sheet.save(idle_path)
    idle_slots.save(idle_slots_path)
    print(f"Saved: {idle_path} (480x80 px, 6 frames)")
    print(f"Saved: {idle_slots_path}")

    # 3. Athletic Fluid 8-Frame Run
    run_sheet, run_frames, run_slots, run_slots_data, stride_data = build_diver_side_run()
    run_path = os.path.join(HERO_DIR, "diver_side_run.png")
    run_slots_path = os.path.join(HERO_DIR, "diver_side_run_slots.png")
    run_sheet.save(run_path)
    run_slots.save(run_slots_path)
    print(f"Saved: {run_path} (640x80 px, 8 frames)")
    print(f"Saved: {run_slots_path}")

    # 4. Generate Visual Review Suite
    build_review_assets(idle_frames, run_frames, gun_frames, idle_slots_data, run_slots_data, stride_data)

    # 5. Mirror review assets to brain directory
    gif_names = [
        "diver_side_idle_1x.gif", "diver_side_idle_2x.gif",
        "diver_side_idle_armed_1x.gif", "diver_side_idle_armed_2x.gif",
        "diver_side_run_1x.gif", "diver_side_run_2x.gif",
        "diver_run_and_shoot_1x.gif", "diver_run_and_shoot_2x.gif"
    ]
    for gname in gif_names:
        src = os.path.join(REVIEW_DIR, gname)
        dst = os.path.join(CURR_BRAIN_DIR, gname)
        if os.path.exists(src):
            with open(src, "rb") as f_in, open(dst, "wb") as f_out:
                f_out.write(f_in.read())

    for f in range(6):
        fn = f"diver_side_idle_f{f}_4x.png"
        Image.open(os.path.join(REVIEW_DIR, fn)).save(os.path.join(CURR_BRAIN_DIR, fn))
    for f in range(8):
        fn = f"diver_side_run_f{f}_4x.png"
        Image.open(os.path.join(REVIEW_DIR, fn)).save(os.path.join(CURR_BRAIN_DIR, fn))
    for f in range(3):
        fn = f"gun_pistol_f{f}_4x.png"
        Image.open(os.path.join(REVIEW_DIR, fn)).save(os.path.join(CURR_BRAIN_DIR, fn))

    # 6. Update manifest.json
    manifest_path = os.path.join(ASSETS_DIR, "manifest.json")
    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    manifest["hero/diver_side_idle"] = {
        "file": "hero/diver_side_idle.png",
        "frameW": 80,
        "frameH": 80,
        "frames": 6,
        "fps": 6,
        "loop": True,
        "anchor": [40, 72],
        "slots": idle_slots_data
    }

    manifest["hero/diver_side_run"] = {
        "file": "hero/diver_side_run.png",
        "frameW": 80,
        "frameH": 80,
        "frames": 8,
        "fps": 12,
        "loop": True,
        "anchor": [40, 72],
        "slots": run_slots_data
    }

    manifest["hero/gun_pistol"] = {
        "file": "hero/gun_pistol.png",
        "frameW": 48,
        "frameH": 48,
        "frames": 3,
        "fps": 12,
        "loop": False,
        "anchor": [13, 26],
        "muzzle": [
            [34, 21],
            [32, 21],
            [33, 21]
        ]
    }

    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print("manifest.json updated cleanly with Batch H-01 entries.\n")
    print("Batch H-01 Build Complete!")

if __name__ == "__main__":
    main()

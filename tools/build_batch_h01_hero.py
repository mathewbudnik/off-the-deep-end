#!/usr/bin/env python3
"""
tools/build_batch_h01_hero.py

Builds Batch H-01 for the Spartan Diver:
1. hero/diver_side_idle.png  (6 frames @ 6 fps, 80x80 px, anchor [40, 72])
2. hero/diver_side_run.png   (8 frames @ 12 fps, 80x80 px, anchor [40, 72])
3. hero/diver_side_idle_slots.png & hero/diver_side_run_slots.png (Paper-doll + grip slot markers)
4. hero/gun_pistol.png       (3 frames [rest, fire1, fire2] @ 12 fps, 48x48 px, anchor [13, 26])
   Built directly from our canonical Dead Space Plasma Cutter: assets/hero/hero_weapon_plasma_pistol.png
5. Visual review suite in assets/hero_review/ and brain artifact directory:
   - 1x and 4x individual frames
   - 1x and 2x animated GIFs for idle, idle armed, run, and running & shooting composite.
"""

import os
import json
from PIL import Image

PROJECT_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ASSETS_DIR   = os.path.join(PROJECT_ROOT, "assets")
HERO_DIR     = os.path.join(ASSETS_DIR, "hero")
REVIEW_DIR   = os.path.join(ASSETS_DIR, "hero_review")
CURR_BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

os.makedirs(HERO_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)

# -------------------------------------------------------------
# PALETTE DEFINITIONS & QUANTIZATION (Snaps to Art Guardrails)
# -------------------------------------------------------------
PAL_OUTLINE     = (21, 19, 36)      # #151324 / ink
PAL_DARK_METAL  = (11, 10, 31)      # #0B0A1F
PAL_GUN_CHARCOAL= (35, 42, 53)      # #232A35
PAL_MINT_LIGHT  = (124, 245, 208)   # #7CF5D0
PAL_MINT_MID    = (63, 201, 164)    # #3FC9A4
PAL_MINT_GLINT  = (180, 255, 230)   # #B4FFE6
PAL_TEAL_DARK   = (27, 62, 69)      # #1B3E45
PAL_NAVY_DARK   = (42, 37, 62)      # #2A253E
PAL_STEEL_MID   = (100, 116, 139)   # #64748B
PAL_STEEL_LIGHT = (148, 163, 184)   # #94A3B8
PAL_STEEL_BRIGHT= (203, 213, 225)   # #CBD5E1
PAL_WHITE_GLINT = (255, 255, 255)   # #FFFFFF
PAL_LAV_LIGHT   = (139, 133, 184)   # #8B85B8
PAL_LAV_MID     = (139, 118, 217)   # #8B76D9
PAL_GOLD_VISOR  = (255, 209, 102)   # #FFD166
PAL_GOLD_SHADE  = (229, 160, 32)    # #E5A020
PAL_ORANGE_CORE = (234, 88, 12)     # #EA580C
PAL_AMBER_FIRE  = (251, 191, 36)    # #FBBF24
PAL_CYAN_PLASMA = (0, 229, 255)     # #00E5FF

PALETTE = [
    PAL_OUTLINE, PAL_MINT_LIGHT, PAL_MINT_MID, PAL_MINT_GLINT, PAL_TEAL_DARK,
    PAL_NAVY_DARK, PAL_STEEL_MID, PAL_STEEL_LIGHT, PAL_STEEL_BRIGHT, PAL_LAV_LIGHT, PAL_LAV_MID,
    PAL_GOLD_VISOR, PAL_GOLD_SHADE, PAL_WHITE_GLINT, PAL_CYAN_PLASMA,
    PAL_DARK_METAL, PAL_GUN_CHARCOAL, PAL_AMBER_FIRE, PAL_ORANGE_CORE
]

# Paper doll slot markers
SLOT_COLORS = {
    "helmet": (255, 0, 0, 255),    # Red
    "armL":   (0, 255, 0, 255),    # Green
    "armR":   (0, 0, 255, 255),    # Blue
    "back":   (255, 255, 0, 255),  # Yellow
    "legs":   (0, 255, 255, 255),  # Cyan
    "aura":   (255, 0, 255, 255),  # Magenta
    "grip":   (255, 128, 0, 255),  # Orange (gun handle attachment point)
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
    return best_c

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
# 2. CANONICAL PLASMA CUTTER PISTOL (hero/gun_pistol.png)
# -------------------------------------------------------------
def build_gun_frames():
    """
    Builds the 3-frame plasma cutter pistol sheet on 48x48 canvas:
    Built directly from canonical assets/hero/hero_weapon_plasma_pistol.png
    - Frame 0 (Rest): Level facing right with gloved mint hand on handle.
    - Frame 1 (Fire 1 / Recoil): Kicked back 2px, pitched up 12 deg with 3 plasma muzzle bursts.
    - Frame 2 (Fire 2 / Settle): Kicked back 1px, pitched up 5 deg with cooling sparks.
    Anchor is at grip [13, 26].
    """
    p_canonical = os.path.join(HERO_DIR, "hero_weapon_plasma_pistol.png")
    if not os.path.exists(p_canonical):
        p_canonical = os.path.join(CURR_BRAIN_DIR, "hero_weapon_plasma_pistol.png")
    
    raw_gun = Image.open(p_canonical).convert("RGBA")
    crop_gun = raw_gun.crop((8, 3, 34, 21)) # 26x18 px, anchor at grip [4, 13]

    def make_f0():
        f0 = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        # Place grip at [13, 26]: paste at (13 - 4, 26 - 13) = (9, 13)
        f0.paste(crop_gun, (9, 13), crop_gun)
        fpix = f0.load()
        # Gloved hand wrapped around grip in suit mint
        fpix[13, 24] = PAL_MINT_MID
        fpix[14, 24] = PAL_MINT_LIGHT
        fpix[15, 24] = PAL_TEAL_DARK
        fpix[13, 25] = PAL_MINT_MID
        fpix[14, 25] = PAL_MINT_LIGHT
        fpix[15, 25] = PAL_TEAL_DARK
        fpix[13, 26] = PAL_MINT_MID   # Anchor grip point
        fpix[14, 26] = PAL_MINT_LIGHT
        fpix[15, 26] = PAL_TEAL_DARK
        fpix[12, 27] = PAL_TEAL_DARK
        fpix[13, 27] = PAL_MINT_MID
        fpix[14, 27] = PAL_TEAL_DARK
        return quantize_binary(f0)

    def make_f1(f0):
        # Recoil: kick back 2px (left), pitch up 12 deg around grip [13, 26]
        rot = f0.rotate(12, resample=Image.Resampling.NEAREST, center=(13, 26), translate=(-2, -1))
        rpix = rot.load()
        # Triple emitter muzzle discharge
        for tx, ty in [(31, 10), (32, 17), (33, 25)]:
            if 0 <= tx+1 < 48 and 0 <= ty < 48:
                rpix[tx+1, ty] = PAL_CYAN_PLASMA
                rpix[tx+2, ty] = PAL_WHITE_GLINT
                rpix[tx+3, ty] = PAL_CYAN_PLASMA
                rpix[tx+2, ty-1] = PAL_CYAN_PLASMA
                rpix[tx+2, ty+1] = PAL_CYAN_PLASMA
        return quantize_binary(rot)

    def make_f2(f0):
        # Settle: kick back 1px, pitch up 5 deg around grip [13, 26]
        rot = f0.rotate(5, resample=Image.Resampling.NEAREST, center=(13, 26), translate=(-1, 0))
        rpix = rot.load()
        # Residual cooling heat sparks
        for tx, ty in [(33, 13), (33, 20), (33, 28)]:
            if 0 <= tx+1 < 48 and 0 <= ty < 48:
                rpix[tx+1, ty] = PAL_CYAN_PLASMA
                rpix[tx+2, ty] = PAL_AMBER_FIRE
        return quantize_binary(rot)

    g0 = make_f0()
    g1 = make_f1(g0)
    g2 = make_f2(g0)

    gun_sheet = Image.new("RGBA", (48 * 3, 48), (0, 0, 0, 0))
    gun_sheet.paste(g0, (0, 0))
    gun_sheet.paste(g1, (48, 0))
    gun_sheet.paste(g2, (96, 0))

    return gun_sheet, [g0, g1, g2]

# -------------------------------------------------------------
# 3. BUILD DIVER SIDE IDLE (hero/diver_side_idle.png)
# -------------------------------------------------------------
def build_diver_side_idle():
    """
    6 frames @ 6 fps, 80x80 px canvas, anchor [40, 72].
    Breathing: chest and tank rise 1 px, 1 tank valve bubble forms, floats and pops.
    Empty hand ready pose: right arm extends forward with wrist cuff ready for weapon.
    """
    im_body = Image.open(os.path.join(CURR_BRAIN_DIR, "test_cleaned_idle_body.png")).convert("RGBA")
    bw, bh = im_body.size

    upper = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    legs  = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    for y in range(bh):
        for x in range(bw):
            p = im_body.getpixel((x, y))
            if y < 35:
                upper.putpixel((x, y), p)
            else:
                legs.putpixel((x, y), p)

    bobs = [0, -1, -1, -1, 0, 0]
    x_off = 23
    y_off = 17

    idle_sheet = Image.new("RGBA", (80 * 6, 80), (0, 0, 0, 0))
    slots_sheet = Image.new("RGBA", (80 * 6, 80), (0, 0, 0, 0))
    slots_data = []

    bubbles = [
        None,
        None,
        (x_off + 2, y_off + 9),   # f2: forming
        (x_off + 0, y_off + 5),   # f3: rising
        (x_off - 2, y_off + 1),   # f4: popping
        None
    ]

    for f in range(6):
        bob = bobs[f]
        f_im = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))

        # 1. Grounded legs (planted, zero bob)
        f_im.paste(legs, (x_off, y_off), legs)

        # 2. Upper body with breathing bob
        f_im.paste(upper, (x_off, y_off + bob), upper)

        # 3. Tank bubble
        b = bubbles[f]
        if b:
            bx, by = b
            if f == 2:
                f_im.putpixel((bx, by), PAL_CYAN_PLASMA)
                f_im.putpixel((bx+1, by), PAL_WHITE_GLINT)
                f_im.putpixel((bx, by+1), PAL_TEAL_DARK)
                f_im.putpixel((bx+1, by+1), PAL_CYAN_PLASMA)
            elif f == 3:
                f_im.putpixel((bx, by), PAL_WHITE_GLINT)
                f_im.putpixel((bx+1, by), PAL_CYAN_PLASMA)
                f_im.putpixel((bx, by+1), PAL_CYAN_PLASMA)
                f_im.putpixel((bx+1, by+1), PAL_MINT_GLINT)
            elif f == 4:
                f_im.putpixel((bx-1, by), PAL_WHITE_GLINT)
                f_im.putpixel((bx+1, by-1), PAL_CYAN_PLASMA)

        f_im = quantize_binary(f_im)
        idle_sheet.paste(f_im, (f * 80, 0))

        frame_slots = {
            "helmet": [x_off + 15, y_off + bob + 13],
            "armL":   [x_off + 6,  y_off + bob + 24],
            "armR":   [x_off + 12, y_off + bob + 23],
            "back":   [x_off + 4,  y_off + bob + 25],
            "legs":   [x_off + 12, y_off + 37],
            "aura":   [x_off + 14, y_off + bob + 28],
            "grip":   [x_off + 18, y_off + bob + 29],
        }
        slots_data.append(frame_slots)

        for sname, (sx, sy) in frame_slots.items():
            scol = SLOT_COLORS[sname]
            f_slots.putpixel((sx, sy), scol)

        slots_sheet.paste(f_slots, (f * 80, 0))

    return idle_sheet, slots_sheet, slots_data

# -------------------------------------------------------------
# 4. BUILD DIVER SIDE RUN (hero/diver_side_run.png)
# -------------------------------------------------------------
def build_diver_side_run():
    """
    8 frames @ 12 fps, 80x80 px canvas, anchor [40, 72].
    Kinematic stride: contact, down/squash, pass, up/apex.
    Uses WHOLE, UNBROKEN body poses to guarantee the torso and pelvis
    never split apart. Natural athletic forward lean with gun arm held
    at ready wrist socket.
    """
    # Load whole runner poses (from spartan_runner_sprite_showcase)
    r0 = Image.open(os.path.join(CURR_BRAIN_DIR, "test_whole_runner_0.png")).convert("RGBA")
    r1 = Image.open(os.path.join(CURR_BRAIN_DIR, "test_whole_runner_1.png")).convert("RGBA")
    r2 = Image.open(os.path.join(CURR_BRAIN_DIR, "test_whole_runner_2.png")).convert("RGBA")

    def clean_gun_only(im):
        out = im.copy()
        pix = out.load()
        w, h = out.size
        for y in range(h):
            for x in range(w):
                # Gun zone is ONLY y in 25..38, and x >= 23
                if 25 <= y <= 38 and x >= 23:
                    if x == 23 and y in [28, 29]:
                        pix[x, y] = PAL_MINT_MID # Mint wrist cuff
                    else:
                        pix[x, y] = (0, 0, 0, 0)
        return quantize_binary(out)

    c0 = clean_gun_only(r0)
    c1 = clean_gun_only(r1)
    c2 = clean_gun_only(r2)

    # 8-frame stride plan: (pose_img, dip_px, fwd_px, [grip_x, grip_y])
    stride_steps = [
        (c0,  0, 0, [44, 46]),  # f0: Contact A
        (c0,  1, 0, [44, 47]),  # f1: Down / Squash A (+1px footfall dip)
        (c1,  0, 0, [44, 46]),  # f2: Pass A
        (c1, -1, 0, [44, 45]),  # f3: Apex A (-1px lift)
        (c2,  0, 0, [44, 46]),  # f4: Contact B
        (c2,  1, 0, [44, 47]),  # f5: Down / Squash B (+1px footfall dip)
        (c1,  0, 0, [44, 46]),  # f6: Pass B
        (c2, -1, 0, [44, 45]),  # f7: Apex B (-1px lift)
    ]

    run_sheet = Image.new("RGBA", (80 * 8, 80), (0, 0, 0, 0))
    slots_sheet = Image.new("RGBA", (80 * 8, 80), (0, 0, 0, 0))
    slots_data = []

    for f, (pose, dip, fwd, grip) in enumerate(stride_steps):
        frame = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))

        x_off = 40 - pose.width // 2 + fwd
        y_off = 17 + dip
        frame.paste(pose, (x_off, y_off), pose)

        frame = quantize_binary(frame)
        run_sheet.paste(frame, (f * 80, 0))

        frame_slots = {
            "helmet": [x_off + 21, y_off + 15],
            "armL":   [x_off + 11, y_off + 26],
            "armR":   [x_off + 16, y_off + 25],
            "back":   [x_off + 8,  y_off + 27],
            "legs":   [x_off + 16, y_off + 37],
            "aura":   [x_off + 18, y_off + 28],
            "grip":   grip,
        }
        slots_data.append(frame_slots)

        for sname, (sx, sy) in frame_slots.items():
            scol = SLOT_COLORS[sname]
            f_slots.putpixel((sx, sy), scol)

        slots_sheet.paste(f_slots, (f * 80, 0))

    return run_sheet, slots_sheet, slots_data

# -------------------------------------------------------------
# 5. GENERATE REVIEW ARTIFACTS & GIFS
# -------------------------------------------------------------
def build_review_assets(idle_sheet, run_sheet, gun_sheet, gun_frames, idle_slots, run_slots):
    print("Building visual review suite in assets/hero_review/...")
    
    # 1. Idle Frames (1x and 4x)
    idle_frames_1x = []
    idle_frames_2x = []
    for f in range(6):
        crop = idle_sheet.crop((f * 80, 0, (f + 1) * 80, 80))
        crop.save(os.path.join(REVIEW_DIR, f"diver_side_idle_f{f}.png"))
        crop.resize((320, 320), Image.Resampling.NEAREST).save(os.path.join(REVIEW_DIR, f"diver_side_idle_f{f}_4x.png"))
        idle_frames_1x.append(crop)
        idle_frames_2x.append(crop.resize((160, 160), Image.Resampling.NEAREST))

    idle_frames_1x[0].save(
        os.path.join(REVIEW_DIR, "diver_side_idle_1x.gif"),
        save_all=True, append_images=idle_frames_1x[1:], duration=166, loop=0, disposal=2
    )
    idle_frames_2x[0].save(
        os.path.join(REVIEW_DIR, "diver_side_idle_2x.gif"),
        save_all=True, append_images=idle_frames_2x[1:], duration=166, loop=0, disposal=2
    )

    # 2. Idle with Canonical Plasma Cutter Equipped (1x and 2x)
    idle_armed_1x = []
    idle_armed_2x = []
    gun_anchor = (13, 26)
    for f in range(6):
        base_body = idle_sheet.crop((f * 80, 0, (f + 1) * 80, 80))
        comp = Image.new("RGBA", (110, 80), (14, 18, 27, 255))
        cpix = comp.load()
        for x in range(110):
            cpix[x, 73] = (30, 40, 55, 255)
            if x % 16 == 0:
                for y in range(73, 80):
                    cpix[x, y] = (20, 26, 38, 255)
        comp.paste(base_body, (10, 0), base_body)
        grip_x, grip_y = idle_slots[f]["grip"]
        dest_x = 10 + grip_x - gun_anchor[0]
        dest_y = grip_y - gun_anchor[1]
        comp.paste(gun_frames[0], (dest_x, dest_y), gun_frames[0])
        idle_armed_1x.append(comp)
        idle_armed_2x.append(comp.resize((220, 160), Image.Resampling.NEAREST))

    idle_armed_1x[0].save(
        os.path.join(REVIEW_DIR, "diver_side_idle_armed_1x.gif"),
        save_all=True, append_images=idle_armed_1x[1:], duration=166, loop=0, disposal=2
    )
    idle_armed_2x[0].save(
        os.path.join(REVIEW_DIR, "diver_side_idle_armed_2x.gif"),
        save_all=True, append_images=idle_armed_2x[1:], duration=166, loop=0, disposal=2
    )

    # 3. Run Frames (1x and 4x)
    run_frames_1x = []
    run_frames_2x = []
    for f in range(8):
        crop = run_sheet.crop((f * 80, 0, (f + 1) * 80, 80))
        crop.save(os.path.join(REVIEW_DIR, f"diver_side_run_f{f}.png"))
        crop.resize((320, 320), Image.Resampling.NEAREST).save(os.path.join(REVIEW_DIR, f"diver_side_run_f{f}_4x.png"))
        run_frames_1x.append(crop)
        run_frames_2x.append(crop.resize((160, 160), Image.Resampling.NEAREST))

    run_frames_1x[0].save(
        os.path.join(REVIEW_DIR, "diver_side_run_1x.gif"),
        save_all=True, append_images=run_frames_1x[1:], duration=83, loop=0, disposal=2
    )
    run_frames_2x[0].save(
        os.path.join(REVIEW_DIR, "diver_side_run_2x.gif"),
        save_all=True, append_images=run_frames_2x[1:], duration=83, loop=0, disposal=2
    )

    # 4. Canonical Gun Pistol Frames (1x and 4x)
    for f in range(3):
        gcrop = gun_sheet.crop((f * 48, 0, (f + 1) * 48, 48))
        gcrop.save(os.path.join(REVIEW_DIR, f"gun_pistol_f{f}.png"))
        gcrop.resize((192, 192), Image.Resampling.NEAREST).save(os.path.join(REVIEW_DIR, f"gun_pistol_f{f}_4x.png"))

    # 5. Composite Mock-up: Diver Running & Shooting (1x and 2x)
    mockup_frames_1x = []
    mockup_frames_2x = []
    gun_schedule = [0, 0, 1, 2, 0, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0]
    darts = []

    for step in range(16):
        rf = step % 8
        base_body = run_sheet.crop((rf * 80, 0, (rf + 1) * 80, 80))
        comp = Image.new("RGBA", (130, 80), (14, 18, 27, 255))
        cpix = comp.load()
        for x in range(130):
            cpix[x, 73] = (30, 40, 55, 255)
            if x % 16 == 0:
                for y in range(73, 80):
                    cpix[x, y] = (20, 26, 38, 255)

        comp.paste(base_body, (10, 0), base_body)
        grip_x, grip_y = run_slots[rf]["grip"]
        dest_x = 10 + grip_x - gun_anchor[0]
        dest_y = grip_y - gun_anchor[1]

        g_state = gun_schedule[step]
        cur_gun = gun_frames[g_state]
        comp.paste(cur_gun, (dest_x, dest_y), cur_gun)

        if g_state == 1:
            darts.append([dest_x + 36, dest_y + 11])
            darts.append([dest_x + 37, dest_y + 18])
            darts.append([dest_x + 38, dest_y + 26])

        new_darts = []
        for dart in darts:
            dx, dy = dart
            if dx < 126:
                for ox in range(6):
                    if 0 <= dx + ox < 130 and 0 <= dy < 80:
                        cpix[dx + ox, dy] = (0, 229, 255, 255) if ox < 5 else (255, 255, 255, 255)
                new_darts.append([dx + 14, dy])
        darts = new_darts

        mockup_frames_1x.append(comp)
        mockup_frames_2x.append(comp.resize((260, 160), Image.Resampling.NEAREST))

    mockup_frames_1x[0].save(
        os.path.join(REVIEW_DIR, "diver_run_and_shoot_1x.gif"),
        save_all=True, append_images=mockup_frames_1x[1:], duration=83, loop=0, disposal=2
    )
    mockup_frames_2x[0].save(
        os.path.join(REVIEW_DIR, "diver_run_and_shoot_2x.gif"),
        save_all=True, append_images=mockup_frames_2x[1:], duration=83, loop=0, disposal=2
    )

    print("All review GIFs and frames generated successfully.")

# -------------------------------------------------------------
# 6. MAIN EXECUTION & MANIFEST UPDATE
# -------------------------------------------------------------
def main():
    print("==================================================")
    print("  BUILDING BATCH H-01: DIVER SIDE LOCOMOTION & PISTOL")
    print("==================================================\n")

    # 1. Gun Pistol (3 frames, 48x48) - Canonical Dead Space Plasma Cutter
    gun_sheet, gun_frames = build_gun_frames()
    gun_path = os.path.join(HERO_DIR, "gun_pistol.png")
    gun_sheet.save(gun_path)
    print(f"Saved: {gun_path} (144x48 px, 3 frames)")

    # 2. Diver Side Idle (6 frames @ 6 fps, 80x80)
    idle_sheet, idle_slots, idle_slots_data = build_diver_side_idle()
    idle_path = os.path.join(HERO_DIR, "diver_side_idle.png")
    idle_slots_path = os.path.join(HERO_DIR, "diver_side_idle_slots.png")
    idle_sheet.save(idle_path)
    idle_slots.save(idle_slots_path)
    print(f"Saved: {idle_path} (480x80 px, 6 frames)")
    print(f"Saved: {idle_slots_path}")

    # 3. Diver Side Run (8 frames @ 12 fps, 80x80) - Whole Unbroken Body
    run_sheet, run_slots, run_slots_data = build_diver_side_run()
    run_path = os.path.join(HERO_DIR, "diver_side_run.png")
    run_slots_path = os.path.join(HERO_DIR, "diver_side_run_slots.png")
    run_sheet.save(run_path)
    run_slots.save(run_slots_path)
    print(f"Saved: {run_path} (640x80 px, 8 frames)")
    print(f"Saved: {run_slots_path}")

    # 4. Copy to current brain dir for review artifacts
    for fn in ["diver_side_idle.png", "diver_side_idle_slots.png", "diver_side_run.png", "diver_side_run_slots.png", "gun_pistol.png"]:
        src = os.path.join(HERO_DIR, fn)
        dst = os.path.join(CURR_BRAIN_DIR, fn)
        Image.open(src).save(dst)

    # 5. Generate Visual Review GIFs and 4x Frames
    build_review_assets(idle_sheet, run_sheet, gun_sheet, gun_frames, idle_slots_data, run_slots_data)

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

    # Copy 4x frames to brain dir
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

    manifest["sprites"]["hero/diver_side_idle.png"] = {
        "file": "hero/diver_side_idle.png",
        "name": "Hero Diver Side Idle (Breathing, 80x80)",
        "frameW": 80,
        "frameH": 80,
        "frames": 6,
        "fps": 6,
        "loop": True,
        "anchor": [40, 72],
        "slots": idle_slots_data
    }

    manifest["sprites"]["hero/diver_side_run.png"] = {
        "file": "hero/diver_side_run.png",
        "name": "Hero Diver Side Run (8-Frame True Stride, 80x80)",
        "frameW": 80,
        "frameH": 80,
        "frames": 8,
        "fps": 12,
        "loop": True,
        "anchor": [40, 72],
        "slots": run_slots_data
    }

    manifest["sprites"]["hero/gun_pistol.png"] = {
        "file": "hero/gun_pistol.png",
        "name": "Weapon: Plasma Cutter Pistol (In-Hand Right Angle)",
        "frameW": 48,
        "frameH": 48,
        "frames": 3,
        "fps": 12,
        "loop": False,
        "anchor": [13, 26],
        "muzzle": [
            [34, 22],
            [32, 17],
            [33, 20]
        ]
    }

    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print("manifest.json updated cleanly with Batch H-01 entries.\n")
    print("Batch H-01 Build Complete!")

if __name__ == "__main__":
    main()

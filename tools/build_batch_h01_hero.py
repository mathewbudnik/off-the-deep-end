#!/usr/bin/env python3
"""
tools/build_batch_h01_hero.py - Master Production Pipeline for Batch H-01
Implements:
1. hero/diver_side_idle.png (6 frames @ 6 fps, 80x80 px, anchor [40, 72])
2. hero/diver_side_run.png  (8 frames @ 12 fps, 80x80 px, anchor [40, 72])
3. hero/diver_side_idle_slots.png & hero/diver_side_run_slots.png (Paper-doll + grip slot markers)
4. hero/gun_pistol.png      (3 frames [rest, fire1, fire2] @ 12 fps, 48x48 px, anchor [13, 26])
5. Comprehensive visual review suite in assets/hero_review/:
   - Individual 1x and 4x frame PNGs
   - Animated GIFs for idle (1x, 2x), run (1x, 2x), and run-and-shoot mock-up (1x, 2x)
   - Synchronized manifest.json entries
"""

import os
import sys
import json
import math
from PIL import Image

REPO_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(REPO_DIR, "assets")
HERO_DIR = os.path.join(ASSETS_DIR, "hero")
REVIEW_DIR = os.path.join(ASSETS_DIR, "hero_review")
CURR_BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

os.makedirs(HERO_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)

# -------------------------------------------------------------
# 1. RETRO PALETTE & COLOR DEFINITIONS
# -------------------------------------------------------------
PAL_OUTLINE     = (11, 10, 31, 255)    # #0B0A1F unbroken comic ink outline
PAL_MINT_LIGHT  = (124, 245, 208, 255) # #7CF5D0 mint highlight & light armor
PAL_MINT_MID    = (63, 201, 164, 255)  # #3FC9A4 mint main armor
PAL_MINT_GLINT  = (217, 255, 243, 255) # #D9FFF3 mint specular highlight
PAL_TEAL_DARK   = (27, 62, 69, 255)    # #1B3E45 undersuit joints & shadows
PAL_NAVY_DARK   = (21, 19, 36, 255)    # #151324 boot soles, dark visor, belt
PAL_STEEL_MID   = (139, 133, 184, 255) # #8B85B8 buckle, steel mid, gunmetal
PAL_STEEL_LIGHT = (148, 163, 184, 255) # #94A3B8 steel highlight
PAL_LAV_LIGHT   = (185, 164, 255, 255) # #B9A4FF lavender tank highlight & hose
PAL_LAV_MID     = (139, 118, 217, 255) # #8B76D9 lavender tank body
PAL_GOLD_VISOR  = (255, 209, 102, 255) # #FFD166 visor amber/gold
PAL_GOLD_SHADE  = (229, 160, 32, 255)  # #E5A020 visor shade
PAL_WHITE_GLINT = (255, 255, 255, 255) # #FFFFFF star glint
PAL_CYAN_PLASMA = (0, 229, 255, 255)   # #00E5FF cyan plasma emitter / dart
PAL_DARK_METAL  = (42, 37, 62, 255)    # #2A253E gun chassis
PAL_GUN_CHARCOAL= (35, 42, 53, 255)    # #232A35 gun frame
PAL_AMBER_FIRE  = (251, 191, 36, 255)  # #FBBF24 plasma emitter glow
PAL_ORANGE_CORE = (234, 88, 12, 255)   # #EA580C emitter core / spark

PALETTE = [
    PAL_OUTLINE, PAL_MINT_LIGHT, PAL_MINT_MID, PAL_MINT_GLINT, PAL_TEAL_DARK,
    PAL_NAVY_DARK, PAL_STEEL_MID, PAL_STEEL_LIGHT, PAL_LAV_LIGHT, PAL_LAV_MID,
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
# 2. GUN SPRITE EXTRACTION & FIRING FRAMES
# -------------------------------------------------------------
def build_gun_frames():
    """
    Builds the 3-frame plasma cutter pistol sheet on 48x48 canvas:
    - Frame 0 (Rest): Gun level facing right with gloved mint hand on handle.
    - Frame 1 (Fire 1 / Recoil): Gun kicked back 2px, pitched up 15 deg with muzzle flash.
    - Frame 2 (Fire 2 / Settle): Gun pitched up 6 deg, 1px recoil, cooling sparks.
    Anchor is at grip [13, 26].
    """
    g0 = Image.open(os.path.join(CURR_BRAIN_DIR, "perfect_gun_f0.png")).convert("RGBA")
    g1 = Image.open(os.path.join(CURR_BRAIN_DIR, "perfect_gun_f1.png")).convert("RGBA")
    g2 = Image.open(os.path.join(CURR_BRAIN_DIR, "perfect_gun_f2.png")).convert("RGBA")

    g0 = quantize_binary(g0)
    g1 = quantize_binary(g1)
    g2 = quantize_binary(g2)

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
    
    # 80x80 canvas, anchor at [40, 72]
    # feet at y=72: y_off = 72 - (bh - 1) = 17
    # center x: x_off = 40 - bw // 2 = 23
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

        # 1. Grounded legs (planted, zero bob, weight distributed)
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

        # Paper doll slots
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
    Kinematic stride: contact, down/squash, pass, up/apex for each leg.
    Torso leans forward 6 degrees. Gun arm remains rock-steady at empty-hand ready.
    """
    im_body = Image.open(os.path.join(CURR_BRAIN_DIR, "test_cleaned_idle_body.png")).convert("RGBA")
    bw, bh = im_body.size

    upper = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    for y in range(36):
        for x in range(bw):
            upper.putpixel((x, y), im_body.getpixel((x, y)))

    sp0 = Image.open(os.path.join(CURR_BRAIN_DIR, "clean_spartan_0_56.png")).convert("RGBA")
    ch1 = Image.open(os.path.join(CURR_BRAIN_DIR, "clean_chibi_1_56.png")).convert("RGBA")
    ch3 = Image.open(os.path.join(CURR_BRAIN_DIR, "clean_chibi_3_56.png")).convert("RGBA")

    def get_legs(im):
        legs = Image.new("RGBA", im.size, (0, 0, 0, 0))
        for y in range(35, im.height):
            for x in range(min(im.width, 33)):
                # Mask out baked-in gun / arm / muzzle remnants
                if y < 43 and x >= 22:
                    continue
                p = im.getpixel((x, y))
                if p[3] >= 128:
                    legs.putpixel((x, y), p)
        return legs

    legs_sp0 = get_legs(sp0)
    legs_ch1 = get_legs(ch1)
    legs_ch3 = get_legs(ch3)

    stride_plan = [
        (legs_sp0,  0, 0),  # f0: Contact A
        (legs_sp0,  1, 1),  # f1: Down / Squash A
        (legs_ch1,  0, 1),  # f2: Pass A
        (legs_ch1, -1, 0),  # f3: Apex A
        (legs_ch3,  0, 0),  # f4: Contact B
        (legs_ch3,  1, 1),  # f5: Down / Squash B
        (legs_ch1,  0, 0),  # f6: Pass B
        (legs_sp0, -1, 0),  # f7: Apex B
    ]

    run_sheet = Image.new("RGBA", (80 * 8, 80), (0, 0, 0, 0))
    slots_sheet = Image.new("RGBA", (80 * 8, 80), (0, 0, 0, 0))
    slots_data = []

    for f, (l_img, dip, fwd) in enumerate(stride_plan):
        frame = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))

        lx_off = 40 - l_img.width // 2 + fwd
        ly_off = 72 - (l_img.height - 1)
        frame.paste(l_img, (lx_off, ly_off), l_img)

        ux_off = 40 - upper.width // 2 + fwd + 1
        uy_off = 72 - (upper.height - 1) + dip
        frame.paste(upper, (ux_off, uy_off), upper)

        frame = quantize_binary(frame)
        run_sheet.paste(frame, (f * 80, 0))

        frame_slots = {
            "helmet": [ux_off + 15, uy_off + 13],
            "armL":   [ux_off + 6,  uy_off + 24],
            "armR":   [ux_off + 12, uy_off + 23],
            "back":   [ux_off + 4,  uy_off + 25],
            "legs":   [ux_off + 12, uy_off + 37],
            "aura":   [ux_off + 14, uy_off + 28],
            "grip":   [ux_off + 18, uy_off + 29],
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
        save_all=True, append_images=idle_frames_1x[1:], duration=167, loop=0, disposal=2
    )
    idle_frames_2x[0].save(
        os.path.join(REVIEW_DIR, "diver_side_idle_2x.gif"),
        save_all=True, append_images=idle_frames_2x[1:], duration=167, loop=0, disposal=2
    )

    # 2. Run Frames (1x and 4x)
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

    # 2. Idle with Pistol Equipped (1x and 2x)
    idle_armed_1x = []
    idle_armed_2x = []
    for f in range(6):
        base_body = idle_sheet.crop((f * 80, 0, (f + 1) * 80, 80))
        comp = Image.new("RGBA", (100, 80), (14, 18, 27, 255))
        cpix = comp.load()
        for x in range(100):
            cpix[x, 73] = (30, 40, 55, 255)
            if x % 16 == 0:
                for y in range(73, 80):
                    cpix[x, y] = (20, 26, 38, 255)
        comp.paste(base_body, (5, 0), base_body)
        grip_x, grip_y = idle_slots[f]["grip"]
        dest_x = 5 + grip_x - (13, 26)[0]
        dest_y = grip_y - (13, 26)[1]
        comp.paste(gun_frames[0], (dest_x, dest_y), gun_frames[0])
        idle_armed_1x.append(comp)
        idle_armed_2x.append(comp.resize((200, 160), Image.Resampling.NEAREST))

    idle_armed_1x[0].save(
        os.path.join(REVIEW_DIR, "diver_side_idle_armed_1x.gif"),
        save_all=True, append_images=idle_armed_1x[1:], duration=166, loop=0, disposal=2
    )
    idle_armed_2x[0].save(
        os.path.join(REVIEW_DIR, "diver_side_idle_armed_2x.gif"),
        save_all=True, append_images=idle_armed_2x[1:], duration=166, loop=0, disposal=2
    )

    # 3. Gun Pistol Frames (1x and 4x)
    for f in range(3):
        gcrop = gun_sheet.crop((f * 48, 0, (f + 1) * 48, 48))
        gcrop.save(os.path.join(REVIEW_DIR, f"gun_pistol_f{f}.png"))
        gcrop.resize((192, 192), Image.Resampling.NEAREST).save(os.path.join(REVIEW_DIR, f"gun_pistol_f{f}_4x.png"))

    # 4. Mock-up: Diver Running & Shooting (1x and 2x)
    mockup_frames_1x = []
    mockup_frames_2x = []
    gun_anchor = (13, 26)

    gun_schedule = [0, 0, 1, 2, 0, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0]
    darts = []

    for step in range(16):
        rf = step % 8
        base_body = run_sheet.crop((rf * 80, 0, (rf + 1) * 80, 80))
        comp = Image.new("RGBA", (120, 80), (14, 18, 27, 255))
        
        cpix = comp.load()
        for x in range(120):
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
            darts.append([dest_x + 36, dest_y + 19])

        new_darts = []
        for dart in darts:
            dx, dy = dart
            if dx < 118:
                for ox in range(5):
                    if 0 <= dx + ox < 120 and 0 <= dy < 80:
                        cpix[dx + ox, dy] = (0, 229, 255, 255) if ox < 4 else (255, 255, 255, 255)
                new_darts.append([dx + 12, dy])
        darts = new_darts

        mockup_frames_1x.append(comp)
        mockup_frames_2x.append(comp.resize((240, 160), Image.Resampling.NEAREST))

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

    # 1. Gun Pistol (3 frames, 48x48)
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

    # 3. Diver Side Run (8 frames @ 12 fps, 80x80)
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

    for gname in ["diver_side_idle_1x.gif", "diver_side_idle_2x.gif", "diver_side_idle_armed_1x.gif", "diver_side_idle_armed_2x.gif", "diver_side_run_1x.gif", "diver_side_run_2x.gif", "diver_run_and_shoot_1x.gif", "diver_run_and_shoot_2x.gif"]:
        src = os.path.join(REVIEW_DIR, gname)
        dst = os.path.join(CURR_BRAIN_DIR, gname)
        if os.path.exists(src):
            with open(src, "rb") as f_in, open(dst, "wb") as f_out:
                f_out.write(f_in.read())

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
        "muzzle": [[36, 23], [34, 19], [35, 20]]
    }

    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print("manifest.json updated cleanly with Batch H-01 entries.")

    print("\nBatch H-01 Build Complete!")

if __name__ == "__main__":
    main()

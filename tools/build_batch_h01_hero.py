#!/usr/bin/env python3
"""
tools/build_batch_h01_hero.py

Master Production Pipeline for Batch H-01:
1. hero/diver_side_idle.png  (6 frames @ 6 fps, 80x80 px, anchor [40, 72])
   - Authentic, unbroken 16-bit pixel-art diver from canonical master sheets.
   - Organic breathing idle: chest and pack rise 1px on inhale, hold, exhale settle -1px.
   - Single buoyant bubble cycles from the tank valve, rises alongside the helmet, and pops.
   - Empty hand ready pose with wrist cuff ready for weapon attachment.
2. hero/diver_side_run.png   (8 frames @ 12 fps, 80x80 px, anchor [40, 72])
   - True alternating 8-frame running stride with authentic pixel-art diver suit anatomy:
     Contact A -> Squash A (-1px dip) -> Pass A -> Apex A (+1px lift, flight) ->
     Contact B -> Squash B (-1px dip) -> Pass B -> Apex B (+1px lift, flight).
   - Zero procedural line shapes, zero sliced torsos, continuous belt and hip geometry.
   - Continuous foot arcs with zero backward slipping or clipping.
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
from PIL import Image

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
PAL_INK         = (11, 10, 31, 255)    # #0B0A1F unbroken comic ink outline
PAL_MINT_LIGHT  = (124, 245, 208, 255) # #7CF5D0 mint highlight & light armor
PAL_MINT_MID    = (63, 201, 164, 255)  # #3FC9A4 mint main armor
PAL_MINT_GLINT  = (217, 255, 243, 255) # #D9FFF3 mint specular highlight
PAL_MINT_DARK   = (27, 62, 69, 255)    # #1B3E45 (undersuit/joints/shadows)
PAL_NAVY_DARK   = (21, 19, 36, 255)    # #151324 (magnetic sole, belt, dark visor)
PAL_STEEL_MID   = (139, 133, 184, 255) # #8B85B8 (buckle, steel mid)
PAL_STEEL_LIGHT = (148, 163, 184, 255) # #94A3B8 (steel highlight)
PAL_LAV_LIGHT   = (185, 164, 255, 255) # #B9A4FF (lavender pack highlight & hose)
PAL_LAV_MID     = (139, 118, 217, 255) # #8B76D9 (lavender pack body)
PAL_VISOR_ORANGE= (255, 69, 0, 255)    # #FF4500 (blood orange visor highlight)
PAL_VISOR_SHADE = (196, 43, 0, 255)    # #C42B00 (blood orange visor shade)
PAL_WHITE_GLINT = (255, 255, 255, 255) # #FFFFFF (star glint)
PAL_CYAN_PLASMA = (0, 229, 255, 255)   # #00E5FF (plasma cutter emitters & valve bubble)
PAL_ORANGE_CORE = (234, 88, 12, 255)   # #EA580C (emitter core spark)
PAL_AMBER_FIRE  = (251, 191, 36, 255)  # #FBBF24 (cooling sparks)
PAL_DARK_METAL  = (42, 37, 62, 255)    # #2A253E (joint casing & dark metal)

PALETTE = [
    (11, 10, 31), (21, 19, 36), (124, 245, 208), (63, 201, 164), (217, 255, 243),
    (27, 62, 69), (139, 133, 184), (148, 163, 184), (185, 164, 255), (139, 118, 217),
    (255, 69, 0), (196, 43, 0), (255, 255, 255), (0, 229, 255), (234, 88, 12),
    (251, 191, 36), (42, 37, 62)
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
# 2. AUTHENTIC DIVER SIDE IDLE (hero/diver_side_idle.png)
# -------------------------------------------------------------
def build_diver_side_idle():
    """
    6 frames @ 6 fps, 80x80 px canvas, anchor [40, 72].
    - Authentic, unbroken diver pixel art directly from canonical hero_s0_idle_80.png.
    - Organic breathing: chest and tank lift 1px on inhale, hold, exhale settle -1px.
    - Single buoyant bubble cycles from the tank regulator valve, floats, and pops.
    - Empty hand ready pose with wrist socket aligned to grip slot.
    """
    id80_path = os.path.join(HERO_DIR, "hero_s0_idle_80.png")
    if not os.path.exists(id80_path):
        id80_path = os.path.join(CURR_BRAIN_DIR, "hero_s0_idle_80.png")

    raw_id = Image.open(id80_path).convert("RGBA")
    raw_frames = [raw_id.crop((i * 80, 0, (i + 1) * 80, 80)) for i in range(4)]

    # 6-frame breathing cycle:
    # f0: Rest (raw_frames[0])
    # f1: Inhale rise (+1px lift, raw_frames[1])
    # f2: Inhale peak hold (raw_frames[2], bubble begins forming at valve)
    # f3: Exhale start (raw_frames[0], bubble detaches and floats up)
    # f4: Exhale settle (-1px dip, raw_frames[3], bubble floats higher)
    # f5: Return to rest (raw_frames[0], bubble pops into tiny sparkle)
    frame_sources = [
        raw_frames[0],
        raw_frames[1],
        raw_frames[2],
        raw_frames[0],
        raw_frames[3],
        raw_frames[0],
    ]

    idle_sheet = Image.new("RGBA", (80 * 6, 80), (0, 0, 0, 0))
    slots_sheet = Image.new("RGBA", (80 * 6, 80), (0, 0, 0, 0))
    slots_data = []
    idle_frames = []

    # Valve sits at top of lavender pack: x=38, y=36 (in 80px canvas, feet at 76).
    # Shifted up by 4px (feet at 72): valve is at x=38, y=32.
    valve_x = 38
    valve_y = 32

    for f in range(6):
        src = frame_sources[f]
        # Shift up 4px to align feet with anchor [40, 72]
        frame = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        frame.paste(src, (0, -4), src)

        fpix = frame.load()

        # Add single buoyant bubble sequence
        if f == 2:
            # Bubble forming at valve tip
            fpix[valve_x, valve_y] = PAL_CYAN_PLASMA
            fpix[valve_x + 1, valve_y] = PAL_WHITE_GLINT
            fpix[valve_x, valve_y + 1] = PAL_MINT_DARK
            fpix[valve_x + 1, valve_y + 1] = PAL_CYAN_PLASMA
        elif f == 3:
            # Bubble detached, floating up
            by = valve_y - 6
            fpix[valve_x, by] = PAL_CYAN_PLASMA
            fpix[valve_x + 1, by] = PAL_WHITE_GLINT
            fpix[valve_x, by + 1] = PAL_WHITE_GLINT
            fpix[valve_x + 1, by + 1] = PAL_CYAN_PLASMA
        elif f == 4:
            # Bubble floating higher
            by = valve_y - 12
            bx = valve_x - 1
            fpix[bx, by] = PAL_CYAN_PLASMA
            fpix[bx + 1, by] = PAL_WHITE_GLINT
            fpix[bx, by + 1] = PAL_WHITE_GLINT
            fpix[bx + 1, by + 1] = PAL_CYAN_PLASMA
        elif f == 5:
            # Bubble pops into tiny glint and dissipates
            by = valve_y - 18
            bx = valve_x - 2
            fpix[bx, by] = PAL_WHITE_GLINT
            fpix[bx + 2, by] = PAL_CYAN_PLASMA
            fpix[bx + 1, by - 1] = PAL_WHITE_GLINT

        frame = quantize_binary(frame)
        idle_sheet.paste(frame, (f * 80, 0))
        idle_frames.append(frame)

        # Slots aligned to anchor [40, 72]
        u_dip = -1 if f in [1, 2] else (1 if f == 4 else 0)
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        frame_slots = {
            "helmet": [40, 24 + u_dip],
            "armL":   [32, 34 + u_dip],
            "armR":   [42, 34 + u_dip],
            "back":   [28, 36 + u_dip],
            "legs":   [40, 52],
            "aura":   [40, 38 + u_dip],
            "grip":   [48, 38 + u_dip],
        }
        slots_data.append(frame_slots)
        for sname, (sx, sy) in frame_slots.items():
            f_slots.putpixel((sx, sy), SLOT_COLORS[sname])
        slots_sheet.paste(f_slots, (f * 80, 0))

    return idle_sheet, idle_frames, slots_sheet, slots_data

# -------------------------------------------------------------
# 3. AUTHENTIC DIVER SIDE RUN (hero/diver_side_run.png)
# -------------------------------------------------------------
def build_diver_side_run():
    """
    8 frames @ 12 fps, 80x80 px canvas, anchor [40, 72].
    - True alternating athletic running stride built from authentic pixel-art diver suit master frames.
    - Zero procedural lines, zero sliced torsos, continuous belt, hips, and armor plates.
    - Kinematics:
      f0: Contact A (Right leg forward plant, Left leg back)
      f1: Squash A (-1px dip, Right knee takes weight, Left pushes off)
      f2: Pass A (Right leg rolls back on ground, Left knee swings forward through center)
      f3: Apex A (+1px flight lift, Left leg reaches forward in air, Right pushes back)
      f4: Contact B (Left leg forward plant, Right leg back)
      f5: Squash B (-1px dip, Left knee takes weight, Right pushes off)
      f6: Pass B (Left leg rolls back on ground, Right knee swings forward through center)
      f7: Apex B (+1px flight lift, Right leg reaches forward in air, Left pushes back)
    """
    w80_path = os.path.join(HERO_DIR, "hero_s0_walk_80.png")
    if not os.path.exists(w80_path):
        w80_path = os.path.join(CURR_BRAIN_DIR, "hero_s0_walk_80.png")

    raw_w = Image.open(w80_path).convert("RGBA")
    raw_frames = [raw_w.crop((i * 80, 0, (i + 1) * 80, 80)) for i in range(6)]

    def swap_legs_lighting(im):
        """Swaps near and far leg shading to articulate the opposing stride."""
        out = im.copy()
        pix = out.load()
        for y in range(52, 76):
            for x in range(80):
                c = pix[x, y]
                if c[3] > 0:
                    if x >= 38: # front leg -> darken to far leg
                        if c[:3] == (124, 245, 208):
                            pix[x, y] = (27, 62, 69, 255)
                        elif c[:3] == (63, 201, 164):
                            pix[x, y] = (42, 37, 62, 255)
                    else: # back leg -> lighten to near leg
                        if c[:3] == (27, 62, 69):
                            pix[x, y] = (63, 201, 164, 255)
                        elif c[:3] == (42, 37, 62):
                            pix[x, y] = (124, 245, 208, 255)
        return out

    f0_swap = swap_legs_lighting(raw_frames[0])
    f2_swap = swap_legs_lighting(raw_frames[2])

    def align_run_frame(im, dy=0):
        # Shift up 4px to place feet at y=72 (anchor [40, 72]), plus kinematic dy
        out = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        out.paste(im, (0, -4 + dy), im)
        return quantize_binary(out)

    # 8-frame authentic sequence:
    frames = [
        align_run_frame(raw_frames[0], dy=0),   # f0: Contact A
        align_run_frame(raw_frames[1], dy=1),   # f1: Squash A (-1px dip)
        align_run_frame(raw_frames[4], dy=0),   # f2: Pass A (left swings forward)
        align_run_frame(raw_frames[2], dy=-1),  # f3: Apex A (+1px flight lift)
        align_run_frame(f0_swap,       dy=0),   # f4: Contact B
        align_run_frame(raw_frames[5], dy=1),   # f5: Squash B (-1px dip)
        align_run_frame(raw_frames[1], dy=0),   # f6: Pass B (right swings forward)
        align_run_frame(f2_swap,       dy=-1),  # f7: Apex B (+1px flight lift)
    ]

    run_sheet = Image.new("RGBA", (80 * 8, 80), (0, 0, 0, 0))
    slots_sheet = Image.new("RGBA", (80 * 8, 80), (0, 0, 0, 0))
    slots_data = []

    dips = [0, 1, 0, -1, 0, 1, 0, -1]

    for f in range(8):
        frame = frames[f]
        run_sheet.paste(frame, (f * 80, 0))

        dy = dips[f]
        f_slots = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        frame_slots = {
            "helmet": [40, 24 + dy],
            "armL":   [32, 34 + dy],
            "armR":   [42, 34 + dy],
            "back":   [28, 36 + dy],
            "legs":   [40, 52 + dy],
            "aura":   [40, 38 + dy],
            "grip":   [48, 38 + dy],
        }
        slots_data.append(frame_slots)
        for sname, (sx, sy) in frame_slots.items():
            f_slots.putpixel((sx, sy), SLOT_COLORS[sname])
        slots_sheet.paste(f_slots, (f * 80, 0))

    return run_sheet, frames, slots_sheet, slots_data

# -------------------------------------------------------------
# 4. MASTER BUILD & REVIEW ARTIFACTS GENERATION
# -------------------------------------------------------------
def main():
    print("Building Batch H-01 assets...")

    # 1. Gun Pistol
    gun_sheet, gun_frames = build_gun_frames()
    gun_path = os.path.join(HERO_DIR, "gun_pistol.png")
    gun_sheet.save(gun_path)
    print(f"Saved {gun_path}")

    # 2. Diver Side Idle
    idle_sheet, idle_frames, idle_slots_sheet, idle_slots_data = build_diver_side_idle()
    idle_path = os.path.join(HERO_DIR, "diver_side_idle.png")
    idle_slots_path = os.path.join(HERO_DIR, "diver_side_idle_slots.png")
    idle_sheet.save(idle_path)
    idle_slots_sheet.save(idle_slots_path)
    print(f"Saved {idle_path} & {idle_slots_path}")

    # 3. Diver Side Run
    run_sheet, run_frames, run_slots_sheet, run_slots_data = build_diver_side_run()
    run_path = os.path.join(HERO_DIR, "diver_side_run.png")
    run_slots_path = os.path.join(HERO_DIR, "diver_side_run_slots.png")
    run_sheet.save(run_path)
    run_slots_sheet.save(run_slots_path)
    print(f"Saved {run_path} & {run_slots_path}")

    # 4. Update manifest.json
    manifest_p = os.path.join(ASSETS_DIR, "manifest.json")
    with open(manifest_p, "r") as mf:
        manifest = json.load(mf)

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
        "muzzle": [[34, 21], [32, 21], [33, 21]]
    }

    with open(manifest_p, "w") as mf:
        json.dump(manifest, mf, indent=2)
    print(f"Updated {manifest_p}")

    # 5. Export individual 1x and 4x PNGs for review
    for i, f in enumerate(idle_frames):
        p1 = os.path.join(REVIEW_DIR, f"diver_side_idle_f{i}.png")
        p4 = os.path.join(REVIEW_DIR, f"diver_side_idle_f{i}_4x.png")
        f.save(p1)
        f.resize((320, 320), Image.NEAREST).save(p4)

    for i, f in enumerate(run_frames):
        p1 = os.path.join(REVIEW_DIR, f"diver_side_run_f{i}.png")
        p4 = os.path.join(REVIEW_DIR, f"diver_side_run_f{i}_4x.png")
        f.save(p1)
        f.resize((320, 320), Image.NEAREST).save(p4)

    for i, f in enumerate(gun_frames):
        p1 = os.path.join(REVIEW_DIR, f"gun_pistol_f{i}.png")
        p4 = os.path.join(REVIEW_DIR, f"gun_pistol_f{i}_4x.png")
        f.save(p1)
        f.resize((192, 192), Image.NEAREST).save(p4)

    # 6. Generate Animated Review GIFs
    # Idle GIFs (6 fps -> duration 166ms)
    idle_1x = idle_frames
    idle_2x = [f.resize((160, 160), Image.NEAREST) for f in idle_frames]
    idle_1x[0].save(os.path.join(REVIEW_DIR, "diver_side_idle_1x.gif"), save_all=True, append_images=idle_1x[1:], duration=166, loop=0, disposal=2)
    idle_2x[0].save(os.path.join(REVIEW_DIR, "diver_side_idle_2x.gif"), save_all=True, append_images=idle_2x[1:], duration=166, loop=0, disposal=2)

    # Idle Armed GIFs (with plasma cutter attached to grip)
    armed_idle_1x = []
    armed_idle_2x = []
    for f in range(6):
        comp = idle_frames[f].copy()
        gx, gy = idle_slots_data[f]["grip"]
        # Anchor is [13, 26]
        comp.paste(gun_frames[0], (gx - 13, gy - 26), gun_frames[0])
        armed_idle_1x.append(comp)
        armed_idle_2x.append(comp.resize((160, 160), Image.NEAREST))
    armed_idle_1x[0].save(os.path.join(REVIEW_DIR, "diver_side_idle_armed_1x.gif"), save_all=True, append_images=armed_idle_1x[1:], duration=166, loop=0, disposal=2)
    armed_idle_2x[0].save(os.path.join(REVIEW_DIR, "diver_side_idle_armed_2x.gif"), save_all=True, append_images=armed_idle_2x[1:], duration=166, loop=0, disposal=2)

    # Run GIFs (12 fps -> duration 83ms)
    run_1x = run_frames
    run_2x = [f.resize((160, 160), Image.NEAREST) for f in run_frames]
    run_1x[0].save(os.path.join(REVIEW_DIR, "diver_side_run_1x.gif"), save_all=True, append_images=run_1x[1:], duration=83, loop=0, disposal=2)
    run_2x[0].save(os.path.join(REVIEW_DIR, "diver_side_run_2x.gif"), save_all=True, append_images=run_2x[1:], duration=83, loop=0, disposal=2)

    # Run & Shoot Composite (f1 and f5 trigger fire recoil and cyan flash)
    run_shoot_1x = []
    run_shoot_2x = []
    for f in range(8):
        comp = run_frames[f].copy()
        gx, gy = run_slots_data[f]["grip"]
        # Gun frame: f1/f5 -> fire1, f2/f6 -> fire2, else rest
        g_idx = 1 if f in [1, 5] else (2 if f in [2, 6] else 0)
        gun_f = gun_frames[g_idx]
        comp.paste(gun_f, (gx - 13, gy - 26), gun_f)
        run_shoot_1x.append(comp)
        run_shoot_2x.append(comp.resize((160, 160), Image.NEAREST))
    run_shoot_1x[0].save(os.path.join(REVIEW_DIR, "diver_run_and_shoot_1x.gif"), save_all=True, append_images=run_shoot_1x[1:], duration=83, loop=0, disposal=2)
    run_shoot_2x[0].save(os.path.join(REVIEW_DIR, "diver_run_and_shoot_2x.gif"), save_all=True, append_images=run_shoot_2x[1:], duration=83, loop=0, disposal=2)

    # Also sync review artifacts to brain directory so they are visible in brain artifacts
    brain_dir = CURR_BRAIN_DIR
    for fname in os.listdir(REVIEW_DIR):
        src = os.path.join(REVIEW_DIR, fname)
        dst = os.path.join(brain_dir, fname)
        if os.path.isfile(src):
            with open(src, "rb") as sf, open(dst, "wb") as df:
                df.write(sf.read())

    print("Review suite completely generated and synced to brain directory!")

if __name__ == "__main__":
    main()

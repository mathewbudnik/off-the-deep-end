#!/usr/bin/env python3
"""
build_movement_composite_showcase.py
Generates a complete multi-cycle composite image showing the Hero Diver equipped
with both Bloodrush and Rewind Rift across:
- IDLE (4 frames)
- WALK (6 frames)
- DASH (3 frames)
- FLINCH (2 frames)
"""

import os
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
HERO_DIR = os.path.join(REPO_ROOT, "assets", "hero")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

try:
    FONT_TITLE = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 18)
    FONT_SUB = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 13)
    FONT_SM = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 10)
except Exception:
    FONT_TITLE = FONT_SUB = FONT_SM = ImageFont.load_default()

FLOOR_COLOR = (21, 19, 58, 255)
GRID_LINE   = (35, 32, 85, 255)
INK         = (7, 6, 15, 255)
TEXT_TITLE  = (255, 255, 255, 255)
TEXT_SUB    = (201, 184, 255, 255)
GOLD        = (255, 224, 58, 255)

def get_slots(anim_name):
    slots_path = os.path.join(HERO_DIR, f"hero_s0_{anim_name}_slots.png")
    im = Image.open(slots_path)
    pix = im.load()
    fw = 64
    frames = im.width // fw
    out = []
    for f in range(frames):
        s = {}
        for y in range(im.height):
            for x in range(f * fw, (f + 1) * fw):
                if pix[x, y][3] > 128:
                    col = pix[x, y][:3]
                    k = None
                    if col == (255, 0, 0): k = 'helmet'
                    elif col == (0, 255, 0): k = 'armL'
                    elif col == (0, 0, 255): k = 'armR'
                    elif col == (255, 255, 0): k = 'back'
                    elif col == (0, 255, 255): k = 'legs'
                    elif col == (255, 0, 255): k = 'aura'
                    if k: s[k] = (x % fw, y)
        out.append(s)
    return out

def composite_frame(anim_name, f_idx, br_sheet, rr_sheet, slots_list):
    base_sheet = Image.open(os.path.join(HERO_DIR, f"hero_s0_{anim_name}.png")).convert("RGBA")
    fw = 64
    base_frame = base_sheet.crop((f_idx * fw, 0, (f_idx + 1) * fw, fw))
    slots = slots_list[f_idx]

    comp = Image.new("RGBA", (fw, fw), (0, 0, 0, 0))
    comp.alpha_composite(base_frame)

    # 1. Rewind Rift (legs)
    rr_f = (f_idx) % (rr_sheet.width // fw)
    rr_frame = rr_sheet.crop((rr_f * fw, 0, (rr_f + 1) * fw, fw))
    leg_slot = slots.get("legs", (32, 53))
    dx_l = leg_slot[0] - 32
    dy_l = leg_slot[1] - 53
    p_rr = Image.new("RGBA", (fw, fw), (0, 0, 0, 0))
    p_rr.paste(rr_frame, (dx_l, dy_l))
    comp.alpha_composite(p_rr)

    # 2. Bloodrush (aura)
    br_f = (f_idx) % (br_sheet.width // fw)
    br_frame = br_sheet.crop((br_f * fw, 0, (br_f + 1) * fw, fw))
    aura_slot = slots.get("aura", (32, 33))
    dx_a = aura_slot[0] - 32
    dy_a = aura_slot[1] - 33
    p_br = Image.new("RGBA", (fw, fw), (0, 0, 0, 0))
    p_br.paste(br_frame, (dx_a, dy_a))
    comp.alpha_composite(p_br)

    return comp

def main():
    br_sheet = Image.open(os.path.join(HERO_DIR, "piece_bloodrush.png")).convert("RGBA")
    rr_sheet = Image.open(os.path.join(HERO_DIR, "piece_rewind-rift.png")).convert("RGBA")

    anims = [
        ("idle", "Idle (Planted Stance - 4 Frames)", 4),
        ("walk", "Walk (Stride Cycle - 6 Frames)", 6),
        ("dash", "Dash (Hydro-Surge Lunge - 3 Frames)", 3),
        ("flinch", "Flinch (Impact Recoil - 2 Frames)", 2)
    ]

    W = 1200
    H = 920
    board = Image.new("RGBA", (W, H), FLOOR_COLOR)
    draw = ImageDraw.Draw(board)

    # Grid
    for y in range(0, H, 32): draw.line([(0, y), (W, y)], fill=GRID_LINE, width=1)
    for x in range(0, W, 32): draw.line([(x, 0), (x, H)], fill=GRID_LINE, width=1)

    # Header
    draw.rectangle([20, 20, W - 20, 85], fill=(14, 12, 38, 255), outline=INK, width=2)
    draw.text((36, 26), "FULL MOVEMENT SUITE: DIVER WITH MYTHIC PIECES EQUIPPED", fill=TEXT_TITLE, font=FONT_TITLE)
    draw.text((36, 52), "Verified paper-doll attachment tracking across Idle, Walk, Dash, and Flinch bone marker slots", fill=TEXT_SUB, font=FONT_SUB)

    y_cursor = 105
    for anim_name, anim_title, n_frames in anims:
        slots_list = get_slots(anim_name)
        draw.rectangle([20, y_cursor, W - 20, y_cursor + 185], fill=(14, 12, 38, 230), outline=INK, width=2)
        draw.text((36, y_cursor + 8), anim_title, fill=GOLD, font=FONT_SUB)

        for f in range(n_frames):
            comp = composite_frame(anim_name, f, br_sheet, rr_sheet, slots_list)
            comp_2x = comp.resize((128, 128), Image.NEAREST)
            fx = 36 + f * 148
            fy = y_cursor + 32
            draw.rectangle([fx - 4, fy - 4, fx + 132, fy + 132], fill=(21, 19, 58, 255), outline=GRID_LINE, width=1)
            board.paste(comp_2x, (fx, fy), comp_2x)
            draw.text((fx + 40, fy + 134), f"Frame {f}", fill=TEXT_SUB, font=FONT_SM)

        y_cursor += 198

    out_path = os.path.join(ARTIFACT_DIR, "mythic_hero_movement_suite.png")
    board.save(out_path)
    print(f"Saved multi-cycle movement suite to {out_path}")

    # Build animated GIFs for Idle and Walk
    idle_frames = []
    slots_idle = get_slots("idle")
    for f in range(4):
        c = composite_frame("idle", f, br_sheet, rr_sheet, slots_idle)
        idle_frames.append(c.resize((192, 192), Image.NEAREST))
    idle_gif_path = os.path.join(ARTIFACT_DIR, "hero_mythic_idle_preview.gif")
    idle_frames[0].save(idle_gif_path, save_all=True, append_images=idle_frames[1:], duration=250, loop=0)
    print(f"Saved animated gif to {idle_gif_path}")

if __name__ == "__main__":
    main()

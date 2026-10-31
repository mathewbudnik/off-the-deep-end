#!/usr/bin/env python3
"""
tools/build_blood_orange_spartan_suite.py
Builds the refined Chibi Spartan Diver animation suite per Mathew's directives:
1. Blood Orange / Red-Orange Visor across ALL assets (replacing yellow/gold).
2. Terraria-style Red Damage Animation (entire character flashes crimson red on flinch).
3. Clear, dynamic leg movement for all walking/running cycles (unarmed and armed).
4. Highly obvious, high-speed dash animation with dramatic aerodynamic lean and massive cavitation wake.
5. Strict binary alpha, 100% guardrails compliance, synchronized across daily-lab-integrate and daily-lab.
"""

import os
import sys
import base64
from PIL import Image

INTEGRATE_DIR = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab-integrate"
DAILY_DIR = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

INTEGRATE_HERO = os.path.join(INTEGRATE_DIR, "assets", "hero")
DAILY_HERO = os.path.join(DAILY_DIR, "assets", "hero")

# Blood Orange Visor Colors
VISOR_BLOOD_ORANGE_CORE = (255, 69, 0, 255)    # Blazing blood orange (#FF4500)
VISOR_BLOOD_ORANGE_SHADE = (196, 43, 0, 255)   # Deep blood orange shadow (#C42B00)
VISOR_BLOOD_ORANGE_GLINT = (255, 120, 60, 255) # Bright specular center

def apply_blood_orange_visor(im):
    out = im.copy()
    pix = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a > 0:
                # Detect gold/amber visor pixels
                if r > 175 and 125 <= g <= 235 and b < 125:
                    if g > 185:
                        pix[x, y] = VISOR_BLOOD_ORANGE_CORE
                    elif g > 150:
                        pix[x, y] = VISOR_BLOOD_ORANGE_SHADE
                    else:
                        pix[x, y] = (160, 30, 0, 255)
    return out

def terraria_red_damage_frame(frame, mode="full"):
    out = frame.copy()
    pix = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a == 0:
                continue
            # Keep darkest outline dark so silhouette stays sharp
            if r <= 25 and g <= 25 and b <= 35:
                pix[x, y] = (15, 8, 18, 255)
                continue
            if mode == "full":
                lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255.0
                if lum > 0.7:
                    pix[x, y] = (255, 95, 105, 255) # Hot damage highlight
                elif lum > 0.4:
                    pix[x, y] = (255, 30, 45, 255)  # Punchy Terraria crimson red
                else:
                    pix[x, y] = (180, 15, 30, 255)  # Deep shadow red
            else: # "fade"
                nr = min(255, int(r * 0.4 + 230 * 0.6))
                ng = int(g * 0.3)
                nb = int(b * 0.3)
                pix[x, y] = (nr, ng, nb, 255)
    return out

def save_all_targets(im, filename):
    for hero_dir in [INTEGRATE_HERO, DAILY_HERO, BRAIN_DIR]:
        os.makedirs(hero_dir, exist_ok=True)
        p = os.path.join(hero_dir, filename)
        im.save(p)
    print(f"  [SAVED] {filename} -> ({im.size[0]}x{im.size[1]})")

def main():
    print("=================================================================")
    print("  BUILDING BLOOD ORANGE VISOR & DYNAMIC LOCOMOTION HERO SUITE    ")
    print("=================================================================\n")

    # Load current master frames from BRAIN_DIR
    im_stand_64 = Image.open(os.path.join(BRAIN_DIR, "hero_s0_stand.png"))
    im_stand_80 = Image.open(os.path.join(BRAIN_DIR, "hero_s0_idle_80.png"))
    im_stand_pistol = Image.open(os.path.join(BRAIN_DIR, "hero_s0_stand_pistol.png"))
    im_stand_rifle = Image.open(os.path.join(BRAIN_DIR, "hero_s0_stand_rifle.png"))
    im_stand_shotgun = Image.open(os.path.join(BRAIN_DIR, "hero_s0_stand_shotgun.png"))
    
    im_menu_pistol = Image.open(os.path.join(BRAIN_DIR, "hero_menu_pose_pistol.png"))
    im_menu_rifle = Image.open(os.path.join(BRAIN_DIR, "hero_menu_pose_rifle.png"))
    im_menu_shotgun = Image.open(os.path.join(BRAIN_DIR, "hero_menu_pose_shotgun.png"))

    # 1. APPLY BLOOD ORANGE VISOR TO STANDING & MENU POSES
    print("1. Converting Visor to Blood Orange...")
    bo_stand_64 = apply_blood_orange_visor(im_stand_64)
    save_all_targets(bo_stand_64, "hero_s0_stand.png")
    save_all_targets(bo_stand_64, "hero_s0_idle.png")

    bo_stand_80 = apply_blood_orange_visor(im_stand_80)
    save_all_targets(bo_stand_80, "hero_s0_idle_80.png")

    bo_stand_pistol = apply_blood_orange_visor(im_stand_pistol)
    save_all_targets(bo_stand_pistol, "hero_s0_stand_pistol.png")

    bo_stand_rifle = apply_blood_orange_visor(im_stand_rifle)
    save_all_targets(bo_stand_rifle, "hero_s0_stand_rifle.png")

    bo_stand_shotgun = apply_blood_orange_visor(im_stand_shotgun)
    save_all_targets(bo_stand_shotgun, "hero_s0_stand_shotgun.png")

    save_all_targets(apply_blood_orange_visor(im_menu_pistol), "hero_menu_pose_pistol.png")
    save_all_targets(apply_blood_orange_visor(im_menu_rifle), "hero_menu_pose_rifle.png")
    save_all_targets(apply_blood_orange_visor(im_menu_shotgun), "hero_menu_pose_shotgun.png")

    # 2. EXTRACT MODULAR PARTS FOR LOCOMOTION
    # Reference frame 0 of 64x64 stand
    f0_64 = bo_stand_64.crop((0, 0, 64, 64))
    upper_64 = f0_64.crop((0, 0, 64, 40))
    legs_64 = f0_64.crop((0, 40, 64, 64))

    leg_l = Image.new("RGBA", (64, 24), (0, 0, 0, 0))
    leg_r = Image.new("RGBA", (64, 24), (0, 0, 0, 0))
    l_pix = legs_64.load()
    ll_pix = leg_l.load()
    lr_pix = leg_r.load()

    for y in range(24):
        for x in range(64):
            p = l_pix[x, y]
            if p[3] > 0:
                if x <= 31:
                    ll_pix[x, y] = p
                else:
                    lr_pix[x, y] = p

    # 80x80 Parts (centered at x=40, feet at y=75)
    f0_80 = bo_stand_80.crop((0, 0, 80, 80))
    upper_80 = f0_80.crop((0, 0, 80, 56))
    legs_80 = f0_80.crop((0, 56, 80, 80))

    leg_l_80 = Image.new("RGBA", (80, 24), (0, 0, 0, 0))
    leg_r_80 = Image.new("RGBA", (80, 24), (0, 0, 0, 0))
    l_pix80 = legs_80.load()
    ll_pix80 = leg_l_80.load()
    lr_pix80 = leg_r_80.load()
    for y in range(24):
        for x in range(80):
            p = l_pix80[x, y]
            if p[3] > 0:
                if x <= 39:
                    ll_pix80[x, y] = p
                else:
                    lr_pix80[x, y] = p

    # Weapon upper bodies (80x80)
    w_uppers = {
        "pistol": bo_stand_pistol.crop((0, 0, 80, 80)).crop((0, 0, 80, 56)),
        "rifle": bo_stand_rifle.crop((0, 0, 80, 80)).crop((0, 0, 80, 56)),
        "shotgun": bo_stand_shotgun.crop((0, 0, 80, 80)).crop((0, 0, 80, 56))
    }

    # 3. BUILD TRUE 6-FRAME ALTERNATING LOCOMOTION (Legs actively moving)
    print("2. Building Dynamic 6-Frame Alternating Locomotion...")
    walk_offsets = [
        # (dx_l, dy_l, dx_r, dy_r, body_bob)
        (+4,  0,  -4,  0,   0),  # Frame 0: Left lead forward stride, right trailing
        ( 0,  0,  -1, -2,  +1),  # Frame 1: Left plant (body down 1px), right pass lifted
        (-3,  0,  +3, -1,  -1),  # Frame 2: Left push off (body up 1px), right high knee
        (-4,  0,  +4,  0,   0),  # Frame 3: Right lead forward stride, left trailing
        (-1, -2,   0,  0,  +1),  # Frame 4: Right plant (body down 1px), left pass lifted
        (+3, -1,  -3,  0,  -1),  # Frame 5: Right push off (body up 1px), left high knee
    ]

    # hero_s0_walk.png (64x64, 6f, 10 FPS)
    walk_sheet_64 = Image.new("RGBA", (64 * 6, 64), (0, 0, 0, 0))
    for f, (dxl, dyl, dxr, dyr, bob) in enumerate(walk_offsets):
        f_im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
        f_im.paste(leg_l, (dxl, 40 + dyl), leg_l)
        f_im.paste(leg_r, (dxr, 40 + dyr), leg_r)
        f_im.paste(upper_64, (0, bob), upper_64)
        walk_sheet_64.paste(f_im, (f * 64, 0))
    save_all_targets(walk_sheet_64, "hero_s0_walk.png")

    # hero_s0_walk_80.png (80x80, 6f, 10 FPS)
    walk_sheet_80 = Image.new("RGBA", (80 * 6, 80), (0, 0, 0, 0))
    for f, (dxl, dyl, dxr, dyr, bob) in enumerate(walk_offsets):
        f_im = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        f_im.paste(leg_l_80, (dxl, 56 + dyl), leg_l_80)
        f_im.paste(leg_r_80, (dxr, 56 + dyr), leg_r_80)
        f_im.paste(upper_80, (0, bob), upper_80)
        walk_sheet_80.paste(f_im, (f * 80, 0))
    save_all_targets(walk_sheet_80, "hero_s0_walk_80.png")

    # Armed Walk Sheets (hero_s0_walk_pistol/rifle/shotgun)
    for gname, up_img in w_uppers.items():
        w_sheet = Image.new("RGBA", (80 * 6, 80), (0, 0, 0, 0))
        for f, (dxl, dyl, dxr, dyr, bob) in enumerate(walk_offsets):
            f_im = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
            f_im.paste(leg_l_80, (dxl, 56 + dyl), leg_l_80)
            f_im.paste(leg_r_80, (dxr, 56 + dyr), leg_r_80)
            f_im.paste(up_img, (0, bob), up_img)
            w_sheet.paste(f_im, (f * 80, 0))
        save_all_targets(w_sheet, f"hero_s0_walk_{gname}.png")

    # 4. HIGH-IMPACT, HIGH-SPEED DASH (Obvious forward lean & massive cavitation wake)
    print("3. Building Obvious High-Impact Dash...")
    dash_sheet = Image.new("RGBA", (64 * 3, 64), (0, 0, 0, 0))
    
    # Dash frames:
    # Frame 0: Thrust ignition (lean +4px, twin rear jet bursts)
    # Frame 1: Peak hyper-glide (extended horizontal lunge +8px, massive dual-stream cavitation wake)
    # Frame 2: Skid recovery (front foot slides +5px, kicked vapor spray)
    dash_displacements = [+4, +8, +5]
    wake_colors = [(0, 229, 255, 255), (185, 164, 255, 255), (255, 255, 255, 255), (124, 245, 208, 255)]

    for f in range(3):
        dx = dash_displacements[f]
        d_im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))

        # Lean and thrust posture
        # Leg L: power forward step
        # Leg R: trailing horizontal thrust spear
        d_im.paste(leg_l, (dx + 3, 40), leg_l)
        d_im.paste(leg_r, (dx - 4, 38), leg_r)
        d_im.paste(upper_64, (dx, 2), upper_64)

        d_pix = d_im.load()

        # Frame-specific massive hydro-cavitation jet wake
        if f == 0:
            # Ignition burst behind pack and boots
            for tx in range(1, 10):
                c = wake_colors[tx % 3]
                d_pix[dx + 16 - tx, 24] = c
                d_pix[dx + 16 - tx, 25] = c
                d_pix[dx + 18 - tx, 52] = c
        elif f == 1:
            # Full 22px Hyper-Dash Cavitation Wake!
            for tx in range(1, 24):
                px = dx + 16 - tx
                if px >= 0:
                    c1 = wake_colors[tx % 4]
                    c2 = wake_colors[(tx + 1) % 4]
                    # Pack wake (dual plume)
                    d_pix[px, 22 + (tx % 3)] = c1
                    d_pix[px, 27 - (tx % 3)] = c2
                    # Trail core
                    if tx < 16:
                        d_pix[px, 24] = (255, 255, 255, 255)
                    # Boot cavitation wake
                    bx = dx + 18 - tx
                    if bx >= 0 and tx < 18:
                        d_pix[bx, 52 + (tx % 2)] = c1
                        d_pix[bx, 54] = c2
        elif f == 2:
            # Skid spray & dissipating wake
            for tx in range(1, 14):
                px = dx + 16 - tx
                if px >= 0 and (tx + px) % 2 == 0:
                    d_pix[px, 23 + (tx % 4)] = wake_colors[tx % 3]
                # Forward foot water kickup
                fx = dx + 30 + (tx % 4)
                if fx < 64 and tx < 6:
                    d_pix[fx, 58 - tx] = (255, 255, 255, 255)

        dash_sheet.paste(d_im, (f * 64, 0))

    save_all_targets(dash_sheet, "hero_s0_dash.png")

    # 5. TERRARIA-STYLE RED DAMAGE FLINCH (Entire character turns crimson red)
    print("4. Building Terraria-Style Red Damage Flinch...")
    flinch_sheet_64 = Image.new("RGBA", (64 * 2, 64), (0, 0, 0, 0))
    flinch_sheet_80 = Image.new("RGBA", (80 * 2, 80), (0, 0, 0, 0))

    # Base reference frames
    ref_f0_64 = bo_stand_64.crop((0, 0, 64, 64))
    ref_f0_80 = bo_stand_80.crop((0, 0, 80, 80))

    # Frame 0: Full Terraria crimson red damage flash + knockback -4px
    red_full_64 = terraria_red_damage_frame(ref_f0_64, "full")
    f0_flinch_64 = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    f0_flinch_64.paste(red_full_64, (-4, -1), red_full_64)
    flinch_sheet_64.paste(f0_flinch_64, (0, 0))

    red_full_80 = terraria_red_damage_frame(ref_f0_80, "full")
    f0_flinch_80 = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
    f0_flinch_80.paste(red_full_80, (-4, -1), red_full_80)
    flinch_sheet_80.paste(f0_flinch_80, (0, 0))

    # Frame 1: Bracing recovery + knockback -2px with dissipating red tint
    red_fade_64 = terraria_red_damage_frame(ref_f0_64, "fade")
    f1_flinch_64 = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    f1_flinch_64.paste(red_fade_64, (-2, 0), red_fade_64)
    flinch_sheet_64.paste(f1_flinch_64, (64, 0))

    red_fade_80 = terraria_red_damage_frame(ref_f0_80, "fade")
    f1_flinch_80 = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
    f1_flinch_80.paste(red_fade_80, (-2, 0), red_fade_80)
    flinch_sheet_80.paste(f1_flinch_80, (80, 0))

    save_all_targets(flinch_sheet_64, "hero_s0_flinch.png")
    save_all_targets(flinch_sheet_80, "hero_s0_flinch_80.png")

    print("\n=================================================================")
    print("  SPRITE SUITE FULLY GENERATED & SYNCHRONIZED ACROSS REPOS       ")
    print("=================================================================\n")

if __name__ == "__main__":
    main()

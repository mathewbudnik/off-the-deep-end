#!/usr/bin/env python3
"""
tools/build_authentic_weapons_hero_suite.py
Restores authentic weapons and guarantees 100% weapon consistency across all screens:
1. Standalone Weapon Sprites (hero_weapon_trench_shotgun, plasma_rifle, plasma_pistol):
   - Restores the authentic pixel-art Trench Double-Barrel Shotgun, Plasma Rifle, and Plasma Pistol.
2. Standing Idle Armed Sheets (hero_s0_stand_shotgun, rifle, pistol):
   - Locked-in Chibi Spartan Diver (Blood Orange visor, flat helmet, purple rebreather, mint armor, black belt, mint & lavender boots).
   - 4-frame breathing idle with subtle step bob.
   - Character holds the matching authentic weapon at exact 28px in-hand scale.
   - Aligned with STAND_MUZZLE coordinates:
     STAND_MUZZLE.shotgun = [56, 50]
     STAND_MUZZLE.rifle = [56, 52]
     STAND_MUZZLE.pistol = [56, 47]
3. 6-Frame Armed Walk Locomotion (hero_s0_walk_shotgun, rifle, pistol):
   - True alternating 6-frame leg stride with 1px step bob.
   - Holding matching authentic weapon.
4. HD Menu / Briefing Poses (hero_menu_pose_shotgun, rifle, pistol):
   - HD (160x160) Chibi Spartan Diver in briefing ready pose holding the authentic weapon with two hands.
5. Strict binary alpha (0 or 255) across all assets.
6. Synchronized across daily-lab-integrate, daily-lab, and brain artifact directory.
"""

import os
import sys
import subprocess
import io
import base64
from PIL import Image

INTEGRATE_DIR = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab-integrate"
DAILY_DIR = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

INTEGRATE_HERO = os.path.join(INTEGRATE_DIR, "assets", "hero")
DAILY_HERO = os.path.join(DAILY_DIR, "assets", "hero")

def enforce_binary_alpha(im):
    out = im.convert("RGBA")
    pix = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a < 128:
                pix[x, y] = (0, 0, 0, 0)
            else:
                pix[x, y] = (r, g, b, 255)
    return out

def save_all_targets(im, filename):
    clean = enforce_binary_alpha(im)
    for d in [INTEGRATE_HERO, DAILY_HERO, BRAIN_DIR]:
        os.makedirs(d, exist_ok=True)
        p = os.path.join(d, filename)
        clean.save(p)
    print(f"  [SAVED] {filename} -> ({clean.size[0]}x{clean.size[1]})")

def extract_git_asset(ref):
    raw = subprocess.check_output(["git", "-C", INTEGRATE_DIR, "show", ref])
    im = Image.open(io.BytesIO(raw))
    return enforce_binary_alpha(im)

def main():
    print("=================================================================")
    print("  BUILDING AUTHENTIC WEAPONS & HERO CONSISTENCY SUITE            ")
    print("=================================================================\n")

    # 1. EXTRACT AUTHENTIC WEAPON SPRITES (from commit e87eba08)
    print("1. Extracting authentic original weapon sprites...")
    orig_sg = extract_git_asset("e87eba0:assets/hero/hero_weapon_trench_shotgun.png")
    orig_rf = extract_git_asset("e87eba0:assets/hero/hero_weapon_plasma_rifle.png")
    orig_pi = extract_git_asset("e87eba0:assets/hero/hero_weapon_plasma_pistol.png")

    save_all_targets(orig_sg, "hero_weapon_trench_shotgun.png")
    save_all_targets(orig_rf, "hero_weapon_plasma_rifle.png")
    save_all_targets(orig_pi, "hero_weapon_plasma_pistol.png")

    # 2. STANDING ARMED SHEETS (hero_s0_stand_shotgun, rifle, pistol)
    print("\n2. Building authentic standing armed sheets (4 frames, 80x80, anchor [40, 76])...")
    idle_80 = Image.open(os.path.join(INTEGRATE_HERO, "hero_s0_idle_80.png"))
    
    scaled_sg = orig_sg.resize((28, 14), Image.Resampling.NEAREST)
    scaled_rf = orig_rf.resize((28, 14), Image.Resampling.NEAREST)
    scaled_pi = orig_pi.resize((28, 15), Image.Resampling.NEAREST)

    bobs = [0, -1, 0, 1]

    # Placements aligning muzzle tips with STAND_MUZZLE coordinates:
    # Shotgun: STAND_MUZZLE.shotgun = [56, 50] -> offset (31, 44)
    # Rifle:   STAND_MUZZLE.rifle = [56, 52]   -> offset (31, 46)
    # Pistol:  STAND_MUZZLE.pistol = [56, 47]  -> offset (35, 40)
    guns_stand = {
        "shotgun": (scaled_sg, 31, 44, (48, 51)),
        "rifle": (scaled_rf, 31, 46, (47, 52)),
        "pistol": (scaled_pi, 35, 40, (44, 48)),
    }

    for gname, (gun_img, gx, gy, hand_pos) in guns_stand.items():
        sheet = Image.new("RGBA", (320, 80), (0, 0, 0, 0))
        for f in range(4):
            frame = idle_80.crop((f * 80, 0, (f + 1) * 80, 80))
            bob = bobs[f]
            frame.paste(gun_img, (gx, gy + bob), gun_img)
            
            # Draw front hand gauntlet support in Seafoam Mint & glove outline
            fpix = frame.load()
            hx, hy = hand_pos[0], hand_pos[1] + bob
            fpix[hx, hy] = (124, 245, 208, 255)     # Seafoam Mint gauntlet
            fpix[hx + 1, hy] = (21, 19, 36, 255)    # Dark glove outline
            if gname in ("shotgun", "rifle"):
                fpix[hx, hy + 1] = (21, 19, 36, 255)
                fpix[hx - 1, hy] = (124, 245, 208, 255)
                
            sheet.paste(frame, (f * 80, 0))
        save_all_targets(sheet, f"hero_s0_stand_{gname}.png")

    # 3. 6-FRAME ARMED WALK CYCLES (hero_s0_walk_shotgun, rifle, pistol)
    print("\n3. Building 6-frame armed walk cycles (6 frames, 80x80, anchor [40, 72])...")
    walk_80 = Image.open(os.path.join(INTEGRATE_HERO, "hero_s0_walk_80.png"))
    walk_bobs = [0, 1, 0, 0, 1, 0]

    for gname, (gun_img, gx, gy, hand_pos) in guns_stand.items():
        wsheet = Image.new("RGBA", (480, 80), (0, 0, 0, 0))
        for f in range(6):
            frame = walk_80.crop((f * 80, 0, (f + 1) * 80, 80))
            bob = walk_bobs[f]
            frame.paste(gun_img, (gx, gy + bob), gun_img)
            
            fpix = frame.load()
            hx, hy = hand_pos[0], hand_pos[1] + bob
            fpix[hx, hy] = (124, 245, 208, 255)
            fpix[hx + 1, hy] = (21, 19, 36, 255)
            if gname in ("shotgun", "rifle"):
                fpix[hx, hy + 1] = (21, 19, 36, 255)
                fpix[hx - 1, hy] = (124, 245, 208, 255)
                
            wsheet.paste(frame, (f * 80, 0))
        save_all_targets(wsheet, f"hero_s0_walk_{gname}.png")

    # 4. HD MENU / BRIEFING POSES (160x160, anchor [80, 150])
    print("\n4. Building HD Menu / Briefing poses holding authentic weapons...")
    menu_sg_base = Image.open(os.path.join(INTEGRATE_HERO, "hero_menu_pose_shotgun.png"))
    menu_rf_base = Image.open(os.path.join(INTEGRATE_HERO, "hero_menu_pose_rifle.png"))
    menu_pi_base = Image.open(os.path.join(INTEGRATE_HERO, "hero_menu_pose_pistol.png"))

    hd_sg = orig_sg.resize((64, 32), Image.Resampling.NEAREST)
    hd_rf = orig_rf.resize((64, 32), Image.Resampling.NEAREST)
    hd_pi = orig_pi.resize((56, 30), Image.Resampling.NEAREST)

    # Shotgun Menu Pose: Clear old stubby gun and paste authentic Trench Shotgun
    comp_sg = menu_sg_base.copy()
    pix_sg = comp_sg.load()
    for y in range(90, 112):
        for x in range(92, 125):
            r, g, b, a = pix_sg[x, y]
            if a > 0 and (r < 60 and g < 60 and b < 70):
                pix_sg[x, y] = (0, 0, 0, 0)
    comp_sg.paste(hd_sg, (65, 80), hd_sg)
    # Mint armor gauntlet holding pump
    sg_hand_x, sg_hand_y = 100, 98
    for dx, dy in [(0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1)]:
        pix_sg[sg_hand_x + dx, sg_hand_y + dy] = (124, 245, 208, 255)
    for dx in range(3):
        pix_sg[sg_hand_x + dx, sg_hand_y + 2] = (21, 19, 36, 255)
    save_all_targets(comp_sg, "hero_menu_pose_shotgun.png")

    # Rifle Menu Pose: Paste authentic Plasma Rifle with cyan energy conduits
    comp_rf = menu_rf_base.copy()
    pix_rf = comp_rf.load()
    for y in range(90, 112):
        for x in range(92, 125):
            r, g, b, a = pix_rf[x, y]
            if a > 0 and (r < 60 and g < 60 and b < 70):
                pix_rf[x, y] = (0, 0, 0, 0)
    comp_rf.paste(hd_rf, (65, 80), hd_rf)
    rf_hand_x, rf_hand_y = 98, 98
    for dx, dy in [(0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1)]:
        pix_rf[rf_hand_x + dx, rf_hand_y + dy] = (124, 245, 208, 255)
    for dx in range(3):
        pix_rf[rf_hand_x + dx, rf_hand_y + 2] = (21, 19, 36, 255)
    save_all_targets(comp_rf, "hero_menu_pose_rifle.png")

    # Pistol Menu Pose: Paste authentic Plasma Pistol
    comp_pi = menu_pi_base.copy()
    pix_pi = comp_pi.load()
    for y in range(90, 112):
        for x in range(90, 120):
            r, g, b, a = pix_pi[x, y]
            if a > 0 and (r < 60 and g < 60 and b < 70):
                pix_pi[x, y] = (0, 0, 0, 0)
    comp_pi.paste(hd_pi, (70, 78), hd_pi)
    save_all_targets(comp_pi, "hero_menu_pose_pistol.png")

    print("\n=================================================================")
    print("  ALL 12 WEAPON & HERO ASSETS SUCCESSFULLY BUILT & SYNCED!       ")
    print("=================================================================")

if __name__ == "__main__":
    main()

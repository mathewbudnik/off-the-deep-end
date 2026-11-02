#!/usr/bin/env python3
"""
build_warden_showcase_image.py
Generates a comprehensive visual showcase image for the Warden key poses:
- Full color frame on deep floor tile (#15133A)
- Solid black silhouette (Silhouette Clarity test)
- Yellow hitbox overlay (r=34 units = 68 px radius ring centered at [80, 80])
- Hero Diver at true 1:1 scale next to the Warden for scale validation
"""

import os
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
REVIEW_DIR = os.path.join(REPO_ROOT, "assets", "boss_review", "warden")
HERO_IDLE = os.path.join(REPO_ROOT, "assets", "hero", "hero_s0_idle.png")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

FLOOR_COLOR = (21, 19, 58, 255) # #15133A
FLOOR_PLATE = (35, 32, 85, 255) # #232055
GRID_LINE   = (47, 43, 107, 255) # #2F2B6B
HITBOX_YEL  = (244, 224, 77, 255) # #F4E04D
TEXT_WHITE  = (244, 241, 232, 255)
TEXT_DIM    = (139, 130, 181, 255)
INK         = (7, 6, 15, 255)

def get_hero_sprite():
    if os.path.exists(HERO_IDLE):
        im = Image.open(HERO_IDLE)
        # Hero frame is 64x64, anchor [32, 48]
        frame = im.crop((0, 0, 64, 64))
        return frame
    return None

def make_floor_tile(w, h):
    tile = Image.new("RGBA", (w, h), FLOOR_COLOR)
    draw = ImageDraw.Draw(tile)
    # 32px grid lines
    for x in range(0, w, 32):
        draw.line([(x, 0), (x, h)], fill=GRID_LINE, width=1)
    for y in range(0, h, 32):
        draw.line([(0, y), (w, y)], fill=GRID_LINE, width=1)
    return tile

def make_silhouette(img):
    w, h = img.size
    sil = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for x in range(w):
        for y in range(h):
            p = img.getpixel((x, y))
            if p[3] == 255:
                sil.putpixel((x, y), INK)
    return sil

def make_hitbox_overlay(img, r=68, cx=80, cy=80):
    out = img.copy()
    draw = ImageDraw.Draw(out)
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=HITBOX_YEL, width=2)
    # Center crosshair
    draw.line([(cx - 4, cy), (cx + 4, cy)], fill=HITBOX_YEL, width=1)
    draw.line([(cx, cy - 4), (cx, cy + 4)], fill=HITBOX_YEL, width=1)
    return out

def build_showcase():
    hero = get_hero_sprite()

    sheets = [
        ("IDLE (Heavy Breathing)", [
            ("Anticipation (Rest)", "warden_idle_anticipation.png"),
            ("Action (Chest Peak)", "warden_idle_action.png"),
            ("Recovery (Exhale)", "warden_idle_recovery.png"),
        ]),
        ("MOVE (Hydraulic Stomp)", [
            ("Anticipation (Leg Coil)", "warden_move_anticipation.png"),
            ("Action (Crushing Stomp)", "warden_move_action.png"),
            ("Recovery (Rebound)", "warden_move_recovery.png"),
        ]),
        ("BRACE (Charge Tell Crouch)", [
            ("Anticipation (Coil Back)", "warden_brace_anticipation.png"),
            ("Action (Deep Crouch Scraping)", "warden_brace_action.png"),
            ("Recovery (Locked Charge Stance)", "warden_brace_recovery.png"),
        ]),
        ("CHARGE (Shoulder Ram Rush)", [
            ("Anticipation (Thruster Ignite)", "warden_charge_anticipation.png"),
            ("Action (Horizontal Ram Smear)", "warden_charge_action.png"),
            ("Recovery (Skid Brake)", "warden_charge_recovery.png"),
        ]),
        ("STUNNED (Armor Open / Exposed Core)", [
            ("Anticipation (Recoil)", "warden_stunned_anticipation.png"),
            ("Action (CHEST OPEN / Core Exposed)", "warden_stunned_action.png"),
            ("Recovery (Flickering Core)", "warden_stunned_recovery.png"),
        ]),
        ("POUND (Seismic Overhead Slam)", [
            ("Anticipation (Arms Overhead)", "warden_pound_anticipation.png"),
            ("Action (Downward Fist Impact)", "warden_pound_action.png"),
            ("Recovery (Fists Grounded)", "warden_pound_recovery.png"),
        ]),
        ("FX GROUND POUND (96x96 Debris)", [
            ("Anticipation (Crater Fracture)", "fx_ground_pound_anticipation.png"),
            ("Action (Rock Shrapnel Blast)", "fx_ground_pound_action.png"),
            ("Recovery (Dissipating Dust)", "fx_ground_pound_recovery.png"),
        ]),
    ]

    # Canvas layout:
    # 7 rows (one per sheet)
    # Each row has:
    # Header title
    # 3 columns for Key Poses (Anticipation, Action, Recovery)
    # Each column shows:
    # [True Color on Floor + Hero] | [Silhouette] | [Hitbox Check]
    # Let's arrange each pose card as:
    # Width: 160 px for color + 160 px for silhouette + 160 px for hitbox = 480 px per pose?
    # Or 160px for color with Hero side-by-side!
    # Let's make each pose box 180 px wide.
    # Col 1: Anticipation (Color + Hero)
    # Col 2: Action (Color + Hero)
    # Col 3: Recovery (Color + Hero)
    # Col 4: Action Silhouette
    # Col 5: Action Hitbox Ring Overlay

    card_w = 200
    card_h = 200
    row_h = 250
    header_w = 240
    total_w = header_w + card_w * 5 + 40
    total_h = len(sheets) * row_h + 120

    board = Image.new("RGBA", (total_w, total_h), (11, 10, 31, 255)) # #0B0A1F
    bdraw = ImageDraw.Draw(board)

    # Title Banner
    bdraw.rectangle([0, 0, total_w, 64], fill=(22, 20, 46, 255))
    bdraw.text((24, 18), "THE WARDEN (SENTINEL BOSS) - 2026-11-02 ART BRIEF KEY POSES REVIEW", fill=TEXT_WHITE)
    bdraw.text((24, 38), "160x160 Frame Size · 136px Body Width · 34-Unit Hitbox Fit · Hero Scale Reference · Floor Contrast Check", fill=TEXT_DIM)

    # Column Headers
    header_y = 74
    bdraw.text((header_w + 10, header_y), "ANTICIPATION (Tell)", fill=TEXT_WHITE)
    bdraw.text((header_w + card_w + 10, header_y), "ACTION (Peak)", fill=TEXT_WHITE)
    bdraw.text((header_w + card_w * 2 + 10, header_y), "RECOVERY (Settle)", fill=TEXT_WHITE)
    bdraw.text((header_w + card_w * 3 + 10, header_y), "ACTION SILHOUETTE", fill=TEXT_WHITE)
    bdraw.text((header_w + card_w * 4 + 10, header_y), "HITBOX RING FIT (r=34)", fill=TEXT_WHITE)

    for r_idx, (sheet_title, poses) in enumerate(sheets):
        ry = 100 + r_idx * row_h

        # Row separator line
        bdraw.line([(10, ry - 10), (total_w - 10, ry - 10)], fill=(42, 38, 80, 255), width=1)

        # Row Title
        bdraw.text((20, ry + 20), sheet_title, fill=TEXT_WHITE)

        # 3 Poses
        action_img = None
        for p_idx, (pose_label, filename) in enumerate(poses):
            cx = header_w + p_idx * card_w
            fpath = os.path.join(REVIEW_DIR, filename)
            if not os.path.exists(fpath):
                continue
            im = Image.open(fpath)
            if p_idx == 1:
                action_img = im.copy()

            # Render onto floor tile
            tile = make_floor_tile(160, 160)
            if im.size == (96, 96):
                # Center 96x96 inside 160x160
                tile.alpha_composite(im, (32, 32))
            else:
                tile.alpha_composite(im, (0, 0))

            # Composite Hero diver next to the Warden for scale validation!
            if hero and im.size == (160, 160):
                # Diver is 64x64, anchor at [32, 48]. Place diver at right edge (x: 120, y: 88)
                tile.alpha_composite(hero, (100, 88))

            board.paste(tile, (cx, ry + 10))
            bdraw.rectangle([cx, ry + 10, cx + 160, ry + 170], outline=(47, 43, 107, 255), width=1)
            bdraw.text((cx, ry + 176), pose_label[:24], fill=TEXT_DIM)

        # Column 4: Action Silhouette
        if action_img:
            sil_tile = make_floor_tile(160, 160)
            sil = make_silhouette(action_img)
            if action_img.size == (96, 96):
                sil_tile.alpha_composite(sil, (32, 32))
            else:
                sil_tile.alpha_composite(sil, (0, 0))
            cx = header_w + 3 * card_w
            board.paste(sil_tile, (cx, ry + 10))
            bdraw.rectangle([cx, ry + 10, cx + 160, ry + 170], outline=(47, 43, 107, 255), width=1)
            bdraw.text((cx, ry + 176), "Black-Fill Silhouette", fill=TEXT_DIM)

        # Column 5: Action Hitbox Ring
        if action_img:
            hit_tile = make_floor_tile(160, 160)
            if action_img.size == (96, 96):
                hit_tile.alpha_composite(action_img, (32, 32))
                hit = make_hitbox_overlay(hit_tile, r=40, cx=80, cy=80)
            else:
                hit_tile.alpha_composite(action_img, (0, 0))
                hit = make_hitbox_overlay(hit_tile, r=68, cx=80, cy=80)
            cx = header_w + 4 * card_w
            board.paste(hit, (cx, ry + 10))
            bdraw.rectangle([cx, ry + 10, cx + 160, ry + 170], outline=(47, 43, 107, 255), width=1)
            bdraw.text((cx, ry + 176), "Yellow Hitbox Ring (r=34)", fill=TEXT_DIM)

    # Save to boss_review
    out_file = os.path.join(REVIEW_DIR, "warden_key_poses_showcase.png")
    board.save(out_file)
    print("Saved review board:", out_file)

    # Save to artifacts for user inspection
    art_file = os.path.join(ARTIFACT_DIR, "warden_key_poses_showcase.png")
    board.save(art_file)
    print("Saved artifact:", art_file)

if __name__ == "__main__":
    build_showcase()

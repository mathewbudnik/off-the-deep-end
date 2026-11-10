#!/usr/bin/env python3
"""
tools/build_batch5_showcase.py
Generates visual review composite poster for Batch 5:
- 6 Item Icons (Toxic Drool, Barnacle Boots, Plague Pustule, Popped Rivets, Meltdown Core, Quake Boots)
- 6 Diver Hero Pieces
- 5 In-World VFX Sprites
"""

import os
import shutil
from PIL import Image, ImageDraw, ImageFont

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.join(SCRIPT_DIR, "..")
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
ARTIFACTS_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

BG_COLOR = (11, 10, 31, 255)      # #0B0A1F
CARD_BG  = (21, 19, 58, 255)      # #15133A
CARD_BRD = (47, 43, 107, 255)     # #2F2B6B
TEXT_HI  = (217, 255, 243, 255)    # #D9FFF3
TEXT_MID = (185, 164, 255, 255)    # #B9A4FF
TEXT_DIM = (120, 110, 150, 255)

W = 1000
H = 1120
out = Image.new("RGBA", (W, H), BG_COLOR)
d = ImageDraw.Draw(out)

# Title Banner
d.rectangle([20, 20, W - 20, 90], fill=CARD_BG, outline=CARD_BRD)
d.text((40, 32), "DAILY LAB — ITEM ART OVERHAUL: BATCH 5", fill=TEXT_HI)
d.text((40, 58), "Status Suite & Dash Shockwave | 32x32 Icons, Hero Pieces & In-World VFX", fill=TEXT_MID)

# Section 1: Item Icons (32x32 -> 3x 96px, 1x, Silhouette)
d.text((40, 105), "1. UPGRADED ITEM ICONS (3x Magnified, 1x Native & Solid Black Silhouette)", fill=TEXT_HI)

icons_data = [
    ("toxic-drool", "Toxic Drool", "Common / Radiation", "Pressurized ampoule leaking radioactive green goo"),
    ("barnacle-boots", "Barnacle Boots", "Rare / Rupture", "Reinforced combat boot encrusted with razor barnacles"),
    ("plague-pustule", "Plague Pustule", "Rare / Nanites", "Petri dish holding pulsating biohazard viral cyst"),
    ("popped-rivets", "Popped Rivets", "Rare / Kinetic", "Hull plate violently shearing 3 brass rivets"),
    ("meltdown-core", "Meltdown Core", "Prismatic / Radiation", "Supercritical control fuel rod venting green plasma"),
    ("quake-boots", "Quake Boots", "Rare / Kinetic Dash", "Hydraulic stomper boot crashing down (No danger yellow!)")
]

start_y = 135
card_w = 150
card_h = 240
gap_x = 10

for i, (iid, title, tier, desc) in enumerate(icons_data):
    cx = 35 + i * (card_w + gap_x)
    cy = start_y
    d.rectangle([cx, cy, cx + card_w, cy + card_h], fill=CARD_BG, outline=CARD_BRD)
    
    # Load icon
    p = os.path.join(ASSETS_DIR, "icons", f"icon_{iid}.png")
    if os.path.exists(p):
        im = Image.open(p).convert("RGBA")
        # 3x icon
        im3x = im.resize((72, 72), Image.NEAREST)
        out.alpha_composite(im3x, (cx + 12, cy + 12))
        
        # 1x native icon
        out.alpha_composite(im, (cx + 96, cy + 12))
        
        # Silhouette
        sil = Image.new("RGBA", im.size, (0, 0, 0, 0))
        spx = sil.load()
        ipx = im.load()
        for sy in range(im.height):
            for sx in range(im.width):
                if ipx[sx, sy][3] > 0:
                    spx[sx, sy] = (7, 6, 15, 255)
        sil3x = sil.resize((72, 72), Image.NEAREST)
        out.alpha_composite(sil3x, (cx + 12, cy + 96))
        
    # Text labels
    d.text((cx + 10, cy + 176), title[:15], fill=TEXT_HI)
    d.text((cx + 10, cy + 194), tier[:18], fill=TEXT_MID)
    d.text((cx + 10, cy + 212), "32x32 | Binary", fill=TEXT_DIM)

# Section 2: Diver Paper-Doll Hero Pieces (64x64 @ 2 frames, shown on diver)
d.text((40, 395), "2. DIVER PAPER-DOLL HERO PIECES (Visible Augment Attachments on Diver Body)", fill=TEXT_HI)

pieces_data = [
    ("piece_barnacle-boots.png", "Barnacle Boots", "Legs [32, 53]"),
    ("piece_quake-boots.png", "Quake Boots", "Legs [32, 53]"),
    ("piece_toxic-drool.png", "Toxic Drool", "Helmet [32, 18]"),
    ("piece_plague-pustule.png", "Plague Pustule", "Back [32, 30]"),
    ("piece_popped-rivets.png", "Popped Rivets", "ArmL [23, 33]"),
    ("piece_meltdown-core.png", "Meltdown Core", "Aura [32, 33]")
]

diver_idle_p = os.path.join(ASSETS_DIR, "hero", "hero_s0_idle.png")
diver_im = Image.open(diver_idle_p).convert("RGBA").crop((0, 0, 64, 64)) if os.path.exists(diver_idle_p) else None

p_start_y = 425
p_card_w = 150
p_card_h = 195

for i, (pfile, name, slot_desc) in enumerate(pieces_data):
    cx = 35 + i * (p_card_w + gap_x)
    cy = p_start_y
    d.rectangle([cx, cy, cx + p_card_w, cy + p_card_h], fill=CARD_BG, outline=CARD_BRD)
    
    # Render diver + piece composite
    comp = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    if diver_im:
        comp.alpha_composite(diver_im, (0, 0))
    
    piece_p = os.path.join(ASSETS_DIR, "hero", pfile)
    if os.path.exists(piece_p):
        pim = Image.open(piece_p).convert("RGBA").crop((0, 0, 64, 64))
        comp.alpha_composite(pim, (0, 0))
        
    comp2x = comp.resize((100, 100), Image.NEAREST)
    out.alpha_composite(comp2x, (cx + 25, cy + 12))
    
    d.text((cx + 10, cy + 122), name, fill=TEXT_HI)
    d.text((cx + 10, cy + 140), slot_desc, fill=TEXT_MID)
    d.text((cx + 10, cy + 158), "2 frames @ 4fps", fill=TEXT_DIM)

# Section 3: In-World VFX Sprites
d.text((40, 640), "3. IN-WORLD COMBAT VFX SPRITES (Grand Ground Slams, Scrapes, Explosions)", fill=TEXT_HI)

vfx_data = [
    ("fx/fx_quake_slam.png", "Quake Boots Ground Slam", "96x96, 6 frames @ 12 fps, anchor [48, 48]", 96, 6, 0.7),
    ("fx/fx_barnacle_scrape.png", "Barnacle Boots Rupture Scrape", "48x48, 4 frames @ 15 fps, anchor [24, 24]", 48, 4, 1.2),
    ("fx/fx_toxic_drool.png", "Toxic Drool Acid Splash", "48x48, 6 frames @ 10 fps, anchor [24, 24]", 48, 6, 1.2),
    ("fx/fx_plague_burst.png", "Plague Pustule Spore Burst", "48x48, 6 frames @ 12 fps, anchor [24, 24]", 48, 6, 1.2),
    ("fx/fx_popped_rivets.png", "Popped Rivets Shrapnel Blast", "48x48, 5 frames @ 16 fps, anchor [24, 24]", 48, 5, 1.2)
]

vfx_y = 670
for vfile, vtitle, vspec, fw, n_fr, scale in vfx_data:
    vp = os.path.join(ASSETS_DIR, vfile)
    d.rectangle([35, vfx_y, W - 35, vfx_y + 76], fill=CARD_BG, outline=CARD_BRD)
    d.text((45, vfx_y + 8), vtitle, fill=TEXT_HI)
    d.text((45, vfx_y + 26), vspec, fill=TEXT_MID)
    
    if os.path.exists(vp):
        vim = Image.open(vp).convert("RGBA")
        for f in range(n_fr):
            fcrop = vim.crop((f * fw, 0, (f + 1) * fw, vim.height))
            dw = int(fw * scale)
            dh = int(vim.height * scale)
            fres = fcrop.resize((dw, dh), Image.NEAREST)
            fx_pos = 360 + f * (dw + 10)
            fy_pos = vfx_y + 38 - dh // 2
            out.alpha_composite(fres, (fx_pos, max(vfx_y + 4, fy_pos)))
            
    vfx_y += 86

# Footer
d.text((40, H - 35), "Antigravity Pair Programming Agent | 100% Binary Alpha | Zero Anti-Aliasing Fringe | Dual-branch Deployment Ready", fill=TEXT_DIM)

preview_path = os.path.join(ASSETS_DIR, "item_review", "batch5_showcase.png")
out.save(preview_path)
print(f"Saved {preview_path}")

# Copy to artifacts directory
artifact_dest = os.path.join(ARTIFACTS_DIR, "batch5_showcase.png")
shutil.copyfile(preview_path, artifact_dest)
print(f"Copied to {artifact_dest}")

#!/usr/bin/env python3
"""
tools/deploy_all_item_icons.py
Automated pipeline to extract, validate, format and deploy all 45 item icons:
- Extracts from 3 generation sheets (Commons, Rares, Prismatics/Mythics)
- Cleans #FF00FF chroma background to pure binary alpha
- Scales to 32x32 native canvas with [16, 16] center anchor
- Updates assets/manifest.json with frameW:32, frameH:32
- Generates black-fill silhouettes and visual review posters
"""

import os
import sys
import json
import shutil
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ARTIFACTS_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"
ICONS_DIR = os.path.join(REPO_ROOT, "assets", "icons")
REVIEW_DIR = os.path.join(REPO_ROOT, "assets", "item_review")
MANIFEST_PATH = os.path.join(REPO_ROOT, "assets", "manifest.json")

os.makedirs(ICONS_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)

# Common Batch (3 rows x 4 cols, 10 items)
COMMON_ITEMS = [
    # (id, name, element, concept, r, c)
    ("beefcake-gland", "Beefcake Gland", "Shield", "Raw steak-pink gland inside clear bubble with orbiting pearls", 0, 0),
    ("fizzy-legs", "Fizzy Legs", "Kinetic", "Shaken metal soda can with frog legs, bursting foam", 0, 1),
    ("daisy-zapper", "Daisy Zapper", "Nanites", "Wilted brass mechanical daisy with violet electric arc", 0, 2),
    ("needle-nose", "Needle Nose", "Kinetic", "Surgical syringe nose-cone with glinting tip & trailing thread", 0, 3),
    
    ("boing-bullets", "Boing Bullets", "Kinetic", "Heavy tungsten dart on thick coiled steel spring", 1, 0),
    ("smoldering-spit", "Smoldering Spit", "Plasma", "Tarnished brass spittoon with molten orange spit & smoke", 1, 1),
    ("pocket-boom", "Pocket Boom", "Kinetic", "Frag grenade sticking out of torn white lab-coat pocket", 1, 2),
    ("skid-marks", "Skid Marks", "Plasma", "Worn boot sole with glowing orange smoldering tread", 1, 3),
    
    ("bloodlust-meter", "Bloodlust Meter", "Kinetic", "Cracked brass pressure dial with red needle pegged past max", 2, 0),
    ("desperado-dose", "Desperado Dose", "Kinetic", "Tactical injector pen with heart dose windows", 2, 1),
]

# Rare Batch (3 rows x 4 cols, 12 items)
RARE_ITEMS = [
    # (id, name, element, concept, r, c)
    ("prism-splitter", "Prism Splitter", "Cryo", "Cut crystal prism splitting dart into two Cryo-blue shards", 0, 0),
    ("frostbite-fang", "Frostbite Fang", "Cryo", "Curved predator fang of jagged ice with frost crystals", 0, 1),
    ("chain-gang-grin", "Chain Gang Grin", "Nanites", "Iron dentures linked by chain with crackling violet arc", 0, 2),
    ("overcharged-spleen", "Overcharged Spleen", "Kinetic", "Anatomical spleen with jumper cables clamped & sparking", 0, 3),
    
    ("cheetah-glands", "Cheetah Glands", "Kinetic", "Spotted gland wearing tiny red sneakers with speed lines", 1, 0),
    ("lucky-tooth", "Lucky Tooth", "Kinetic", "Gold-capped human molar on twine with 4-point glint", 1, 1),
    ("revenge-pinata", "Revenge Pinata", "Kinetic", "Cracked paper-mache lab-rat pinata spilling candy & shrapnel", 1, 2),
    ("fountain-fangs", "Fountain Fangs", "Kinetic", "Vampire fangs mounted in drinking fountain with red arc", 1, 3),
    
    ("mini-me-maker", "Mini-Me Maker", "Kinetic", "Tiny helmeted diver figure dispensing from gumball machine", 2, 0),
    ("quake-boots", "Quake Boots", "Kinetic", "Heavy hydraulic diving boot crashing down with ground cracks", 2, 1),
    ("veterans-itch", "Veteran's Itch", "Kinetic", "Tarnished bronze military medal pinned to scratched raw skin", 2, 2),
    ("glass-cannon-heart", "Glass Cannon Heart", "Kinetic", "Crystal glass heart with brass cannon barrel punched through", 2, 3),
]

# Prismatic & Mythic Batch (4 rows x 4 cols, 14 items)
PRISMATIC_MYTHIC_ITEMS = [
    # Prismatics
    ("bullet-hose-gland", "Bullet Hose Gland", "Prismatic", "Kinetic", "Gland wired to rotary 6-barrel minigun spewing casings", 0, 0),
    ("crit-cathedral", "Crit Cathedral", "Prismatic", "Kinetic", "Miniature gothic stone cathedral with crosshair rose window", 0, 1),
    ("wrecking-skull", "Wrecking Skull", "Prismatic", "Kinetic", "Creature skull on massive spiked iron wrecking ball chain", 0, 2),
    ("ricochet-rapture", "Ricochet Rapture", "Prismatic", "Kinetic", "Steel dart ricocheting zig-zag between angled mirrors", 0, 3),
    
    ("skewer-storm", "Skewer Storm", "Prismatic", "Kinetic", "Harpoon darts skewering through row of miniature kegs", 1, 0),
    ("volcano-burp", "Volcano Burp", "Prismatic", "Plasma", "Stomach organ shaped like basalt volcano with lava rim", 1, 1),
    ("phase-stomp", "Phase Stomp", "Prismatic", "Gravity", "Diving boot stamping through warping gravity space ring", 1, 2),
    ("level-up-lunacy", "Level-Up Lunacy", "Prismatic", "Kinetic", "Brain in specimen jar with rising neon green bar chart", 1, 3),
    
    ("kill-spree-fever", "Kill Spree Fever", "Prismatic", "Kinetic", "Thermometer bursting at top with erupting crimson mercury", 2, 0),
    ("last-gasp-glory", "Last Gasp Glory", "Prismatic", "Kinetic", "Shattered oxygen mask releasing final golden air bubble", 2, 1),
    
    # Mythics
    ("echo-of-violence", "Echo of Violence", "Mythic", "Kinetic", "Twin overlapping gauntlets punching with phantom after-image", 3, 0),
    ("midas-apocalypse", "Midas Apocalypse", "Mythic", "Kinetic", "Pure solid gold skull with molten gold drooling from jaw", 3, 1),
    ("shadow-legion", "Shadow Legion", "Mythic", "Gravity", "Void-black diver silhouette fanning out three shadow clones", 3, 2),
    ("immortal-meat-pact", "Immortal Meat Pact", "Mythic", "Kinetic", "Prime butcher steak slab branded with 3-heart wax seal", 3, 3),
]

def extract_and_deploy_batch(sheet_path, items, rows, cols, tier_label="Item"):
    if not os.path.exists(sheet_path):
        print(f"Error: Sheet path does not exist: {sheet_path}")
        return False
        
    sheet = Image.open(sheet_path).convert("RGB")
    sw, sh = sheet.size
    cw, ch = sw // cols, sh // rows
    print(f"\nProcessing {tier_label} from {sheet_path} ({sw}x{sh}, grid {rows}x{cols}, cell {cw}x{ch})...")
    
    with open(MANIFEST_PATH) as f:
        manifest = json.load(f)
        
    for item in items:
        if len(item) == 6:
            item_id, name, element, concept, r, c = item
            tier = tier_label
        else:
            item_id, name, tier, element, concept, r, c = item
            
        box = (c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)
        cell = sheet.crop(box).convert("RGBA")
        pix = cell.load()
        w, h = cell.size
        
        # Chroma key pure magenta (#FF00FF and surrounding anti-aliasing)
        for y in range(h):
            for x in range(w):
                red, grn, blu, a = pix[x, y]
                if (red > 175 and blu > 175 and grn < 85) or ((red + blu) > 340 and grn < 105):
                    pix[x, y] = (0, 0, 0, 0)
                    
        bbox = cell.getbbox()
        if not bbox:
            print(f"Warning: Cell {r},{c} ({item_id}) empty!")
            cropped = cell
        else:
            cropped = cell.crop(bbox)
            
        # Target size ~26px to comfortably fit 32x32 with padding
        cw_crop, ch_crop = cropped.size
        target_dim = 26
        scale = min(target_dim / cw_crop, target_dim / ch_crop)
        tw = max(1, int(round(cw_crop * scale)))
        th = max(1, int(round(ch_crop * scale)))
        
        scaled = cropped.resize((tw, th), Image.LANCZOS)
        spix = scaled.load()
        
        # Strict binary alpha (0 or 255)
        for y in range(th):
            for x in range(tw):
                red, grn, blu, a = spix[x, y]
                if a < 128:
                    spix[x, y] = (0, 0, 0, 0)
                else:
                    spix[x, y] = (red, grn, blu, 255)
                    
        canvas = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        ox = (32 - tw) // 2
        oy = (32 - th) // 2
        canvas.paste(scaled, (ox, oy), scaled)
        
        # Save production icon
        out_path = os.path.join(ICONS_DIR, f"icon_{item_id}.png")
        canvas.save(out_path)
        
        # Save black-fill silhouette
        sil = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        for y in range(32):
            for x in range(32):
                if canvas.getpixel((x, y))[3] > 0:
                    sil.putpixel((x, y), (7, 6, 15, 255))
        sil.save(os.path.join(REVIEW_DIR, f"icon_{item_id}_sil.png"))
        
        # Register in manifest
        key = f"icons/icon_{item_id}.png"
        manifest["sprites"][key] = {
            "file": f"icons/icon_{item_id}.png",
            "name": f"{name} Icon",
            "frameW": 32,
            "frameH": 32,
            "frames": 1,
            "anchor": [16, 16]
        }
        print(f"Deployed [{tier:9}] {item_id:18}: bounds {tw}x{th} -> {key}")
        
    with open(MANIFEST_PATH, "w") as f:
        json.dump(manifest, f, indent=2)
        
    return True

print("deploy_all_item_icons helper ready.")

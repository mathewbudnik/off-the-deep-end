#!/usr/bin/env python3
"""
build_complete_mythic_suite_showcase.py
Generates comprehensive visual showcase assets for all 7 Mythic Hero Equipment Pieces:
1. Bloodrush (aura)
2. Rewind Rift (legs)
3. Black Hole Burps (back)
4. Immortal Meat Pact (armL)
5. Echo of Violence (armL)
6. Midas Apocalypse (aura)
7. Shadow Legion (aura)
"""

import os
import shutil
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
HERO_DIR = os.path.join(REPO_ROOT, "assets", "hero")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

try:
    FONT_TITLE = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 20)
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

PIECE_DEFS = {
    "bloodrush": {"file": "piece_bloodrush.png", "slot": "aura", "anchor": (32, 33), "frames": 2, "fps": 6, "color": (255, 45, 85, 255)},
    "rewind-rift": {"file": "piece_rewind-rift.png", "slot": "legs", "anchor": (32, 53), "frames": 2, "fps": 4, "color": (255, 179, 107, 255)},
    "black-hole-burps": {"file": "piece_black-hole-burps.png", "slot": "back", "anchor": (26, 28), "frames": 4, "fps": 8, "color": (133, 38, 254, 255)},
    "immortal-meat-pact": {"file": "piece_immortal-meat-pact.png", "slot": "armL", "anchor": (23, 33), "frames": 4, "fps": 6, "color": (111, 90, 134, 255)},
    "echo-of-violence": {"file": "piece_echo-of-violence.png", "slot": "armL", "anchor": (23, 33), "frames": 4, "fps": 8, "color": (159, 232, 255, 255)},
    "midas-apocalypse": {"file": "piece_midas-apocalypse.png", "slot": "aura", "anchor": (32, 33), "frames": 4, "fps": 6, "color": (255, 224, 58, 255)},
    "shadow-legion": {"file": "piece_shadow-legion.png", "slot": "aura", "anchor": (32, 33), "frames": 4, "fps": 6, "color": (59, 45, 84, 255)}
}

SLOT_ORDER = ["back", "base", "legs", "armL", "aura", "armR", "helmet"]

def get_slots():
    slots_path = os.path.join(HERO_DIR, "hero_s0_idle_slots.png")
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

def composite_hero_loadout(active_pieces, hero_frame_idx=0, piece_frame_idx=0):
    fw = 64
    base_sheet = Image.open(os.path.join(HERO_DIR, "hero_s0_idle.png")).convert("RGBA")
    base_frame = base_sheet.crop((hero_frame_idx * fw, 0, (hero_frame_idx + 1) * fw, fw))
    slots = get_slots()[hero_frame_idx]

    canvas = Image.new("RGBA", (fw, fw), (0, 0, 0, 0))

    # Group pieces by slot and sort by SLOT_ORDER
    ordered_items = []
    for p_id in active_pieces:
        if p_id in PIECE_DEFS:
            d = PIECE_DEFS[p_id]
            ordered_items.append((d["slot"], p_id))

    # Sort items so they follow SLOT_ORDER
    ordered_items.sort(key=lambda x: SLOT_ORDER.index(x[0]))

    # Render pipeline
    # 1. Back pieces
    for slot, p_id in ordered_items:
        if slot == "back":
            draw_piece(canvas, p_id, slots, piece_frame_idx)

    # 2. Base diver
    canvas.alpha_composite(base_frame)

    # 3. Remaining pieces in SLOT_ORDER
    for slot, p_id in ordered_items:
        if slot != "back":
            draw_piece(canvas, p_id, slots, piece_frame_idx)

    return canvas

def draw_piece(canvas, p_id, slots, piece_frame_idx):
    fw = 64
    d = PIECE_DEFS[p_id]
    sh = Image.open(os.path.join(HERO_DIR, d["file"])).convert("RGBA")
    total_frames = sh.width // fw
    f = piece_frame_idx % total_frames
    p_frame = sh.crop((f * fw, 0, (f + 1) * fw, fw))

    slot_pos = slots.get(d["slot"], d["anchor"])
    dx = slot_pos[0] - d["anchor"][0]
    dy = slot_pos[1] - d["anchor"][1]

    layer = Image.new("RGBA", (fw, fw), (0, 0, 0, 0))
    layer.paste(p_frame, (dx, dy))
    canvas.alpha_composite(layer)

def main():
    os.makedirs(ARTIFACT_DIR, exist_ok=True)

    # 1. Export 3x crops for each piece individually
    for p_id, d in PIECE_DEFS.items():
        comp = composite_hero_loadout([p_id], hero_frame_idx=0, piece_frame_idx=0)
        comp_3x = comp.resize((64 * 3, 64 * 3), Image.NEAREST)
        out_crop = os.path.join(ARTIFACT_DIR, f"hero_{p_id.replace('-', '_')}_3x.png")
        comp_3x.save(out_crop)
        print(f"Saved {out_crop}")

    # 2. Build Iconic Thematic Loadouts
    loadouts = [
        ("the_boss", ["black-hole-burps", "immortal-meat-pact", "bloodrush", "rewind-rift"]),
        ("gilded_warlord", ["midas-apocalypse", "echo-of-violence", "rewind-rift"]),
        ("void_abyss", ["black-hole-burps", "shadow-legion", "rewind-rift"])
    ]
    for name, p_list in loadouts:
        c = composite_hero_loadout(p_list, hero_frame_idx=0, piece_frame_idx=0)
        c_3x = c.resize((64 * 3, 64 * 3), Image.NEAREST)
        out_loadout = os.path.join(ARTIFACT_DIR, f"loadout_{name}_3x.png")
        c_3x.save(out_loadout)
        print(f"Saved {out_loadout}")

    # 3. Master Showcase PNG (1300 x 950)
    W = 1300
    H = 960
    showcase = Image.new("RGBA", (W, H), FLOOR_COLOR)
    draw = ImageDraw.Draw(showcase)

    # Grid
    for y in range(0, H, 32): draw.line([(0, y), (W, y)], fill=GRID_LINE, width=1)
    for x in range(0, W, 32): draw.line([(x, 0), (x, H)], fill=GRID_LINE, width=1)

    # Header Card
    draw.rectangle([20, 20, W - 20, 85], fill=(14, 12, 38, 255), outline=INK, width=2)
    draw.text((36, 26), "COMPLETE MYTHIC HERO EQUIPMENT SUITE (ALL 7 MYTHIC PIECES)", fill=TEXT_TITLE, font=FONT_TITLE)
    draw.text((36, 52), "The Paper-Doll Mutation System: Full suite with authentic bone-marker attachments and multi-frame animation", fill=TEXT_SUB, font=FONT_SUB)

    # Section 1: The 7 Mythic Pieces Individually (Top 2 Rows)
    grid_items = list(PIECE_DEFS.items())
    for idx, (p_id, d) in enumerate(grid_items):
        row = idx // 4
        col = idx % 4
        bx = 36 + col * 310
        by = 100 + row * 260

        draw.rectangle([bx, by, bx + 295, by + 245], fill=(14, 12, 38, 230), outline=INK, width=1)
        name_clean = p_id.replace("-", " ").title()
        draw.text((bx + 12, by + 8), name_clean, fill=d["color"], font=FONT_SUB)
        draw.text((bx + 12, by + 26), f"Slot: {d['slot']} | {d['frames']}f @ {d['fps']}fps", fill=TEXT_SUB, font=FONT_SM)

        # Draw Composite (Frame 0 & Frame 1 side-by-side at 2x)
        c0 = composite_hero_loadout([p_id], 0, 0).resize((110, 110), Image.NEAREST)
        c1 = composite_hero_loadout([p_id], 1, 1).resize((110, 110), Image.NEAREST)
        draw.rectangle([bx + 12, by + 44, bx + 122, by + 154], fill=(21, 19, 58, 255), outline=GRID_LINE)
        draw.rectangle([bx + 132, by + 44, bx + 242, by + 154], fill=(21, 19, 58, 255), outline=GRID_LINE)
        showcase.paste(c0, (bx + 12, by + 44), c0)
        showcase.paste(c1, (bx + 132, by + 44), c1)
        draw.text((bx + 35, by + 158), "Pose A (Rest)", fill=TEXT_SUB, font=FONT_SM)
        draw.text((bx + 155, by + 158), "Pose B (Surge)", fill=TEXT_SUB, font=FONT_SM)

        # Isolated Sheet Preview at bottom
        sh = Image.open(os.path.join(HERO_DIR, d["file"])).convert("RGBA")
        scale_sh = 2 if d["frames"] == 2 else 1
        sh_resized = sh.resize((sh.width * scale_sh, sh.height * scale_sh), Image.NEAREST)
        draw.text((bx + 12, by + 175), "Isolated Sprite Sheet:", fill=GOLD, font=FONT_SM)
        showcase.paste(sh_resized, (bx + 12, by + 192), sh_resized)

    # Section 2: Bottom Row — Iconic Synergy Loadouts
    by_synergy = 640
    draw.rectangle([36, by_synergy, W - 36, by_synergy + 295], fill=(14, 12, 38, 240), outline=INK, width=2)
    draw.text((50, by_synergy + 12), "ICONIC MULTI-PIECE PAPER-DOLL LOADOUTS (In-Engine Layering Verification)", fill=TEXT_TITLE, font=FONT_SUB)

    synergy_cols = [
        ("The Endgame Abomination", ["black-hole-burps", "immortal-meat-pact", "bloodrush", "rewind-rift"], (255, 45, 85, 255),
         "Back: Singularity Flask\nArmL: Mutant Chitin Arm\nAura: Bloodrush Scythes\nLegs: Chrono-Anchor"),
        ("The Gilded Alchemist", ["midas-apocalypse", "echo-of-violence", "rewind-rift"], (255, 224, 58, 255),
         "Aura: Molten Gold Filigree\nArmL: Phantom Launcher\nLegs: Chrono-Anchor\nClean royal combatant"),
        ("The Void Wraith", ["black-hole-burps", "shadow-legion", "rewind-rift"], (159, 232, 255, 255),
         "Back: Singularity Flask\nAura: Obsidian Tendrils\nLegs: Chrono-Anchor\nTrailing darkness & mist")
    ]

    for si, (stitle, splist, scol, sdesc) in enumerate(synergy_cols):
        sx = 50 + si * 405
        sy = by_synergy + 38
        draw.rectangle([sx, sy, sx + 390, sy + 240], fill=(21, 19, 58, 200), outline=GRID_LINE)
        draw.text((sx + 14, sy + 10), stitle, fill=scol, font=FONT_SUB)

        comp_syn = composite_hero_loadout(splist, 0, 0).resize((160, 160), Image.NEAREST)
        draw.rectangle([sx + 14, sy + 32, sx + 174, sy + 192], fill=(14, 12, 38, 255), outline=INK)
        showcase.paste(comp_syn, (sx + 14, sy + 32), comp_syn)

        lines = sdesc.split("\n")
        ly = sy + 40
        for l in lines:
            draw.text((sx + 185, ly), l, fill=TEXT_TITLE if ":" in l else TEXT_SUB, font=FONT_SM)
            ly += 22

    out_master = os.path.join(ARTIFACT_DIR, "all_mythic_hero_pieces_showcase.png")
    showcase.save(out_master)
    print(f"Saved master showcase to {out_master}")

    # Copy all files into artifact directory for self-containment
    for p_id, d in PIECE_DEFS.items():
        shutil.copy(os.path.join(HERO_DIR, d["file"]), os.path.join(ARTIFACT_DIR, d["file"]))
    print("Copied all piece assets to artifact directory.")

if __name__ == "__main__":
    main()

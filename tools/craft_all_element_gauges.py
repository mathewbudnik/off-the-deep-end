#!/usr/bin/env python3
"""
tools/craft_all_element_gauges.py
Crafts and showcases:
1. All 6 elemental gauge icons matched directly to the DOSE dispensary badges:
   - PLASMA: DOSE Flame badge (ruby red-orange outer flames, hot glowing gold core)
   - CRYO: DOSE Snowflake badge (6-branch hexagonal ice crystal)
   - NANITES: DOSE Nanites badge (cyber-diamond circuit lattice with violet and cyan nodes)
   - RADIATION: DOSE Radiation badge (biohazard trefoil symbol)
   - GRAVITY: DOSE Gravity badge (pitch-black singularity core with cosmic cobalt-violet accretion ring)
   - KINETIC: Double-chevron ballistic tungsten armor-piercing mark
2. Side-by-side DOSE Dispensary Sockets (assets/dose/badges.png) <-> In-Game HUD Gauge Bezels
3. The Steampunk Pneumatic Heart Containers (brass collars, internal plunger rod, 4/5 HP)
4. Smoked Glass Translucent HUD Backing & Mint XP Conduit Tube
"""

import os
from PIL import Image, ImageDraw, ImageFont

OUTPUT_PATH = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/element_gauges_showcase.png"
DOSE_BADGES_PATH = "/Users/mathewbudnik/daily-lab/assets/dose/badges.png"

INK = (11, 10, 31, 255)            # #0B0A1F
TEAL_DEEP = (16, 22, 28, 255)      # Bulkhead plate
TEAL_DARK = (28, 46, 61, 255)
TEAL_MID  = (45, 72, 94, 255)
TEAL_HI   = (75, 110, 138, 255)

BRASS_HI  = (218, 175, 76, 255)    # #DAAF4C
BRASS_MID = (168, 118, 42, 255)
BRASS_DRK = (98, 62, 20, 255)
COPPER_HI = (220, 130, 80, 255)
COPPER_MID = (175, 85, 45, 255)
RUST_MID  = (108, 62, 34, 255)

MINT_LIQUID = (100, 240, 190, 255) # Mint XP liquid
MINT_HI     = (170, 255, 220, 255)

try:
    FONT_TITLE = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 22)
    FONT_HEAD  = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 15)
    FONT_MED   = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 13)
    FONT_STAT  = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 11)
except Exception:
    FONT_TITLE = FONT_HEAD = FONT_MED = FONT_STAT = ImageFont.load_default()

def draw_brass_gauge_slot(draw, x0, y0, w=112, h=44):
    """Draws a heavy industrial bolted aged-brass gauge bezel."""
    x1, y1 = x0 + w, y0 + h
    draw.rectangle([(x0 - 2, y0 - 2), (x1 + 2, y1 + 2)], fill=INK)
    draw.rectangle([(x0, y0), (x1, y1)], fill=BRASS_MID)
    draw.line([(x0, y0), (x1, y0)], fill=BRASS_HI, width=2)
    draw.line([(x0, y0), (x0, y1)], fill=BRASS_HI, width=2)
    draw.line([(x0, y1), (x1, y1)], fill=BRASS_DRK, width=2)
    draw.line([(x1, y0), (x1, y1)], fill=BRASS_DRK, width=2)
    # Recessed dark slot
    draw.rectangle([(x0 + 4, y0 + 4), (x1 - 4, y1 - 4)], fill=(12, 16, 20, 255), outline=INK)
    for sx, sy in [(x0 + 2, y0 + 2), (x1 - 3, y0 + 2), (x0 + 2, y1 - 3), (x1 - 3, y1 - 3)]:
        draw.point((sx, sy), fill=BRASS_HI)

def draw_kinetic_token(draw, x, y):
    """Draws Kinetic AP chevrons inside a circular metal token."""
    # Circular token backing
    draw.ellipse([(x, y), (x + 22, y + 22)], fill=(28, 38, 48, 255), outline=INK)
    draw.polygon([(x+5, y+5), (x+10, y+11), (x+5, y+17), (x+8, y+17), (x+13, y+11), (x+8, y+5)], fill=(175, 195, 215, 255), outline=INK)
    draw.polygon([(x+10, y+5), (x+15, y+11), (x+10, y+17), (x+13, y+17), (x+18, y+11), (x+13, y+5)], fill=(235, 245, 255, 255), outline=INK)

def draw_pneumatic_heart(draw, x, y, filled=True):
    """Draws a steampunk pneumatic heart container with brass fittings and internal piston plunger."""
    pts = [
        (x+12, y+5),
        (x+16, y+2), (x+21, y+3), (x+24, y+8), (x+23, y+14),
        (x+17, y+19), (x+12, y+24),
        (x+7, y+19), (x+1, y+14), (x+0, y+8), (x+3, y+3), (x+8, y+2),
    ]
    draw.polygon(pts, fill=INK)

    inner_pts = [
        (x+12, y+7),
        (x+15, y+4), (x+19, y+5), (x+22, y+9), (x+21, y+13),
        (x+16, y+18), (x+12, y+22),
        (x+8, y+18), (x+3, y+13), (x+2, y+9), (x+5, y+5), (x+9, y+4)
    ]

    if filled:
        # Pressurized crimson pneumatic fluid
        draw.polygon(inner_pts, fill=(215, 25, 40, 255))
        draw.polygon([(x+5, y+5), (x+9, y+4), (x+12, y+7), (x+15, y+4), (x+19, y+5), (x+18, y+8), (x+6, y+8)], fill=(255, 90, 90, 255))
        # Internal brass plunger & piston submerged in fluid
        draw.line([(x+12, y+5), (x+12, y+19)], fill=BRASS_MID, width=2)
        draw.rectangle([(x+9, y+10), (x+15, y+12)], fill=BRASS_HI, outline=INK)
        # Specular glass reflection
        draw.point((x+6, y+6), fill=(255, 255, 255, 255))
        draw.point((x+7, y+6), fill=(255, 255, 255, 255))
    else:
        # Depressurized / empty glass capsule
        draw.polygon(inner_pts, fill=(18, 26, 34, 220))
        # Bare internal mechanical plunger rod & piston (visible inside empty chamber)
        draw.line([(x+12, y+5), (x+12, y+20)], fill=(90, 100, 110, 255), width=2)
        draw.rectangle([(x+9, y+13), (x+15, y+15)], fill=(120, 135, 150, 255), outline=INK)
        # Glass reflections on empty chamber
        draw.point((x+5, y+6), fill=(160, 200, 220, 255))
        draw.point((x+19, y+6), fill=(100, 140, 160, 180))

    # Steampunk pneumatic hardware fittings:
    # 1. Top pneumatic intake valve collar with hex bolt
    draw.rectangle([(x+9, y+0), (x+15, y+4)], fill=BRASS_MID, outline=INK)
    draw.line([(x+10, y+1), (x+14, y+1)], fill=BRASS_HI)
    draw.point((x+12, y+2), fill=COPPER_HI)

    # 2. Side copper reinforcing brackets / pressure clamps
    draw.line([(x+0, y+10), (x+2, y+10)], fill=COPPER_MID)
    draw.line([(x+22, y+10), (x+24, y+10)], fill=COPPER_MID)

    # 3. Bottom pneumatic drain tip / pressure seal nozzle
    draw.rectangle([(x+10, y+23), (x+14, y+25)], fill=BRASS_DRK, outline=INK)
    draw.point((x+12, y+24), fill=BRASS_HI)

def main():
    W, H = 900, 750
    canvas = Image.new("RGBA", (W, H), (12, 16, 22, 255))
    draw = ImageDraw.Draw(canvas)

    # Load DOSE badges directly from assets/dose/badges.png
    dose_badges = None
    if os.path.exists(DOSE_BADGES_PATH):
        dose_badges = Image.open(DOSE_BADGES_PATH).convert("RGBA")

    # Sub-surface background grid & underwater pipes (to test HUD glass opacity)
    for x in range(0, W, 24):
        draw.line([(x, 0), (x, H)], fill=(18, 24, 32, 255))
    for y in range(0, H, 24):
        draw.line([(0, y), (W, y)], fill=(18, 24, 32, 255))
    
    # Rusted pipes running across background
    draw.rectangle([(0, 390), (W, 406)], fill=(32, 44, 48, 255), outline=(20, 28, 32, 255))
    draw.line([(0, 394), (W, 394)], fill=(45, 65, 72, 255))

    # Header
    draw.rectangle([(20, 16), (W - 20, 80)], fill=TEAL_DEEP, outline=TEAL_MID, width=2)
    draw.text((36, 26), "DAILY LAB // DOSE-CONSISTENT ELEMENT GAUGES SHOWCASE", fill=(244, 241, 232, 255), font=FONT_TITLE)
    draw.text((36, 54), "100% Shared Icon DNA with DOSE Dispensary Machine (assets/dose/badges.png)", fill=(184, 207, 200, 255), font=FONT_STAT)

    # SECTION 1: All 6 Elements Matched to DOSE
    elements_data = [
        {"id": "plasma",    "name": "PLASMA",    "desc": "Thermal Flame (DOSE Motifs)",      "frame_idx": 0, "col": (255, 138, 26, 255), "mult": "x1.8"},
        {"id": "cryo",      "name": "CRYO",      "desc": "Crystal Snowflake (DOSE Motifs)",  "frame_idx": 1, "col": (127, 230, 255, 255), "mult": "x1.4"},
        {"id": "nanites",   "name": "NANITES",   "desc": "Cyber Diamond Node (DOSE Motifs)", "frame_idx": 3, "col": (192, 107, 255, 255), "mult": "x1.0"},
        {"id": "radiation", "name": "RADIATION", "desc": "Biohazard Trefoil (DOSE Motifs)", "frame_idx": 2, "col": (168, 255, 62, 255),  "mult": "x2.0"},
        {"id": "gravity",   "name": "GRAVITY",   "desc": "Singularity Void (DOSE Motifs)",   "frame_idx": 4, "col": (77, 123, 255, 255),  "mult": "x1.5"},
        {"id": "kinetic",   "name": "KINETIC",   "desc": "Tungsten AP Chevrons (Ballistic)", "frame_idx": -1, "col": (224, 230, 237, 255), "mult": "x1.2"},
    ]

    card_w, card_h = 400, 72
    start_y = 96
    for idx, ed in enumerate(elements_data):
        col_idx = idx % 2
        row_idx = idx // 2
        cx = 36 + col_idx * (card_w + 28)
        cy = start_y + row_idx * (card_h + 12)

        # Container card
        draw.rectangle([(cx, cy), (cx + card_w, cy + card_h)], fill=(18, 24, 30, 255), outline=TEAL_DARK, width=2)
        
        # Heavy Brass Gauge Slot on Left
        gauge_x = cx + 12
        gauge_y = cy + (card_h - 44) // 2
        draw_brass_gauge_slot(draw, gauge_x, gauge_y, w=118, h=44)
        
        # Draw DOSE badge inside gauge slot
        if ed["frame_idx"] >= 0 and dose_badges:
            b_frame = dose_badges.crop((ed["frame_idx"] * 26, 0, (ed["frame_idx"] + 1) * 26, 26))
            # resize slightly to fit bezel neatly (22x22)
            b_scaled = b_frame.resize((22, 22), Image.NEAREST)
            canvas.paste(b_scaled, (gauge_x + 8, gauge_y + 11), b_scaled)
        else:
            draw_kinetic_token(draw, gauge_x + 8, gauge_y + 11)

        draw.text((gauge_x + 42, gauge_y + 13), ed["mult"], fill=ed["col"], font=FONT_HEAD)

        # Element Name & Description on Right
        draw.text((gauge_x + 130, cy + 14), ed["name"], fill=(244, 241, 232, 255), font=FONT_HEAD)
        draw.text((gauge_x + 130, cy + 38), ed["desc"], fill=(140, 165, 175, 255), font=FONT_STAT)

    # SECTION 2: Direct Visual Comparison (DOSE Machine Sockets <---> In-Game Combat HUD)
    demo_y = 370
    hud_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    hud_draw = ImageDraw.Draw(hud_layer)

    # Left Glass Panel: Vitals & Gauges
    p1_x, p1_y, p1_w, p1_h = 36, demo_y, 430, 190
    hud_draw.rectangle([(p1_x, p1_y), (p1_x + p1_w, p1_y + p1_h)], fill=(16, 26, 36, 175), outline=BRASS_MID, width=2)
    hud_draw.line([(p1_x, p1_y), (p1_x + p1_w, p1_y)], fill=BRASS_HI, width=1)
    hud_draw.line([(p1_x, p1_y), (p1_x, p1_y + p1_h)], fill=BRASS_HI, width=1)
    for bx, by in [(p1_x+3, p1_y+3), (p1_x+p1_w-5, p1_y+3), (p1_x+3, p1_y+p1_h-5), (p1_x+p1_w-5, p1_y+p1_h-5)]:
        hud_draw.point((bx, by), fill=BRASS_HI)

    canvas = Image.alpha_composite(canvas, hud_layer)
    draw = ImageDraw.Draw(canvas)

    draw.text((p1_x + 14, p1_y + 10), "IN-GAME HUD (Smoked Glass Cockpit Faceplate)", fill=BRASS_HI, font=FONT_STAT)

    # Row 1: Pneumatic Heart Containers (4 Full, 1 Empty)
    h_row_y = p1_y + 30
    for i in range(5):
        hx = p1_x + 16 + i * 28
        draw_pneumatic_heart(draw, hx, h_row_y, filled=(i < 4))
    draw.text((p1_x + 172, h_row_y + 4), "Pneumatic Heart Containers (4/5 HP)", fill=(244, 241, 232, 255), font=FONT_STAT)
    draw.text((p1_x + 172, h_row_y + 18), "Brass collars, internal plunger, empty glass", fill=(160, 185, 195, 255), font=FONT_STAT)

    # Row 2: LV 7 Badge & Mint Liquid XP Conduit
    lv_y = p1_y + 74
    draw.rectangle([(p1_x + 16, lv_y), (p1_x + 72, lv_y + 22)], fill=(28, 46, 61, 255), outline=MINT_LIQUID)
    draw.text((p1_x + 22, lv_y + 4), "LV 7", fill=MINT_HI, font=FONT_MED)
    conduit_x = p1_x + 82
    draw.rectangle([(conduit_x, lv_y + 4), (p1_x + 400, lv_y + 18)], fill=(12, 18, 22, 255), outline=(40, 70, 70, 255))
    fill_w = int((p1_x + 400 - conduit_x - 4) * 0.68)
    draw.rectangle([(conduit_x + 2, lv_y + 6), (conduit_x + 2 + fill_w, lv_y + 16)], fill=MINT_LIQUID)
    draw.line([(conduit_x + 2, lv_y + 7), (conduit_x + 2 + fill_w, lv_y + 7)], fill=MINT_HI)
    draw.text((p1_x + 290, lv_y - 12), "Mint Liquid XP Conduit", fill=MINT_LIQUID, font=FONT_STAT)

    # Row 3: 3 DOSE-Consistent Active Element Gauges
    slots_y = p1_y + 116
    for i, (elem_id, frame_i, col, mult) in enumerate([("plasma", 0, (255, 138, 26, 255), "x1.8"), ("nanites", 3, (192, 107, 255, 255), "x1.0"), ("cryo", 1, (127, 230, 255, 255), "x1.4")]):
        sx = p1_x + 16 + i * 102
        draw_brass_gauge_slot(draw, sx, slots_y, w=96, h=40)
        if dose_badges:
            b_frame = dose_badges.crop((frame_i * 26, 0, (frame_i + 1) * 26, 26))
            b_scaled = b_frame.resize((20, 20), Image.NEAREST)
            canvas.paste(b_scaled, (sx + 6, slots_y + 10), b_scaled)
        draw.text((sx + 36, slots_y + 11), mult, fill=col, font=FONT_MED)

    # Right Panel: DOSE Dispensary Machine Consistency Proof
    p2_x, p2_y, p2_w, p2_h = 490, demo_y, 374, 190
    draw.rectangle([(p2_x, p2_y), (p2_x + p2_w, p2_y + p2_h)], fill=TEAL_DEEP, outline=TEAL_MID, width=2)
    draw.text((p2_x + 16, p2_y + 12), "DOSE DISPENSARY BADGE ASSETS (assets/dose/)", fill=(240, 154, 79, 255), font=FONT_HEAD)
    draw.text((p2_x + 16, p2_y + 34), "The exact sprite frames used by DOSE machine sockets:", fill=(184, 207, 200, 255), font=FONT_STAT)

    if dose_badges:
        # Show all 5 DOSE badges scaled 2x in a row
        for i, name in enumerate(["PLAS", "CRYO", "RAD", "NANO", "GRAV"]):
            bx = p2_x + 18 + i * 68
            by = p2_y + 60
            b_frame = dose_badges.crop((i * 26, 0, (i + 1) * 26, 26))
            b_scaled = b_frame.resize((48, 48), Image.NEAREST)
            # Outline box
            draw.rectangle([(bx - 2, by - 2), (bx + 50, by + 50)], fill=(14, 18, 24, 255), outline=BRASS_MID)
            canvas.paste(b_scaled, (bx, by), b_scaled)
            draw.text((bx + 10, by + 56), name, fill=(244, 241, 232, 255), font=FONT_STAT)

    draw.text((p2_x + 16, p2_y + 148), "• Plasma: Teardrop flame with ruby/gold core", fill=(255, 138, 26, 255), font=FONT_STAT)
    draw.text((p2_x + 16, p2_y + 164), "• Nanites: Cyber-diamond circuit lattice (◇)", fill=(192, 107, 255, 255), font=FONT_STAT)

    # SECTION 3: Buildcraft Strategy (Triads with DOSE Badges)
    triad_y = 580
    draw.rectangle([(20, triad_y), (W - 20, triad_y + 150)], fill=(16, 22, 28, 255), outline=TEAL_MID, width=2)
    draw.text((36, triad_y + 12), "DOSE-CONSISTENT BUILDCRAFT TRIADS (3 Active Cap)", fill=(240, 154, 79, 255), font=FONT_HEAD)

    # Triad 1
    t1_x = 36
    draw.text((t1_x, triad_y + 36), "TRIAD 1: 'THERMAL SHOCK' (Plasma + Cryo + Kinetic)", fill=(255, 205, 50, 255), font=FONT_MED)
    for i, (elem_id, frame_i, col, mult) in enumerate([("plasma", 0, (255, 138, 26, 255), "x1.8"), ("cryo", 1, (127, 230, 255, 255), "x1.4"), ("kinetic", -1, (224, 230, 237, 255), "x1.2")]):
        bx = t1_x + i * 124
        by = triad_y + 58
        draw_brass_gauge_slot(draw, bx, by, w=112, h=40)
        if frame_i >= 0 and dose_badges:
            b_frame = dose_badges.crop((frame_i * 26, 0, (frame_i + 1) * 26, 26))
            b_scaled = b_frame.resize((20, 20), Image.NEAREST)
            canvas.paste(b_scaled, (bx + 8, by + 10), b_scaled)
        else:
            draw_kinetic_token(draw, bx + 8, by + 10)
        draw.text((bx + 40, by + 11), mult, fill=col, font=FONT_MED)
    draw.text((t1_x, triad_y + 108), "• Shatters frozen targets with 2.5x kinetic bursts.", fill=(140, 185, 175, 255), font=FONT_STAT)

    # Triad 2
    t2_x = 460
    draw.text((t2_x, triad_y + 36), "TRIAD 2: 'VOID CORROSION' (Nanites + Radiation + Gravity)", fill=(192, 107, 255, 255), font=FONT_MED)
    for i, (elem_id, frame_i, col, mult) in enumerate([("nanites", 3, (192, 107, 255, 255), "x1.0"), ("radiation", 2, (168, 255, 62, 255), "x2.0"), ("gravity", 4, (77, 123, 255, 255), "x1.5")]):
        bx = t2_x + i * 124
        by = triad_y + 58
        draw_brass_gauge_slot(draw, bx, by, w=112, h=40)
        if dose_badges:
            b_frame = dose_badges.crop((frame_i * 26, 0, (frame_i + 1) * 26, 26))
            b_scaled = b_frame.resize((20, 20), Image.NEAREST)
            canvas.paste(b_scaled, (bx + 8, by + 10), b_scaled)
        draw.text((bx + 40, by + 11), mult, fill=col, font=FONT_MED)
    draw.text((t2_x, triad_y + 108), "• Pulls swarms into singularity void while melting plating with acid.", fill=(140, 185, 175, 255), font=FONT_STAT)

    canvas.save(OUTPUT_PATH, "PNG")
    print(f"DOSE-consistent showcase saved to: {OUTPUT_PATH}")

if __name__ == "__main__":
    main()

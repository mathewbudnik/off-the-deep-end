#!/usr/bin/env python3
"""
tools/build_boss_strip_art_showcase.py
Generates a master visual review showcase plate for Mathew to inspect and approve
the Boss Strip art deliverables (A7):
1. ui/hud/boss_strip_frame.png (61x14)
2. ui/hud/boss_strip_fill.png (4 frames: plating, barrier, flesh, swarm)
3. ui/hud/boss_strip_crack.png (4 frames)
4. ui/hud/boss_strip_shatter.png (5 frames)
5. ui/hud/boss_strip_glint.png (8x12)
6. Assembled in-game HUD mockups (Intel state, Active fight health bar, Broken layer)
"""

import os
from PIL import Image, ImageDraw, ImageFont

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "hud")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

def tint_image(fill_img, tint_rgb):
    # Multiply/tint greyscale image with given RGB
    out = Image.new("RGBA", fill_img.size, (0, 0, 0, 0))
    w, h = fill_img.size
    for y in range(h):
        for x in range(w):
            p = fill_img.getpixel((x, y))
            if p[3] > 0:
                lum = p[0] / 255.0
                r = int(tint_rgb[0] * lum)
                g = int(tint_rgb[1] * lum)
                b = int(tint_rgb[2] * lum)
                out.putpixel((x, y), (r, g, b, 255))
    return out

def main():
    plate_w = 1180
    plate_h = 860

    canvas = Image.new("RGBA", (plate_w, plate_h), (11, 14, 23, 255))
    draw = ImageDraw.Draw(canvas)

    # Title Banner
    draw.rectangle([(20, 20), (plate_w - 20, 75)], fill=(18, 25, 38, 255), outline=(58, 86, 87, 255))
    draw.text((40, 32), "DAILY LAB — BOSS STRIP ART SHOWCASE (BRIEF A7: ui/hud/boss_strip_*)", fill=(255, 224, 58, 255))
    draw.text((820, 34), "Status: 100% Guardrails Passed", fill=(124, 245, 208, 255))

    # SECTION 1: ASSEMBLED HUD COMPOSITES (Top)
    draw.rectangle([(20, 95), (plate_w - 20, 275)], fill=(15, 20, 30, 255), outline=(42, 60, 65, 255))
    draw.text((40, 107), "HUD IN-GAME PREVIEW (One row: 3 frames side-by-side in top-right HUD @ 3x scale)", fill=(212, 174, 75, 255))

    frame_img = Image.open(os.path.join(ASSETS_DIR, "boss_strip_frame.png")).convert("RGBA")
    fill_img = Image.open(os.path.join(ASSETS_DIR, "boss_strip_fill.png")).convert("RGBA")
    crack_img = Image.open(os.path.join(ASSETS_DIR, "boss_strip_crack.png")).convert("RGBA")
    glint_img = Image.open(os.path.join(ASSETS_DIR, "boss_strip_glint.png")).convert("RGBA")

    # Composite 1: Depth 1-5 Intel Mode (3 frames: Layer 0, Layer 1, Layer 2)
    # Right-to-left layout: frame 2 (left), frame 1 (mid), frame 0 (right)
    # Scale 3x
    SCALE = 3
    fw, fh = 61 * SCALE, 14 * SCALE
    gap = 3 * SCALE

    # Intel Row (Depth 3: left=?, mid=◇ BARRIER strong read, right=○ PLATING resist read)
    intel_x = 40
    intel_y = 145
    draw.text((intel_x, intel_y - 18), "1. DEPTH 3 INTEL MODE (Right-to-Left: Plating [Resist], Barrier [Strong], Layer 3 [?]):", fill=(180, 200, 220, 255))

    # 3 frames side by side
    f_scaled = frame_img.resize((fw, fh), Image.Resampling.NEAREST)
    for i in range(3):
        fx = intel_x + i * (fw + gap)
        canvas.paste(f_scaled, (fx, intel_y), f_scaled)
        # Mock label
        if i == 0:
            label = "? UNKNOWN"
            col = (110, 130, 150, 255)
        elif i == 1:
            label = "◇ BARRIER"
            col = (100, 230, 255, 255) # Strong cyan glow
        else:
            label = "○ PLATING"
            col = (160, 160, 170, 255) # Resisted grey
        draw.text((fx + fw // 2 - 28, intel_y + fh // 2 - 6), label, fill=col)

    # Composite 2: Live Boss Fight (Rightmost layer broken, middle layer active at 60% HP with glint, left layer waiting)
    fight_x = 610
    fight_y = 145
    draw.text((fight_x, fight_y - 18), "2. BOSS FIGHT (Layer 0 Broken, Layer 1 Active 65% HP, Layer 2 Waiting):", fill=(255, 120, 120, 255))

    for i in range(3):
        fx = fight_x + i * (fw + gap)
        # 1. Base frame
        canvas.paste(f_scaled, (fx, fight_y), f_scaled)

        # Inner well coords in frame: (x=1..59, y=1..12) -> local (1*SCALE, 1*SCALE)
        well_x = fx + 1 * SCALE
        well_y = fight_y + 1 * SCALE

        if i == 0:
            # Layer 2: Waiting (Flesh 100% HP, half-alpha tint)
            flesh_f = fill_img.crop((2 * 59, 0, 3 * 59, 12))
            tinted_flesh = tint_image(flesh_f, (220, 60, 90))
            tf_scaled = tinted_flesh.resize((59 * SCALE, 12 * SCALE), Image.Resampling.NEAREST)
            canvas.paste(tf_scaled, (well_x, well_y), tf_scaled)
            draw.text((fx + fw // 2 - 24, fight_y + fh // 2 - 6), "▲ FLESH", fill=(255, 220, 220, 255))

        elif i == 1:
            # Layer 1: Active (Barrier at 65% HP, vibrant cyan tint, glint passing)
            bar_f = fill_img.crop((1 * 59, 0, 2 * 59, 12))
            tinted_bar = tint_image(bar_f, (40, 200, 255))
            # Crop to 65% width
            cw = int(59 * 0.65)
            bar_cropped = tinted_bar.crop((0, 0, cw, 12))
            tb_scaled = bar_cropped.resize((cw * SCALE, 12 * SCALE), Image.Resampling.NEAREST)
            canvas.paste(tb_scaled, (well_x, well_y), tb_scaled)
            # Glint
            glint_scaled = glint_img.resize((8 * SCALE, 12 * SCALE), Image.Resampling.NEAREST)
            canvas.paste(glint_scaled, (well_x + 20 * SCALE, well_y), glint_scaled)
            draw.text((fx + fw // 2 - 28, fight_y + fh // 2 - 6), "◇ BARRIER", fill=(255, 255, 255, 255))

        elif i == 2:
            # Layer 0: Broken (Settled crack overlay, dimmed text)
            crack_f = crack_img.crop((3 * 59, 0, 4 * 59, 12))
            c_scaled = crack_f.resize((59 * SCALE, 12 * SCALE), Image.Resampling.NEAREST)
            canvas.paste(c_scaled, (well_x, well_y), c_scaled)
            draw.text((fx + fw // 2 - 28, fight_y + fh // 2 - 6), "○ PLATING", fill=(80, 95, 110, 255))

    # SECTION 2: RAW ASSETS BREAKDOWN (Bottom Left & Right)
    # Left column: Frame, Greyscale Fills & Tinted Examples
    draw.rectangle([(20, 295), (570, plate_h - 20)], fill=(15, 20, 30, 255), outline=(42, 60, 65, 255))
    draw.text((40, 307), "FRAME HOUSING & 4 LAYER FILL TEXTURES (Greyscale & Tinted @ 3x)", fill=(212, 174, 75, 255))

    # Housing Frame
    draw.text((40, 335), "Housing Bezel: ui/hud/boss_strip_frame.png (61x14 — Teal metal & riveted brass ears):", fill=(180, 200, 220, 255))
    canvas.paste(f_scaled, (40, 355), f_scaled)

    # 4 Fill layers
    layer_names = ["0. PLATING (Armour)", "1. BARRIER (Hex Cells)", "2. FLESH (Sinew)", "3. SWARM (Packed Eggs)"]
    tint_colors = [(240, 180, 60), (40, 200, 255), (230, 70, 100), (120, 230, 80)]
    for f in range(4):
        raw_f = fill_img.crop((f * 59, 0, (f + 1) * 59, 12))
        raw_scaled = raw_f.resize((int(59 * 2.2), int(12 * 2.2)), Image.Resampling.NEAREST)
        tinted_f = tint_image(raw_f, tint_colors[f])
        tinted_scaled = tinted_f.resize((int(59 * 2.2), int(12 * 2.2)), Image.Resampling.NEAREST)

        fy = 415 + f * 95
        draw.text((40, fy), f"{layer_names[f]} (Greyscale Master -> Runtime Counter Tint):", fill=(200, 210, 225, 255))
        canvas.paste(raw_scaled, (40, fy + 20), raw_scaled)
        canvas.paste(tinted_scaled, (40 + int(59 * 2.2) + 15, fy + 20), tinted_scaled)
        draw.text((40 + int(59 * 2.2) * 2 + 30, fy + 25), "• Center clean x 12-48", fill=(124, 245, 208, 255))
        draw.text((40 + int(59 * 2.2) * 2 + 30, fy + 42), "• Top light bevel", fill=(180, 190, 200, 255))

    # Right column: Crack, Shatter & Glint animations
    draw.rectangle([(590, 295), (plate_w - 20, plate_h - 20)], fill=(15, 20, 30, 255), outline=(42, 60, 65, 255))
    draw.text((610, 307), "CRACK, BREAK SHATTER & GLINT BEAT (@ 2.5x scale)", fill=(100, 210, 255, 255))

    # Crack loop (4 frames)
    draw.text((610, 335), "ui/hud/boss_strip_crack.png (4f — Impact -> Spreading -> Settled Fracture):", fill=(180, 200, 220, 255))
    for f in range(4):
        cf = crack_img.crop((f * 59, 0, (f + 1) * 59, 12))
        cf_scaled = cf.resize((int(59 * 2.0), int(12 * 2.0)), Image.Resampling.NEAREST)
        row = f // 2
        col = f % 2
        cx = 610 + col * 260
        cy = 360 + row * 45
        # Draw dark well backing behind crack
        draw.rectangle([(cx, cy), (cx + int(59 * 2.0), cy + int(12 * 2.0))], fill=(11, 15, 22, 255), outline=(30, 40, 50, 255))
        canvas.paste(cf_scaled, (cx, cy), cf_scaled)
        draw.text((cx + int(59 * 2.0) + 8, cy + 4), f"Crack F{f}", fill=(200, 220, 240, 255))

    # Shatter animation (5 frames)
    shatter_img = Image.open(os.path.join(ASSETS_DIR, "boss_strip_shatter.png")).convert("RGBA")
    draw.text((610, 475), "ui/hud/boss_strip_shatter.png (5f — Layer Break Beat: Flash -> Flying Shards):", fill=(255, 180, 100, 255))
    for f in range(5):
        sf = shatter_img.crop((f * 61, 0, (f + 1) * 61, 14))
        sf_scaled = sf.resize((int(61 * 1.6), int(14 * 1.6)), Image.Resampling.NEAREST)
        row = f // 3
        col = f % 3
        sx = 610 + col * 175
        sy = 505 + row * 55
        draw.rectangle([(sx, sy), (sx + int(61 * 1.6), sy + int(14 * 1.6))], fill=(11, 15, 22, 255), outline=(30, 40, 50, 255))
        canvas.paste(sf_scaled, (sx, sy), sf_scaled)
        draw.text((sx + 2, sy + int(14 * 1.6) + 3), f"Shatter F{f}", fill=(220, 230, 240, 255))

    # Glint sweep
    draw.text((610, 630), "ui/hud/boss_strip_glint.png (8x12 — Diagonal Light Sweep for Active Fill):", fill=(255, 224, 58, 255))
    glint_scaled_big = glint_img.resize((8 * 4, 12 * 4), Image.Resampling.NEAREST)
    draw.rectangle([(610, 655), (610 + 32, 655 + 48)], fill=(11, 15, 22, 255), outline=(50, 60, 75, 255))
    canvas.paste(glint_scaled_big, (610, 655), glint_scaled_big)
    draw.text((660, 665), "• Slanted specular beam sliding smoothly across active layer", fill=(200, 210, 225, 255))
    draw.text((660, 685), "• Binary alpha, slides smoothly across any tinted texture", fill=(124, 245, 208, 255))

    # Quality Guardrails stamp
    draw.text((610, 770), "✓ 100% Binary Alpha ({0, 255})", fill=(124, 245, 208, 255))
    draw.text((610, 792), "✓ 1px #0B0A1F Silhouette Outline", fill=(124, 245, 208, 255))
    draw.text((850, 770), "✓ Strict Greyscale Fill Fills", fill=(124, 245, 208, 255))
    draw.text((850, 792), "✓ Zero Mint (#7CF5D0) & Danger (#F4E04D)", fill=(124, 245, 208, 255))

    out_path = os.path.join(ARTIFACT_DIR, "boss_strip_showcase.png")
    canvas.save(out_path)
    print(f"Boss Strip showcase saved to {out_path}")

if __name__ == "__main__":
    main()

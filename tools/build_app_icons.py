#!/usr/bin/env python3
"""
tools/build_app_icons.py
Processes and exports the new official Daily Lab App Icon Suite (Screens Audit G3):
- assets/ui/app-icon-1024.png (1024x1024 Master)
- assets/ui/app-icon-512.png (512x512 PWA Store / Splash)
- assets/ui/app-icon-192.png (192x192 Android / PWA standard)
- assets/ui/app-icon-180.png (180x180 iOS Apple Touch Icon)

Features:
- Solid edge-to-edge square framing (zero white corners or pre-baked squircle clipping)
- High-contrast 16-bit arcade pixel art
- Strict guardrails: 0 prohibited colors (#7CF5D0, #F4E04D)
- Generates a showcase preview with simulated iOS home screen squircle rendering
"""

import os
from PIL import Image, ImageFilter, ImageDraw, ImageFont

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
RAW_SRC = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/daily_lab_app_icon_1795045971551.jpg"
UI_DIR = os.path.join(PROJECT_DIR, "assets", "ui")
SHOWCASE_OUT = os.path.join(PROJECT_DIR, "app_icon_showcase.png")

PROHIBITED = {
    (124, 245, 208): "#7CF5D0 (mint)",
    (244, 224, 77):  "#F4E04D (danger yellow)",
}

def verify_no_prohibited(img, label):
    data = img.convert("RGB").getdata()
    found = [p for p in data if p in PROHIBITED]
    if found:
        raise ValueError(f"Prohibited color found in {label}: {len(found)} pixels!")
    print(f"PASS: {label} has 0 prohibited colors.")

def main():
    print("==========================================")
    print("    DAILY LAB APP ICON PIPELINE (G3)      ")
    print("==========================================")

    if not os.path.exists(RAW_SRC):
        raise FileNotFoundError(f"Source image not found: {RAW_SRC}")

    raw_img = Image.open(RAW_SRC).convert("RGB")
    
    # 1. First eliminate the white outer corners by radial nearest-neighbor extrapolation
    w, h = raw_img.size
    px = raw_img.load()

    def is_white(r, g, b):
        return r > 235 and g > 235 and b > 235

    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if is_white(r, g, b):
                cx, cy = w / 2.0, h / 2.0
                dx, dy = cx - x, cy - y
                dist = (dx*dx + dy*dy) ** 0.5
                ux, uy = dx / dist, dy / dist
                found = False
                for step in range(1, 160):
                    nx = int(round(x + step * ux))
                    ny = int(round(y + step * uy))
                    if 0 <= nx < w and 0 <= ny < h:
                        nr, ng, nb = px[nx, ny]
                        if not is_white(nr, ng, nb):
                            deep_x = int(round(x + (step + 2) * ux))
                            deep_y = int(round(y + (step + 2) * uy))
                            if 0 <= deep_x < w and 0 <= deep_y < h and not is_white(*px[deep_x, deep_y]):
                                px[x, y] = px[deep_x, deep_y]
                            else:
                                px[x, y] = (nr, ng, nb)
                            found = True
                            break
                if not found:
                    px[x, y] = (11, 10, 22)

    # 2. Crop symmetrically by 48px to frame the heavy bolted bulkhead edge-to-edge
    crop_margin = 48
    cropped = raw_img.crop((crop_margin, crop_margin, w - crop_margin, h - crop_margin))

    # 3. Master 1024x1024 icon
    master_1024 = cropped.resize((1024, 1024), Image.Resampling.LANCZOS)
    verify_no_prohibited(master_1024, "1024x1024 Master")
    p1024 = os.path.join(UI_DIR, "app-icon-1024.png")
    master_1024.save(p1024, "PNG")
    print(f"Exported: {p1024} (1024x1024)")

    # 4. 512x512 PWA Store / Splash
    icon_512 = master_1024.resize((512, 512), Image.Resampling.LANCZOS)
    verify_no_prohibited(icon_512, "512x512 PWA")
    p512 = os.path.join(UI_DIR, "app-icon-512.png")
    icon_512.save(p512, "PNG")
    print(f"Exported: {p512} (512x512)")

    # 5. 192x192 Android / PWA standard
    icon_192 = master_1024.resize((192, 192), Image.Resampling.LANCZOS)
    verify_no_prohibited(icon_192, "192x192 Android")
    p192 = os.path.join(UI_DIR, "app-icon-192.png")
    icon_192.save(p192, "PNG")
    print(f"Exported: {p192} (192x192)")

    # 6. 180x180 iOS Apple Touch Icon
    icon_180 = master_1024.resize((180, 180), Image.Resampling.LANCZOS)
    verify_no_prohibited(icon_180, "180x180 iOS")
    p180 = os.path.join(UI_DIR, "app-icon-180.png")
    icon_180.save(p180, "PNG")
    print(f"Exported: {p180} (180x180)")

    # 7. Generate Comprehensive Visual Showcase
    build_showcase(master_1024, icon_512, icon_180)

def create_ios_squircle_mask(size, radius_ratio=0.225):
    """Generates an authentic iOS rounded squircle alpha mask."""
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    r = int(size * radius_ratio)
    draw.rounded_rectangle([(0, 0), (size - 1, size - 1)], radius=r, fill=255)
    return mask

def build_showcase(master, icon512, icon180):
    W, H = 1000, 700
    canvas = Image.new("RGBA", (W, H), (11, 10, 22, 255))
    draw = ImageDraw.Draw(canvas)

    # Fonts
    try:
        font_title = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 22)
        font_head  = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 16)
        font_sub   = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 13)
        font_stat  = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 11)
    except Exception:
        font_title = font_head = font_sub = font_stat = ImageFont.load_default()

    # Background grid
    for x in range(0, W, 25):
        draw.line([(x, 0), (x, H)], fill=(18, 17, 32, 255))
    for y in range(0, H, 25):
        draw.line([(0, y), (W, y)], fill=(18, 17, 32, 255))

    # Header
    draw.rectangle([(24, 16), (W - 24, 82)], fill=(16, 22, 30, 255), outline=(58, 74, 82, 255), width=2)
    draw.text((40, 26), "DAILY LAB // OFFICIAL APP ICON OVERHAUL (G3)", fill=(244, 241, 232, 255), font=font_title)
    draw.text((40, 54), "16-Bit Neo-Retro Arcade Porthole Diver & Abyssal Strain Suite (1024 / 512 / 192 / 180)", fill=(184, 207, 200, 255), font=font_sub)

    # Left Column: Master Icon Preview (460x460)
    master_preview = master.resize((460, 460), Image.Resampling.LANCZOS)
    draw.rectangle([(38, 108), (502, 572)], fill=(7, 6, 15, 255), outline=(46, 127, 184, 255), width=2)
    canvas.paste(master_preview, (40, 110))
    draw.text((40, 584), "MASTER ARTWORK (1024x1024 Square Edge-to-Edge)", fill=(244, 241, 232, 255), font=font_head)
    draw.text((40, 606), "• Containment Diver with Glowing Amber/Crimson Tactical HUD Visor", fill=(184, 207, 200, 255), font=font_stat)
    draw.text((40, 624), "• Abyssal Mutant Leviathan Lurking in Oceanic Depth with Bioluminescent Eyes", fill=(184, 207, 200, 255), font=font_stat)
    draw.text((40, 642), "• Heavy Riveted Submarine Porthole with Industrial Hazard Chevrons & Hex Bolts", fill=(184, 207, 200, 255), font=font_stat)

    # Right Column: Multi-Scale Mobile & PWA Test Suite
    # 1. iOS Home Screen Simulation (180x180 with squircle mask)
    sq_size = 180
    sq_mask = create_ios_squircle_mask(sq_size)
    ios_icon = icon180.copy()
    
    # iOS preview card
    card_x, card_y = 540, 108
    draw.rectangle([(card_x, card_y), (W - 38, card_y + 240)], fill=(16, 22, 28, 255), outline=(58, 74, 82, 255), width=2)
    draw.text((card_x + 16, card_y + 12), "SIMULATED iOS HOME SCREEN (180x180 Squircle)", fill=(240, 154, 79, 255), font=font_head)

    # Draw simulated iOS icon with shadow
    icon_screen_x = card_x + 30
    icon_screen_y = card_y + 42
    
    # Drop shadow
    shadow = Image.new("RGBA", (sq_size + 8, sq_size + 8), (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(shadow)
    sdraw.rounded_rectangle([(0, 4), (sq_size + 4, sq_size + 8)], radius=int(sq_size * 0.225), fill=(0, 0, 0, 140))
    canvas.paste(shadow, (icon_screen_x - 2, icon_screen_y - 2), shadow)

    # Paste squircle-clipped icon
    canvas.paste(ios_icon, (icon_screen_x, icon_screen_y), sq_mask)

    # iOS App Label underneath
    label_y = icon_screen_y + sq_size + 8
    draw.text((icon_screen_x + 36, label_y), "Daily Lab", fill=(244, 241, 232, 255), font=font_sub)

    # Side specifications for iOS
    draw.text((card_x + 236, card_y + 48), "apple-touch-icon.png", fill=(244, 241, 232, 255), font=font_head)
    draw.text((card_x + 236, card_y + 74), "• Size: 180x180 RGB", fill=(184, 207, 200, 255), font=font_stat)
    draw.text((card_x + 236, card_y + 92), "• Clean edge-to-edge bleed", fill=(184, 207, 200, 255), font=font_stat)
    draw.text((card_x + 236, card_y + 110), "• No pre-baked corner fringe", fill=(184, 207, 200, 255), font=font_stat)
    draw.text((card_x + 236, card_y + 128), "• Retains full pixel punch", fill=(184, 207, 200, 255), font=font_stat)

    # 2. Ultra-Compact 60x60 Mobile Grid Test & PWA 192/512 Specs
    spec_y = card_y + 258
    draw.rectangle([(card_x, spec_y), (W - 38, spec_y + 300)], fill=(16, 22, 28, 255), outline=(58, 74, 82, 255), width=2)
    draw.text((card_x + 16, spec_y + 12), "COMPACT PHONE GRID SCALE READABILITY", fill=(79, 180, 240, 255), font=font_head)

    # 60x60 thumbnail with squircle
    t60 = master.resize((60, 60), Image.Resampling.LANCZOS)
    m60 = create_ios_squircle_mask(60)
    t60_x, t60_y = card_x + 30, spec_y + 46
    canvas.paste(t60, (t60_x, t60_y), m60)
    draw.text((t60_x + 76, t60_y + 8), "60x60 Grid Scale Preview", fill=(244, 241, 232, 255), font=font_head)
    draw.text((t60_x + 76, t60_y + 30), "Visor glow, predator eyes, & porthole stay 100% readable.", fill=(184, 207, 200, 255), font=font_stat)

    # PWA & Store Manifest Specs
    draw.rectangle([(card_x + 16, spec_y + 126), (W - 54, spec_y + 282)], fill=(11, 16, 22, 255), outline=(38, 50, 58, 255), width=1)
    draw.text((card_x + 28, spec_y + 138), "PWA & APP STORE MANIFEST ASSETS:", fill=(143, 165, 158, 255), font=font_stat)
    draw.text((card_x + 28, spec_y + 160), "1. app-icon-512.png (512x512) -> PWA splash & store listing", fill=(215, 225, 222, 255), font=font_stat)
    draw.text((card_x + 28, spec_y + 182), "2. app-icon-192.png (192x192) -> Android home screen launcher", fill=(215, 225, 222, 255), font=font_stat)
    draw.text((card_x + 28, spec_y + 204), "3. app-icon-180.png (180x180) -> iOS apple-touch-icon & browser tab", fill=(215, 225, 222, 255), font=font_stat)
    draw.text((card_x + 28, spec_y + 226), "4. app-icon-1024.png (1024x1024) -> Master hi-res production asset", fill=(215, 225, 222, 255), font=font_stat)
    draw.text((card_x + 28, spec_y + 252), "STATUS: 100% GUARDRAILS PASSED · 0 PROHIBITED COLORS", fill=(120, 200, 150, 255), font=font_stat)

    canvas.save(SHOWCASE_OUT, "PNG")
    print(f"Showcase image generated at: {SHOWCASE_OUT}")

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
import os
import shutil
from PIL import Image, ImageDraw, ImageFont

BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"
SHEET_PATH = os.path.join(BRAIN_DIR, "runner_velociraptor_spritesheet_png_1793770857474.jpg")

MUTANTS_DIR = "assets/mutants"
REVIEW_DIR = "assets/enemy_review"
os.makedirs(MUTANTS_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)

SHOWCASE_PATH = os.path.join(REVIEW_DIR, "runner_overhaul_showcase.png")

def is_magenta(r, g, b):
    if r > 130 and b > 130 and g < 110 and abs(r - b) < 65:
        return True
    if r > 165 and b > 165 and g < 135:
        return True
    if r > 80 and b > 80 and g < 50 and abs(r - b) < 30 and (r + b) > g * 4:
        return True
    if r > 100 and b > 100 and g < 75 and abs(r - b) < 45:
        return True
    return False

UNIFIED_SCALE = 0.172

def process_crop(crop, frame_w=48, frame_h=48, anchor_x=24, anchor_y=44):
    cw, ch = crop.size
    rgba = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    for y in range(ch):
        for x in range(cw):
            r, g, b = crop.getpixel((x, y))
            if not is_magenta(r, g, b):
                rgba.putpixel((x, y), (r, g, b, 255))
    bbox = rgba.getbbox()
    if not bbox:
        return Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))
    sprite = rgba.crop(bbox)
    sw, sh = sprite.size
    tw = max(1, int(sw * UNIFIED_SCALE))
    th = max(1, int(sh * UNIFIED_SCALE))
    scaled = sprite.resize((tw, th), Image.LANCZOS)
    
    # Crisp 16-bit binary alpha threshold
    pix = scaled.load()
    for y in range(th):
        for x in range(tw):
            r, g, b, a = pix[x, y]
            if a < 110 or is_magenta(r, g, b):
                pix[x, y] = (0, 0, 0, 0)
            else:
                pix[x, y] = (r, g, b, 255)
                
    canvas = Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))
    ox = anchor_x - tw // 2
    oy = anchor_y - th
    canvas.paste(scaled, (ox, oy), scaled)
    return canvas

def make_strip(frames, frame_w=48, frame_h=48):
    n = len(frames)
    strip = Image.new("RGBA", (frame_w * n, frame_h), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        strip.paste(fr, (i * frame_w, 0), fr)
    return strip

def main():
    im = Image.open(SHEET_PATH).convert("RGB")
    
    # Row 0: Idle (4 frames)
    idle_crops = [
        im.crop((11, 29, 197, 167)),
        im.crop((221, 29, 397, 167)),
        im.crop((413, 29, 599, 167)),
        im.crop((630, 29, 800, 167))
    ]
    idle_frames = [process_crop(c) for c in idle_crops]
    
    # Row 1: Move / Gallop (6 frames)
    move_splits = [0, 210, 412, 607, 805, 995, 1200]
    move_crops = [im.crop((move_splits[i], 190, move_splits[i+1], 350)) for i in range(6)]
    move_frames = [process_crop(c) for c in move_crops]
    
    # Row 2: Windup / Telegraph (4 frames)
    windup_crops = [
        im.crop((33, 395, 203, 531)),
        im.crop((236, 395, 405, 531)),
        im.crop((435, 395, 604, 531)),
        im.crop((634, 395, 803, 531))
    ]
    windup_frames = [process_crop(c) for c in windup_crops]
    
    # Row 3: Attack / Leaping Pounce (4 frames)
    attack_crops = [
        im.crop((26, 549, 293, 707)),
        im.crop((315, 549, 594, 707)),
        im.crop((613, 549, 882, 707)),
        im.crop((908, 549, 1178, 707))
    ]
    attack_frames = [process_crop(c) for c in attack_crops]
    
    # Row 4: Flinch (2 frames)
    flinch_crops = [
        im.crop((31, 733, 259, 887)),
        im.crop((292, 733, 506, 887))
    ]
    flinch_frames = [process_crop(c) for c in flinch_crops]
    
    # Save production strips to assets/mutants/
    make_strip(idle_frames).save(os.path.join(MUTANTS_DIR, "runner_idle.png"))
    make_strip(move_frames).save(os.path.join(MUTANTS_DIR, "runner_move.png"))
    make_strip(windup_frames).save(os.path.join(MUTANTS_DIR, "runner_windup.png"))
    make_strip(attack_frames).save(os.path.join(MUTANTS_DIR, "runner_attack.png"))
    make_strip(flinch_frames).save(os.path.join(MUTANTS_DIR, "runner_flinch.png"))
    
    print("✅ Saved 5 production sprite strips to assets/mutants/runner_*.png")
    
    # Generate Review Showcase Card
    showcase_w = 1200
    showcase_h = 1000
    bg_color = (11, 10, 31, 255)
    deck_color = (21, 19, 58, 255)
    grid_line = (35, 32, 85, 255)
    
    img = Image.new("RGBA", (showcase_w, showcase_h), bg_color)
    draw = ImageDraw.Draw(img)
    
    try:
        font_title = ImageFont.truetype("assets/fonts/vt323.woff2", 34)
        font_sec = ImageFont.truetype("assets/fonts/vt323.woff2", 26)
        font_label = ImageFont.truetype("assets/fonts/vt323.woff2", 18)
        font_sub = ImageFont.truetype("assets/fonts/vt323.woff2", 15)
    except:
        font_title = font_sec = font_label = font_sub = ImageFont.load_default()
        
    draw.rectangle([0, 0, showcase_w, 80], fill=(19, 17, 46, 255))
    draw.line([(0, 80), (showcase_w, 80)], fill=(255, 122, 32, 255), width=2)
    draw.text((24, 16), "ENEMY #2: THE RUNNER (TRENCH VELOCIRAPTOR) · AUTHENTIC 16-BIT OVERHAUL", fill=(244, 241, 232, 255), font=font_title)
    draw.text((24, 52), "Zero Floor Camouflage (Tiger Orange & Cyan Scythe Claws) · 5-State Suite (Idle, Gallop, Coiled Windup, Leaping Pounce, Recoil)", fill=(255, 180, 80, 255), font=font_sub)
    
    cur_y = 100
    zoom = 3
    
    states_data = [
        ("1. IDLE HUNTING CROUCH (4 Frames · 4 fps)", "Low predatory stalk with tail counter-swaying and raised electric cyan scythe claws.", idle_frames, ["alert crouch", "tail lift", "breath cycle", "settle stance"]),
        ("2. HIGH-SPEED GALLOP (6 Frames · 12 fps)", "True bounding sprint stride cycle: push-off -> airborne suspension -> paw strike -> leap.", move_frames, ["reach plant", "paw strike", "airborne tuck", "opposite reach", "push-off leap", "airborne stride"]),
        ("3. COILED WINDUP TELEGRAPH (4 Frames · 10 fps)", "Hunkers low to the deck, rear legs compressing like a spring, cyan scythe blades flaring.", windup_frames, ["spring hunker", "tail raise", "cyan arc flare", "peak compression"]),
        ("4. LEAPING POUNCE ATTACK (4 Frames · 14 fps)", "Explosive forward pounce! Airborne rake with electric cyan slash arcs & downward scythe impact.", attack_frames, ["pounce liftoff", "airborne slash", "scythe strike", "impact plant"]),
        ("5. FLINCH RECOIL (2 Frames · 10 fps)", "Head snapback and body recoiling backward on weapon impact, bracing instantly to re-engage.", flinch_frames, ["impact snapback", "brace recovery"]),
    ]
    
    for title, desc, frames, labels in states_data:
        box_h = 160
        draw.rectangle([20, cur_y, showcase_w - 20, cur_y + box_h], fill=(16, 14, 38, 255), outline=(42, 38, 80, 255), width=1)
        draw.text((36, cur_y + 10), title, fill=(244, 241, 232, 255), font=font_sec)
        draw.text((36, cur_y + 36), desc, fill=(201, 184, 255, 255), font=font_sub)
        
        slot_x = 36
        slot_y = cur_y + 56
        for fr, lbl in zip(frames, labels):
            fw, fh = fr.size
            disp_w, disp_h = fw * zoom, fh * zoom
            cell_w = disp_w + 12
            cell_h = disp_h + 8
            
            draw.rectangle([slot_x, slot_y, slot_x + cell_w, slot_y + cell_h], fill=deck_color, outline=grid_line, width=1)
            draw.point((slot_x + 3, slot_y + 3), fill=(94, 107, 138, 255))
            draw.point((slot_x + cell_w - 4, slot_y + 3), fill=(94, 107, 138, 255))
            draw.point((slot_x + 3, slot_y + cell_h - 4), fill=(94, 107, 138, 255))
            draw.point((slot_x + cell_w - 4, slot_y + cell_h - 4), fill=(94, 107, 138, 255))
            
            # Ground contact shadow under baseline
            shadow_w = 48
            shadow_h = 10
            shadow_x = slot_x + (cell_w - shadow_w) // 2
            shadow_y = slot_y + cell_h - 16
            draw.ellipse([shadow_x, shadow_y, shadow_x + shadow_w, shadow_y + shadow_h], fill=(7, 6, 15, 180))
            
            scaled = fr.resize((disp_w, disp_h), Image.NEAREST)
            paste_x = slot_x + (cell_w - disp_w) // 2
            paste_y = slot_y + cell_h - disp_h - 8
            img.paste(scaled, (paste_x, paste_y), scaled)
            
            lw = draw.textlength(lbl, font=font_sub) if hasattr(draw, "textlength") else len(lbl)*7
            draw.text((slot_x + (cell_w - int(lw)) // 2, slot_y + cell_h - 4), lbl, fill=(139, 130, 181, 255), font=font_sub)
            
            slot_x += cell_w + 12
            
        cur_y += box_h + 16
        
    img.save(SHOWCASE_PATH)
    brain_path = os.path.join(BRAIN_DIR, "runner_overhaul_showcase.png")
    img.save(brain_path)
    print(f"✅ Generated showcase at {SHOWCASE_PATH} and {brain_path}")

if __name__ == "__main__":
    main()

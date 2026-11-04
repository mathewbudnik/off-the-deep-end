#!/usr/bin/env python3
import os
import shutil
from PIL import Image, ImageDraw, ImageFont

BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"
SHEET_PATH = os.path.join(BRAIN_DIR, "swarmer_spritesheet_1793768347385.jpg")

MUTANTS_DIR = "assets/mutants"
REVIEW_DIR = "assets/enemy_review"
os.makedirs(MUTANTS_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)

SHOWCASE_PATH = os.path.join(REVIEW_DIR, "swarmer_overhaul_showcase.png")

def is_magenta(r, g, b):
    return (r > 165 and g < 75 and b > 165) or (r > 190 and g < 110 and b > 190)

def extract_sprite(crop, target_size=(32, 32)):
    w, h = crop.size
    rgba = crop.convert("RGBA")
    pix = rgba.load()
    
    min_x, min_y, max_x, max_y = w, h, 0, 0
    has_px = False
    
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if is_magenta(r, g, b):
                pix[x, y] = (0, 0, 0, 0)
            else:
                pix[x, y] = (r, g, b, 255)
                if x < min_x: min_x = x
                if x > max_x: max_x = x
                if y < min_y: min_y = y
                if y > max_y: max_y = y
                has_px = True
                
    if not has_px:
        return Image.new("RGBA", target_size, (0, 0, 0, 0))
        
    sprite = rgba.crop((min_x, min_y, max_x + 1, max_y + 1))
    tw, th = target_size
    canvas = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    
    sw, sh = sprite.size
    scale = min(1.0, (tw - 4) / max(sw, 1), (th - 4) / max(sh, 1))
    if scale < 1.0:
        new_w = max(1, int(sw * scale))
        new_h = max(1, int(sh * scale))
        sprite = sprite.resize((new_w, new_h), Image.NEAREST)
        sw, sh = sprite.size
        
    ox = (tw - sw) // 2
    oy = max(0, min(th - sh, 28 - sh))
    canvas.paste(sprite, (ox, oy), sprite)
    return canvas

def make_strip(frames, frame_w=32, frame_h=32):
    n = len(frames)
    strip = Image.new("RGBA", (frame_w * n, frame_h), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        strip.paste(fr, (i * frame_w, 0), fr)
    return strip

def main():
    im = Image.open(SHEET_PATH).convert("RGB")
    w, h = im.size
    cw = w / 4.0
    rh = h / 5.0
    
    # Row 0: Idle (4 frames)
    idle_frames = [extract_sprite(im.crop((int(c * cw), 0, int((c + 1) * cw), int(rh)))) for c in range(4)]
    # Row 1: Move (4 frames)
    move_frames = [extract_sprite(im.crop((int(c * cw), int(rh), int((c + 1) * cw), int(rh * 2)))) for c in range(4)]
    # Row 2: Windup / Charge (4 frames)
    windup_frames = [extract_sprite(im.crop((int(c * cw), int(rh * 2), int((c + 1) * cw), int(rh * 3)))) for c in range(4)]
    # Row 3: Attack (4 frames)
    attack_frames = [extract_sprite(im.crop((int(c * cw), int(rh * 3), int((c + 1) * cw), int(rh * 4)))) for c in range(4)]
    # Row 4: Flinch (2 frames)
    flinch_frames = [extract_sprite(im.crop((int(c * cw), int(rh * 4), int((c + 1) * cw), int(h)))) for c in range(2)]
    
    # Save production strips to assets/mutants/
    make_strip(idle_frames).save(os.path.join(MUTANTS_DIR, "swarmer_idle.png"))
    make_strip(move_frames).save(os.path.join(MUTANTS_DIR, "swarmer_move.png"))
    make_strip(windup_frames).save(os.path.join(MUTANTS_DIR, "swarmer_windup.png"))
    make_strip(attack_frames).save(os.path.join(MUTANTS_DIR, "swarmer_attack.png"))
    make_strip(flinch_frames).save(os.path.join(MUTANTS_DIR, "swarmer_flinch.png"))
    
    print("✅ Saved 5 production sprite strips to assets/mutants/swarmer_*.png")
    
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
    draw.line([(0, 80), (showcase_w, 80)], fill=(255, 64, 88, 255), width=2)
    draw.text((24, 16), "ENEMY #1: THE SWARMER · AUTHENTIC 16-BIT OVERHAUL", fill=(244, 241, 232, 255), font=font_title)
    draw.text((24, 52), "Zero Floor Camouflage (Crimson & Ivory Chitin) · 5-State Animation Suite (Idle, Walk, Charge, Attack, Flinch)", fill=(255, 128, 160, 255), font=font_sub)
    
    cur_y = 100
    zoom = 3
    
    states_data = [
        ("1. IDLE STANCE (4 Frames · 6 fps)", "Carapace gleaming in crimson & ivory, breathing gills, toxic lime eyes glowing softly.", idle_frames, ["rest plant", "breath rise", "gill expand", "settle"]),
        ("2. SCUTTLE WALK (4 Frames · 10 fps)", "Articulated multi-legged stride with clear weight compression & push-off (NO SLIDING!).", move_frames, ["contact stride", "down compress", "opposite contact", "push-off heave"]),
        ("3. CHARGE / WINDUP TELL (4 Frames · 8 fps)", "Hunkers low, unhinges massive ivory mandibles, lime eyes flaring with surging venom.", windup_frames, ["hunker low", "mandible open", "lime eye flare", "peak tension"]),
        ("4. ATTACK BITE (4 Frames · 12 fps)", "Explosive forward lunge, clamping jaw snap with white kinetic slash arc and venom saliva.", attack_frames, ["lunge thrust", "snap clamp", "venom crush", "recoil recovery"]),
        ("5. FLINCH RECOIL (2 Frames · 12 fps)", "Directional shell impact recoil and quick recovery to combat stance.", flinch_frames, ["impact recoil", "brace recovery"]),
    ]
    
    for title, desc, frames, labels in states_data:
        box_h = 160
        draw.rectangle([20, cur_y, showcase_w - 20, cur_y + box_h], fill=(16, 14, 38, 255), outline=(42, 38, 80, 255), width=1)
        draw.text((36, cur_y + 10), title, fill=(244, 241, 232, 255), font=font_sec)
        draw.text((36, cur_y + 36), desc, fill=(201, 184, 255, 255), font=font_sub)
        
        slot_x = 36
        slot_y = cur_y + 58
        for fr, lbl in zip(frames, labels):
            fw, fh = fr.size
            disp_w, disp_h = fw * zoom, fh * zoom
            cell_w = disp_w + 16
            cell_h = disp_h + 8
            
            draw.rectangle([slot_x, slot_y, slot_x + cell_w, slot_y + cell_h], fill=deck_color, outline=grid_line, width=1)
            draw.point((slot_x + 3, slot_y + 3), fill=(94, 107, 138, 255))
            draw.point((slot_x + cell_w - 4, slot_y + 3), fill=(94, 107, 138, 255))
            draw.point((slot_x + 3, slot_y + cell_h - 4), fill=(94, 107, 138, 255))
            draw.point((slot_x + cell_w - 4, slot_y + cell_h - 4), fill=(94, 107, 138, 255))
            
            shadow_w = 40
            shadow_h = 8
            shadow_x = slot_x + (cell_w - shadow_w) // 2
            shadow_y = slot_y + cell_h - 14
            draw.ellipse([shadow_x, shadow_y, shadow_x + shadow_w, shadow_y + shadow_h], fill=(7, 6, 15, 180))
            
            scaled = fr.resize((disp_w, disp_h), Image.NEAREST)
            paste_x = slot_x + (cell_w - disp_w) // 2
            paste_y = slot_y + cell_h - disp_h - 6
            img.paste(scaled, (paste_x, paste_y), scaled)
            
            lw = draw.textlength(lbl, font=font_sub) if hasattr(draw, "textlength") else len(lbl)*7
            draw.text((slot_x + (cell_w - int(lw)) // 2, slot_y + cell_h - 2), lbl, fill=(139, 130, 181, 255), font=font_sub)
            
            slot_x += cell_w + 14
            
        cur_y += box_h + 16
        
    img.save(SHOWCASE_PATH)
    brain_path = os.path.join(BRAIN_DIR, "swarmer_overhaul_showcase.png")
    img.save(brain_path)
    print(f"✅ Generated showcase at {SHOWCASE_PATH} and {brain_path}")

if __name__ == "__main__":
    main()

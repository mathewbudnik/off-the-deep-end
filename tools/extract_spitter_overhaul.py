#!/usr/bin/env python3
import os
import shutil
from PIL import Image, ImageDraw, ImageFont

BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"
SHEET_PATH = os.path.join(BRAIN_DIR, "abyssal_spitter_spritesheet_1793833666851.jpg")

MUTANTS_DIR = "assets/mutants"
REVIEW_DIR = "assets/enemy_review"
os.makedirs(MUTANTS_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)

SHOWCASE_PATH = os.path.join(REVIEW_DIR, "spitter_overhaul_showcase.png")

def is_mag(r, g, b):
    return (r > 165 and b > 165 and g < 110) or (r > 190 and b > 190 and g < 135) or (r > 120 and b > 120 and g < 70)

def recolor_spitter(r, g, b, a):
    if a < 60:
        return (0, 0, 0, 0)
    # Dark ink outline
    if r < 45 and g < 45 and b < 50:
        return (7, 6, 15, 255)
    
    # Glowing neon chartreuse / toxic acid sac & venom
    # Distinct green dominance: g > 150, g > r * 0.9, g > b * 1.3
    if (g > 140 and g > b * 1.3 and (g > r or (g > 180 and b < 100))):
        if g > 220 and (r > 160 or b > 40):
            return (200, 255, 96, 255)   # #C8FF60 highlight
        elif g > 170:
            return (168, 255, 62, 255)   # #A8FF3E core chartreuse
        elif g > 110:
            return (108, 196, 23, 255)   # #6CC417 toxic lime
        else:
            return (56, 112, 8, 255)     # #387008 venom shadow
            
    # Eye dot
    if g > 200 and b > 100 and r < 80:
        return (64, 255, 144, 255)
        
    # Bone-white chitin carapace (#CDBFAE family)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    if lum > 190:
        return (240, 232, 220, 255)      # #F0E8DC highlight
    elif lum > 140:
        return (205, 191, 174, 255)      # #CDBFAE core bone
    elif lum > 85:
        return (140, 127, 112, 255)      # #8C7F70 shadow
    else:
        return (66, 57, 48, 255)         # #423930 deep crease

def process_spitter_crops(crop_images, target_w=48, target_h=48, baseline_y=42, center_x=24, max_span=40):
    frames = []
    for crop in crop_images:
        w, h = crop.size
        rgba = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        pix = rgba.load()
        cpix = crop.load()
        for y in range(h):
            for x in range(w):
                r, g, b = cpix[x, y][:3]
                if not is_mag(r, g, b):
                    pix[x, y] = recolor_spitter(r, g, b, 255)
                    
        bbox = rgba.getbbox()
        if not bbox:
            frames.append(Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0)))
            continue
            
        sprite = rgba.crop(bbox)
        sw, sh = sprite.size
        scale = min(max_span / max(sw, 1), 38.0 / max(sh, 1), 0.23)
        tw = max(1, int(sw * scale))
        th = max(1, int(sh * scale))
        scaled = sprite.resize((tw, th), Image.NEAREST)
        
        canvas = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
        ox = max(1, min(target_w - tw - 1, center_x - tw // 2))
        oy = max(1, min(target_h - th - 1, baseline_y - th))
        canvas.paste(scaled, (ox, oy), scaled)
        frames.append(canvas)
    return frames

def make_strip(frames, frame_w=48, frame_h=48):
    n = len(frames)
    strip = Image.new("RGBA", (frame_w * n, frame_h), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        strip.paste(fr, (i * frame_w, 0), fr)
    return strip

def main():
    im = Image.open(SHEET_PATH).convert("RGB")
    
    # Row 0: Move (6 frames)
    move_cols = [(23, 244), (270, 450), (476, 674), (697, 899), (926, 1118), (1142, 1353)]
    move_crops = [im.crop((x1, 29, x2, 217)) for x1, x2 in move_cols]
    move_frames = process_spitter_crops(move_crops, target_w=48, target_h=48, baseline_y=42, center_x=24)
    
    # Row 1: Attack (4 frames)
    attack_cols = [(58, 293), (373, 714), (783, 1026), (1098, 1319)]
    attack_crops = [im.crop((x1, 293, x2, 481)) for x1, x2 in attack_cols]
    attack_frames = process_spitter_crops(attack_crops, target_w=48, target_h=48, baseline_y=42, center_x=24, max_span=44)
    
    # Row 2: Idle (4 frames) & Flinch (2 frames)
    r2_cols = [(25, 229), (249, 453), (473, 676), (696, 900), (928, 1127), (1158, 1353)]
    idle_crops = [im.crop((r2_cols[i][0], 559, r2_cols[i][1], 739)) for i in range(4)]
    idle_frames = process_spitter_crops(idle_crops, target_w=48, target_h=48, baseline_y=42, center_x=24)
    
    flinch_crops = [im.crop((r2_cols[4 + i][0], 559, r2_cols[4 + i][1], 739)) for i in range(2)]
    flinch_frames = process_spitter_crops(flinch_crops, target_w=48, target_h=48, baseline_y=42, center_x=24)
    
    # Windup: Frame 0 & 1 of attack (sac swelling and glowing) + idle
    windup_frames = [idle_frames[0], attack_frames[0], attack_frames[1], attack_frames[0]]
    
    # Save production strips to assets/mutants/
    make_strip(idle_frames).save(os.path.join(MUTANTS_DIR, "spitter_idle.png"))
    make_strip(move_frames).save(os.path.join(MUTANTS_DIR, "spitter_move.png"))
    make_strip(windup_frames).save(os.path.join(MUTANTS_DIR, "spitter_windup.png"))
    make_strip(attack_frames).save(os.path.join(MUTANTS_DIR, "spitter_attack.png"))
    make_strip(flinch_frames).save(os.path.join(MUTANTS_DIR, "spitter_flinch.png"))
    
    print("✅ Saved 5 production sprite strips to assets/mutants/spitter_*.png")
    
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
    draw.line([(0, 80), (showcase_w, 80)], fill=(168, 255, 62, 255), width=2)
    draw.text((24, 16), "ENEMY #3: THE ABYSSAL SPITTER (DEDICATED BIO-ARTILLERY) · 16-BIT OVERHAUL", fill=(244, 241, 232, 255), font=font_title)
    draw.text((24, 52), "Bone-White Chitin (#CDBFAE) & Glowing Neon Acid Sac (#A8FF3E) · 5-State Suite Replaces Borrowed Art", fill=(168, 255, 62, 255), font=font_sub)
    
    cur_y = 100
    zoom = 3
    
    states_data = [
        ("1. TRIPOD IDLE STANCE (4 Frames · 6 fps)", "Tripod biomechanical arthropod posture with rhythmic pulsing respiration in the venom bulb.", idle_frames, ["tripod plant", "sac pulse", "mandible twitch", "settle posture"]),
        ("2. TRIPOD STRIDE CYCLE (6 Frames · 10 fps)", "Distinct tripod stepping gait: alternates front-left / rear-right with stabilizing central limb.", move_frames, ["front plant", "tripod shift", "mass push", "opposite plant", "re-stride", "contact plant"]),
        ("3. ACID SAC INFLATION WINDUP (4 Frames · 10 fps)", "Caustic throat bulb inflates 1.5x with neon chartreuse bio-luminescence during targeting tell.", windup_frames, ["tell lock", "bulb swell", "peak inflation", "pressure hold"]),
        ("4. CAUSTIC DISCHARGE ATTACK (4 Frames · 12 fps)", "Violent recoil spasm as the throat sac discharges a high-velocity pressurized acid glob.", attack_frames, ["spit release", "glob burst", "chitin recoil", "pressure vent"]),
        ("5. IMPACT FLINCH (2 Frames · 10 fps)", "Shell jars backward and acid sac compresses under projectile impact, bracing for recovery.", flinch_frames, ["impact shudder", "brace recovery"]),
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
            draw.point((slot_x + 3, slot_y + 3), fill=(168, 255, 62, 255))
            draw.point((slot_x + cell_w - 4, slot_y + 3), fill=(168, 255, 62, 255))
            draw.point((slot_x + 3, slot_y + cell_h - 4), fill=(168, 255, 62, 255))
            draw.point((slot_x + cell_w - 4, slot_y + cell_h - 4), fill=(168, 255, 62, 255))
            
            # Ground contact shadow under baseline
            shadow_w = 42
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
    brain_path = os.path.join(BRAIN_DIR, "spitter_overhaul_showcase.png")
    img.save(brain_path)
    print(f"✅ Generated Spitter showcase at {SHOWCASE_PATH} and {brain_path}")

if __name__ == "__main__":
    main()

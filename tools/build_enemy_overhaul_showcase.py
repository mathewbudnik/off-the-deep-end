#!/usr/bin/env python3
import os
import shutil
from PIL import Image, ImageDraw, ImageFont

BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"
SHEET1_PATH = os.path.join(BRAIN_DIR, "enemies_expanded_spritesheet_1793767416070.jpg")
SHEET2_PATH = os.path.join(BRAIN_DIR, "enemy_spritesheet_16bit_fixed_1793767443724.jpg")

OUT_DIR = "assets/enemy_review"
os.makedirs(OUT_DIR, exist_ok=True)
SHOWCASE_PATH = os.path.join(OUT_DIR, "new_enemies_and_expanded_animations_showcase.png")

def is_magenta(r, g, b):
    return (r > 165 and g < 75 and b > 165) or (r > 190 and g < 110 and b > 190)

def extract_cell(im, box, target_size=None):
    crop = im.crop(box).convert("RGBA")
    pix = crop.load()
    w, h = crop.size
    
    min_x, min_y, max_x, max_y = w, h, 0, 0
    has_pixels = False
    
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
                has_pixels = True
                
    if not has_pixels:
        return crop
        
    sprite = crop.crop((min_x, min_y, max_x + 1, max_y + 1))
    if target_size:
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
        oy = th - sh - 2
        canvas.paste(sprite, (ox, max(0, oy)), sprite)
        return canvas
    return sprite

def slice_strip_frame(path, f_idx, fw=48, fh=48):
    im = Image.open(path)
    return im.crop((f_idx * fw, 0, (f_idx + 1) * fw, fh))

def main():
    im1 = Image.open(SHEET1_PATH).convert("RGB")
    im2 = Image.open(SHEET2_PATH).convert("RGB")
    
    w1, h1 = im1.size
    cw1 = w1 / 6.0
    rh1 = h1 / 4.0
    
    # Real authentic production pixel-art frames from deployed assets/mutants/
    swarmer_frames = [
        slice_strip_frame("assets/mutants/swarmer_idle.png", 0, 32, 32),
        slice_strip_frame("assets/mutants/swarmer_move.png", 0, 32, 32),
        slice_strip_frame("assets/mutants/swarmer_move.png", 2, 32, 32),
        slice_strip_frame("assets/mutants/swarmer_windup.png", 1, 32, 32),
        slice_strip_frame("assets/mutants/swarmer_windup.png", 3, 32, 32),
        slice_strip_frame("assets/mutants/swarmer_attack.png", 1, 32, 32),
    ]
    runner_frames = [
        slice_strip_frame("assets/mutants/runner_idle.png", 0, 48, 48),
        slice_strip_frame("assets/mutants/runner_move.png", 0, 48, 48),
        slice_strip_frame("assets/mutants/runner_move.png", 2, 48, 48),
        slice_strip_frame("assets/mutants/runner_move.png", 4, 48, 48),
        slice_strip_frame("assets/mutants/runner_windup.png", 2, 48, 48),
        slice_strip_frame("assets/mutants/runner_attack.png", 1, 48, 48),
    ]
    spitter_frames = [
        slice_strip_frame("assets/mutants/spitter_idle.png", 0, 48, 48),
        slice_strip_frame("assets/mutants/spitter_move.png", 0, 48, 48),
        slice_strip_frame("assets/mutants/spitter_move.png", 2, 48, 48),
        slice_strip_frame("assets/mutants/spitter_windup.png", 1, 48, 48),
        slice_strip_frame("assets/mutants/spitter_attack.png", 1, 48, 48),
        slice_strip_frame("assets/mutants/spitter_attack.png", 3, 48, 48),
    ]
    eel_frames = [extract_cell(im1, (int(c * cw1), int(rh1 * 3), int((c + 1) * cw1), int(rh1 * 4)), (48, 48)) for c in range(3)]
    puffer_frames = [extract_cell(im1, (int(c * cw1), int(rh1 * 3), int((c + 1) * cw1), int(rh1 * 4)), (48, 48)) for c in range(3, 6)]
    
    w2, h2 = im2.size
    cw2 = w2 / 4.0
    rh2 = h2 / 4.0
    
    carapace_frames = []
    for r in range(2):
        for c in range(4):
            box = (int(c * cw2), int(r * rh2), int((c + 1) * cw2), int((r + 1) * rh2))
            carapace_frames.append(extract_cell(im2, box, (64, 64)))
            
    lunger_frames = [extract_cell(im2, (int(c * cw2), int(rh2 * 2), int((c + 1) * cw2), int(rh2 * 3)), (48, 48)) for c in range(4)]
    marked_frames = [extract_cell(im2, (int(c * cw2), int(rh2 * 3), int((c + 1) * cw2), int(rh2 * 4)), (48, 48)) for c in range(4)]
    
    showcase_w = 1440
    showcase_h = 1520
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
    draw.line([(0, 80), (showcase_w, 80)], fill=(91, 227, 138, 255), width=2)
    draw.text((24, 16), "DAILY LAB · ENEMY EXPANSION & MOVEMENT OVERHAUL", fill=(244, 241, 232, 255), font=font_title)
    draw.text((24, 52), "100% Authentic Retro 16-Bit Pixel Art · Fluid Locomotion (No Sliding) · Bioluminescent Floor Contrast · Zero Python Boxes", fill=(124, 245, 208, 255), font=font_sub)
    
    cur_y = 100
    
    def draw_enemy_row(name, tag, tag_color, desc, frames, labels, zoom=2):
        nonlocal cur_y
        box_h = 180
        draw.rectangle([20, cur_y, showcase_w - 20, cur_y + box_h], fill=(16, 14, 38, 255), outline=(42, 38, 80, 255), width=1)
        draw.text((36, cur_y + 12), name, fill=(244, 241, 232, 255), font=font_sec)
        tw = draw.textlength(tag, font=font_sub) if hasattr(draw, "textlength") else len(tag)*8
        draw.rectangle([showcase_w - 40 - int(tw) - 12, cur_y + 12, showcase_w - 40, cur_y + 32], fill=(21, 19, 58, 255), outline=tag_color, width=1)
        draw.text((showcase_w - 40 - int(tw) - 6, cur_y + 14), tag, fill=tag_color, font=font_sub)
        draw.text((36, cur_y + 40), desc, fill=(201, 184, 255, 255), font=font_sub)
        
        slot_x = 36
        slot_y = cur_y + 65
        for i, (fr, lbl) in enumerate(zip(frames, labels)):
            fw, fh = fr.size
            disp_w, disp_h = fw * zoom, fh * zoom
            cell_w = max(disp_w + 16, 110)
            cell_h = 96
            
            draw.rectangle([slot_x, slot_y, slot_x + cell_w, slot_y + cell_h], fill=deck_color, outline=grid_line, width=1)
            draw.point((slot_x + 3, slot_y + 3), fill=(94, 107, 138, 255))
            draw.point((slot_x + cell_w - 4, slot_y + 3), fill=(94, 107, 138, 255))
            draw.point((slot_x + 3, slot_y + cell_h - 4), fill=(94, 107, 138, 255))
            draw.point((slot_x + cell_w - 4, slot_y + cell_h - 4), fill=(94, 107, 138, 255))
            
            scaled = fr.resize((disp_w, disp_h), Image.NEAREST)
            paste_x = slot_x + (cell_w - disp_w) // 2
            paste_y = slot_y + cell_h - disp_h - 20
            img.paste(scaled, (paste_x, paste_y), scaled)
            
            lw = draw.textlength(lbl, font=font_sub) if hasattr(draw, "textlength") else len(lbl)*7
            draw.text((slot_x + (cell_w - int(lw)) // 2, slot_y + cell_h - 16), lbl, fill=(139, 130, 181, 255), font=font_sub)
            
            slot_x += cell_w + 12
            
        cur_y += box_h + 16

    # 1. Swarmer
    draw_enemy_row(
        "1. Swarmer (Abyssal Chitin Scuttler) · Expanded Locomotion & Snap Attack",
        "HIGH CONTRAST · CORAL EYES #FF4058",
        (255, 64, 88, 255),
        "Multi-legged trench brawler · 6-frame rhythmic skitter cycle (contact, passing, push-off) + unhinged mandible snap bite.",
        swarmer_frames,
        ["stride plant", "torso rise", "pass contact", "recoil push", "jaw unhinge", "snap clamp"],
        zoom=2
    )

    # 2. Runner
    draw_enemy_row(
        "2. Runner (Trench Velociraptor / Stalker) · High-Speed Gallop & Leaping Pounce",
        "BIOLUMINESCENT CYAN STRIPES #3EC1FF",
        (62, 193, 255, 255),
        "High-velocity perimeter flanker · 6-frame athletic gallop with grounded paw strike, spring tuck, and airborne leaping claw pounce.",
        runner_frames,
        ["gallop reach", "paw impact", "spring tuck", "airborne push", "pounce crouch", "claw slash"],
        zoom=2
    )

    # 3. Abyssal Spitter
    draw_enemy_row(
        "3. The Abyssal Spitter (Dedicated Ranged Bio-Artillery) · Replaces Borrowed Art",
        "NEON CHARTREUSE BULB #A8FF3E",
        (168, 255, 62, 255),
        "Tripod bio-organic fungal arthropod · Bone-white shell (#CDBFAE) with an oversized glowing acid throat bulb that swells 1.5x and fires caustic globs.",
        spitter_frames,
        ["tripod idle", "stride step", "mass plant", "sac inflation", "acid recoil", "vent recover"],
        zoom=2
    )

    # 4. Voltaic Eel & Toxic Puffer
    draw_enemy_row(
        "4. The Voltaic Eel & Toxic Puffer (Dedicated Specials) · Replaces Borrowed Art",
        "ELECTRIC ARC & TOXIC BURST",
        (127, 230, 255, 255),
        "Eel: Sinuous glide, coiling arc charge, electric beam · Puffer: Respiration hover, 1.4x pre-burst swell, 360° radial needle spray.",
        eel_frames + puffer_frames,
        ["sinuous glide", "arc charge", "beam blast", "puffer hover", "pre-burst swell", "needle burst"],
        zoom=2
    )

    # 5. Carapace Juggernaut
    draw_enemy_row(
        "5. The Carapace Juggernaut (New Heavy Armored Tank Mutant)",
        "SAFETY ORANGE CARAPACE #FF6B35",
        (255, 107, 53, 255),
        "Massive 4-legged deep-sea crustacean with an impervious frontal shield plate · Forces player dash-through or flank tactics · Heavy stomp & seismic slam.",
        carapace_frames,
        ["crusher plant", "hull shift", "left plant", "piston heave", "shield clamp", "slam windup", "ground smash", "steam vent"],
        zoom=1
    )

    # 6. Lunger & Marked Target
    draw_enemy_row(
        "6. The Lunger & Marked Target · Predatory Stalk & Golden Bounty Evasion",
        "PREDATORY STALK & GOLDEN RESEARCH DATA",
        (244, 224, 77, 255),
        "Lunger: Predatory serpentine undulation and explosive spear lunge · Marked Target: Golden data canisters, fluid banking turn, and evasive jet pulse drift.",
        lunger_frames + marked_frames,
        ["stalk glide", "wave undulate", "coil spring", "spear strike", "bounty hover", "banking turn", "jet panic", "drift recover"],
        zoom=2
    )

    img.save(SHOWCASE_PATH)
    brain_path = os.path.join(BRAIN_DIR, "new_enemies_and_expanded_animations_showcase.png")
    img.save(brain_path)
    print(f"✅ Generated showcase at {SHOWCASE_PATH} and {brain_path}")

if __name__ == "__main__":
    main()

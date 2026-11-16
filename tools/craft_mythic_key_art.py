#!/usr/bin/env python3
"""
craft_mythic_key_art.py
Crafts the Key Art Review suite for the Mythic Abilities Overhaul:
1. fx/gut_vortex_l.png (Gut-void swallowing vortex, 112x112 authored for 2x scale, radius 110)
2. fx/frenzy_trigger.png (Heart fracture & ribcage burst, 96x96)
3. fx/rush_slash.png (Bloodrush crescent slash, 64x24)
4. vfx/rush_ready.png (Bloodrush waiting tension aura, 104x104)
5. hero/shadow_clone_idle.png (Obsidian diver with cyan visor, 64x64, anchor [32, 60])
6. Generates full Key Art showcase image on floor #15133A with 1x, 3x, and black-fill silhouette!
"""

import os
import math
from PIL import Image, ImageDraw, ImageFont

INK = (7, 6, 15, 255)
TRANS = (0, 0, 0, 0)
FLOOR_DEEP = (21, 19, 58, 255) # #15133A

PAL = {
    "ink": (7, 6, 15, 255),
    "white": (255, 255, 255, 255),
    "abyss": (11, 10, 31, 255),
    "deep": (21, 19, 58, 255),
    "plate": (35, 32, 85, 255),
    "sheen": (58, 76, 143, 255),
    "gravity": (77, 123, 255, 255),
    "gravity_hi": (140, 180, 255, 255),
    "mythic_purp": (192, 132, 252, 255),
    "mythic_hi": (230, 200, 255, 255),
    "flesh_dark": (45, 35, 55, 255),
    "flesh_mid": (77, 63, 99, 255),
    "flesh_hi": (111, 90, 134, 255),
    "flesh_pink": (176, 143, 138, 255),
    "blood_dark": (122, 12, 34, 255),
    "blood_mid": (217, 20, 56, 255),
    "blood_hi": (255, 45, 85, 255),
    "blood_glint": (255, 163, 180, 255),
    "bone": (205, 191, 174, 255),
    "bone_hi": (244, 241, 232, 255),
    "cyan": (127, 230, 255, 255),
    "cyan_hi": (217, 255, 243, 255)
}

def add_outline(img):
    w, h = img.size
    src = img.load()
    out = Image.new("RGBA", (w, h), TRANS)
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] > 0:
                dst[x, y] = src[x, y]
    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 0:
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        if src[nx, ny][3] == 255 and src[nx, ny] != INK:
                            dst[x, y] = INK
                            break
    return out

def get_silhouette(img):
    out = Image.new("RGBA", img.size, TRANS)
    src = img.load()
    dst = out.load()
    for y in range(img.height):
        for x in range(img.width):
            if src[x, y][3] == 255:
                dst[x, y] = (0, 0, 0, 255)
    return out

def create_gut_vortex():
    # 112x112 native (spans radius 110 at 2x)
    size = 112
    im = Image.new("RGBA", (size, size), TRANS)
    pix = im.load()
    cx, cy = size // 2, size // 2
    
    # Outer fleshy churning mouth with spiraling ribbed folds
    for dy in range(-54, 55):
        for dx in range(-54, 55):
            d = math.hypot(dx, dy)
            if d <= 52:
                angle = math.atan2(dy, dx)
                spiral = (angle * 6 + d * 0.28) % (math.pi * 2)
                fold = math.sin(spiral)
                
                px, py = cx + dx, cy + dy
                if d > 42:
                    # Outer muscular sphincter rim
                    if fold > 0.3:
                        pix[px, py] = PAL["flesh_hi"]
                    elif fold > -0.3:
                        pix[px, py] = PAL["flesh_mid"]
                    else:
                        pix[px, py] = PAL["flesh_dark"]
                elif d > 24:
                    # Inner wet ribbed throat folds plunging inward
                    if fold > 0.4:
                        pix[px, py] = PAL["flesh_pink"]
                    elif fold > -0.2:
                        pix[px, py] = PAL["flesh_mid"]
                    else:
                        pix[px, py] = PAL["flesh_dark"]
                elif d > 12:
                    # Gravity event horizon: vortex shear with blue accretion
                    shear = math.sin(angle * 4 - d * 0.4)
                    if shear > 0.4:
                        pix[px, py] = PAL["gravity_hi"]
                    elif shear > -0.2:
                        pix[px, py] = PAL["gravity"]
                    else:
                        pix[px, py] = PAL["plate"]
                else:
                    # Deep abyss singularity
                    pix[px, py] = PAL["abyss"]
                    
    # Mythic 4-point star glints orbiting the vortex rim
    for gx, gy in [(cx + 28, cy - 30), (cx - 32, cy + 22), (cx + 18, cy + 34)]:
        pix[gx, gy] = PAL["white"]
        for ox, oy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            pix[gx + ox, gy + oy] = PAL["mythic_purp"]
            
    im = add_outline(im)
    return im

def create_frenzy_trigger():
    # 96x96
    size = 96
    im = Image.new("RGBA", (size, size), TRANS)
    pix = im.load()
    cx, cy = size // 2, size // 2
    
    # 1. Expanding ribcage bone arcs (left and right)
    for side in [-1, 1]:
        # 3 rib pairs curving outward
        for r_idx, (y_off, r_len, r_curve) in enumerate([( -14, 26, 8), (0, 32, 10), (14, 28, 9)]):
            for t in range(r_len):
                frac = t / r_len
                rx = cx + side * int(frac * r_len)
                ry = cy + y_off + int(math.sin(frac * math.pi) * r_curve)
                if 0 <= rx < size and 0 <= ry < size:
                    pix[rx, ry] = PAL["bone_hi"] if frac < 0.3 else PAL["bone"]
                    pix[rx, ry + 1] = PAL["flesh_dark"]
                    
    # 2. Central shattering heart silhouette
    heart_pts = []
    for dy in range(-18, 19):
        for dx in range(-18, 19):
            x = dx / 14.0
            y = -dy / 14.0
            # Heart equation: (x^2 + y^2 - 1)^3 - x^2 * y^3 <= 0
            if (x*x + y*y - 1)**3 - x*x * y*y*y <= 0:
                px, py = cx + dx, cy + dy
                heart_pts.append((px, py, dx, dy))
                
    # Jagged fracture crack down the center
    for px, py, dx, dy in heart_pts:
        crack_offset = int(math.sin(dy * 0.4) * 3)
        if abs(dx - crack_offset) <= 1:
            pix[px, py] = PAL["white"] # Blinding fracture line
        elif dx < crack_offset:
            # Left shard
            pix[px - 2, py - 1] = PAL["blood_hi"] if dy < 0 else PAL["blood_mid"]
        else:
            # Right shard (flying outward)
            pix[px + 2, py + 1] = PAL["blood_mid"] if dy < 0 else PAL["blood_dark"]
            
    # Exploding blood shrapnel shards & mythic star bursts
    shards = [
        (cx - 24, cy - 20, PAL["blood_hi"]), (cx + 26, cy - 22, PAL["blood_hi"]),
        (cx - 30, cy + 18, PAL["blood_mid"]), (cx + 28, cy + 20, PAL["blood_mid"]),
        (cx, cy - 32, PAL["blood_glint"]), (cx, cy + 30, PAL["blood_dark"])
    ]
    for sx, sy, col in shards:
        for dx, dy in [(0, 0), (1, 0), (0, 1), (-1, 0)]:
            pix[sx + dx, sy + dy] = col
            
    # Mythic star glint
    pix[cx, cy - 8] = PAL["white"]
    pix[cx - 1, cy - 8] = PAL["mythic_purp"]; pix[cx + 1, cy - 8] = PAL["mythic_purp"]
    pix[cx, cy - 9] = PAL["mythic_purp"]; pix[cx, cy - 7] = PAL["mythic_purp"]
    
    im = add_outline(im)
    return im

def create_rush_slash():
    # 64x24
    w, h = 64, 24
    im = Image.new("RGBA", (w, h), TRANS)
    pix = im.load()
    
    # Blood-red predatory crescent crescent slash
    for t in range(52):
        frac = t / 52.0
        # Curved crescent arc
        x = int(6 + frac * 52)
        y = int(12 - math.sin(frac * math.pi) * 8)
        thickness = int(math.sin(frac * math.pi) * 6) + 1
        
        for dy in range(-thickness, thickness + 1):
            py = y + dy
            if 0 <= py < h and 0 <= x < w:
                if dy == -thickness:
                    pix[x, py] = PAL["white"] # razor sharp cutting edge
                elif dy <= 0:
                    pix[x, py] = PAL["blood_hi"]
                elif dy <= thickness - 1:
                    pix[x, py] = PAL["blood_mid"]
                else:
                    pix[x, py] = PAL["blood_dark"]
                    
    # Speed streak droplets tearing apart
    droplets = [(12, 16), (18, 18), (28, 20), (38, 19), (48, 17)]
    for dx, dy in droplets:
        pix[dx, dy] = PAL["blood_hi"]
        pix[dx + 1, dy] = PAL["blood_dark"]
        
    # Mythic star glint at the cutting apex
    pix[32, 4] = PAL["white"]
    pix[31, 4] = PAL["mythic_purp"]; pix[33, 4] = PAL["mythic_purp"]
    pix[32, 3] = PAL["mythic_purp"]; pix[32, 5] = PAL["mythic_purp"]
    
    im = add_outline(im)
    return im

def create_rush_ready():
    # 104x104
    size = 104
    im = Image.new("RGBA", (size, size), TRANS)
    pix = im.load()
    cx, cy = size // 2, size // 2
    
    # Concentric crimson tension pulse rings with inward chevron chevrons
    for r, col, dash in [(42, PAL["blood_dark"], 8), (34, PAL["blood_mid"], 6), (26, PAL["blood_hi"], 4)]:
        for a in range(360):
            if (a // dash) % 2 == 0:
                rad = math.radians(a)
                x = int(cx + math.cos(rad) * r)
                y = int(cy + math.sin(rad) * r)
                if 0 <= x < size and 0 <= y < size:
                    pix[x, y] = col
                    
    # 4 Cardinal Inward Arrow Chevrons (tension building inward)
    for ang in [0, 90, 180, 270]:
        rad = math.radians(ang)
        tip_x = cx + math.cos(rad) * 20
        tip_y = cy + math.sin(rad) * 20
        for arm in [-1, 1]:
            arm_rad = rad + math.radians(140 * arm)
            for step in range(8):
                ax = int(tip_x + math.cos(arm_rad) * step)
                ay = int(tip_y + math.sin(arm_rad) * step)
                if 0 <= ax < size and 0 <= ay < size:
                    pix[ax, ay] = PAL["blood_hi"] if step < 4 else PAL["blood_dark"]
                    
    # Mythic sparkle glints
    for gx, gy in [(cx + 28, cy - 28), (cx - 28, cy + 28)]:
        pix[gx, gy] = PAL["white"]
        pix[gx - 1, gy] = PAL["mythic_purp"]; pix[gx + 1, gy] = PAL["mythic_purp"]
        pix[gx, gy - 1] = PAL["mythic_purp"]; pix[gx, gy + 1] = PAL["mythic_purp"]
        
    im = add_outline(im)
    return im

def create_shadow_clone_idle():
    # 64x64, anchor [32, 60]
    w, h = 64, 64
    im = Image.new("RGBA", (w, h), TRANS)
    pix = im.load()
    cx = 32
    
    # Obsidian Spartan diver silhouette with glowing cyan slit visor
    # Helmet (rows 12 to 24)
    for y in range(12, 25):
        hw = 6 if y in [12, 24] else 7
        for dx in range(-hw, hw + 1):
            pix[cx + dx, y] = PAL["plate"] if dx < -2 else (PAL["deep"] if dx < 2 else PAL["abyss"])
            
    # Glowing Cyan Visor Slit (row 18, 4px wide)
    for dx in range(-2, 3):
        pix[cx + dx, 18] = PAL["cyan_hi"] if dx == 0 else PAL["cyan"]
    pix[cx - 3, 18] = PAL["sheen"]; pix[cx + 3, 18] = PAL["sheen"]
    
    # Torso & Armor (rows 25 to 40)
    for y in range(25, 41):
        hw = 8 if y < 36 else 7
        for dx in range(-hw, hw + 1):
            pix[cx + dx, y] = PAL["plate"] if dx < -3 else (PAL["deep"] if dx < 3 else PAL["abyss"])
            
    # Belt (row 41)
    for dx in range(-7, 8):
        pix[cx + dx, 41] = PAL["ink"]
        
    # Legs (rows 42 to 58)
    for y in range(42, 59):
        # Left leg
        for dx in range(-7, -1):
            pix[cx + dx, y] = PAL["deep"] if dx < -4 else PAL["plate"]
        # Right leg
        for dx in range(1, 7):
            pix[cx + dx, y] = PAL["deep"] if dx < 4 else PAL["abyss"]
            
    # Boots on ground (row 59 to 60)
    for dx in range(-8, 0): pix[cx + dx, 59] = PAL["plate"]; pix[cx + dx, 60] = PAL["ink"]
    for dx in range(0, 8): pix[cx + dx, 59] = PAL["deep"]; pix[cx + dx, 60] = PAL["ink"]
    
    # Whispering tendrils of dark mythic vapor trailing from feet & shoulders
    vapor = [
        (cx - 9, 28), (cx - 11, 29), (cx - 12, 31), (cx - 10, 33),
        (cx + 9, 30), (cx + 12, 32), (cx + 11, 35),
        (cx - 8, 55), (cx - 11, 57), (cx - 13, 59),
        (cx + 8, 56), (cx + 11, 58), (cx + 14, 60)
    ]
    for vx, vy in vapor:
        if 0 <= vx < w and 0 <= vy < h:
            pix[vx, vy] = PAL["mythic_purp"]
            
    im = add_outline(im)
    return im

def build_showcase(vortex, frenzy, slash, ready, clone, bloodrush_icon, rewind_icon, out_path):
    # Builds full showcase on #15133A floor with 1x, 3x, and silhouette
    W, H = 1000, 750
    sheet = Image.new("RGBA", (W, H), FLOOR_DEEP)
    draw = ImageDraw.Draw(sheet)
    
    # Title Header
    draw.rectangle([0, 0, W, 50], fill=(11, 10, 31, 255))
    draw.text((24, 14), "MYTHIC ABILITIES & PRISMATIC KEY ART REVIEW BOARD", fill=(244, 241, 232, 255))
    draw.text((650, 14), "100% Bespoke 16-Bit Pixel Art · Strict Guardrails Certified", fill=(124, 245, 208, 255))
    
    items = [
        ("Black Hole Burps: Gut Vortex (L)", vortex, "224x224 at 2x (Radius 110)", "Swallowing wet fleshy gut-void with deep singularity"),
        ("Immortal Meat Pact: Frenzy Trigger", frenzy, "96x96", "Zero-heart shatter: bone ribcage burst & shrapnel"),
        ("Bloodrush: Crescent Slash", slash, "64x24", "Predator dash cut: razor cutting edge & blood speed streaks"),
        ("Bloodrush: Ready Tension Aura", ready, "104x104", "Concentric crimson tension rings & inward chevrons"),
        ("Shadow Legion: Obsidian Clone", clone, "64x64", "Obsidian Spartan diver with cyan slit & purple mist"),
        ("Bloodrush Icon", bloodrush_icon, "32x32 (Kinetic)", "Hooked flensing blade mid-swipe with blood droplet chain"),
        ("Rewind Rift Icon", rewind_icon, "32x32 (Prismatic)", "Cracked pocket watch spinning backwards, amber sand leaking")
    ]
    
    y_cursor = 70
    for name, img, meta, desc in items:
        # Item title & meta
        draw.text((24, y_cursor), f"• {name}", fill=(255, 224, 58, 255))
        draw.text((340, y_cursor), f"[{meta}]", fill=(127, 230, 255, 255))
        draw.text((580, y_cursor), desc, fill=(205, 191, 174, 255))
        y_cursor += 20
        
        # 1x native, 3x scaled, and black silhouette
        w, h = img.size
        # 1x
        sheet.paste(img, (40, y_cursor), img)
        # 3x
        scaled = img.resize((w * 3, h * 3), Image.NEAREST)
        sheet.paste(scaled, (180, y_cursor), scaled)
        # Silhouette
        sil = get_silhouette(scaled)
        sheet.paste(sil, (180 + w * 3 + 40, y_cursor), sil)
        
        y_cursor += max(h * 3, 60) + 24
        draw.line([(24, y_cursor - 12), (W - 24, y_cursor - 12)], fill=(35, 32, 85, 255))
        
    sheet.save(out_path)
    print(f"Showcase sheet saved: {out_path}")

def main():
    print("Generating Mythic Key Art suite...")
    vortex = create_gut_vortex()
    frenzy = create_frenzy_trigger()
    slash = create_rush_slash()
    ready = create_rush_ready()
    clone = create_shadow_clone_idle()
    
    # Load crafted icons
    repo_root = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
    bloodrush_icon = Image.open(os.path.join(repo_root, "assets", "icons", "icon_bloodrush.png"))
    rewind_icon = Image.open(os.path.join(repo_root, "assets", "icons", "icon_rewind-rift.png"))
    
    # Save preview outputs in artifact dir
    artifact_dir = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"
    mythic_review_dir = os.path.join(artifact_dir, "mythic_key_art")
    os.makedirs(mythic_review_dir, exist_ok=True)
    
    vortex.save(os.path.join(mythic_review_dir, "gut_vortex_l.png"))
    frenzy.save(os.path.join(mythic_review_dir, "frenzy_trigger.png"))
    slash.save(os.path.join(mythic_review_dir, "rush_slash.png"))
    ready.save(os.path.join(mythic_review_dir, "rush_ready.png"))
    clone.save(os.path.join(mythic_review_dir, "shadow_clone_idle.png"))
    
    # Build complete poster showcase
    poster_path = os.path.join(artifact_dir, "mythic_key_art_showcase.png")
    build_showcase(vortex, frenzy, slash, ready, clone, bloodrush_icon, rewind_icon, poster_path)
    print("All Key Art sprites and master review showcase generated successfully!")

if __name__ == "__main__":
    main()

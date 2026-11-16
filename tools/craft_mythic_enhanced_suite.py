import os, sys, math, json
from PIL import Image, ImageDraw

REPO_ROOTS = [
    "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab",
    "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab/.claude/worktrees/mythics"
]

INK = (7, 6, 15, 255)         # #07060F
TRANSPARENT = (0, 0, 0, 0)

# Load base hero and black hole sprites
MAIN_ASSETS = os.path.join(REPO_ROOTS[0], "assets")
HERO_IDLE_PATH = os.path.join(MAIN_ASSETS, "hero", "hero_s0_idle.png")
HERO_STAND_PISTOL_PATH = os.path.join(MAIN_ASSETS, "hero", "hero_s0_stand_pistol.png")
BLACK_HOLE_PATH = os.path.join(MAIN_ASSETS, "world", "fx_black_hole.png")

hero_idle_img = Image.open(HERO_IDLE_PATH).convert("RGBA")
hero_stand_pistol_img = Image.open(HERO_STAND_PISTOL_PATH).convert("RGBA")
black_hole_img = Image.open(BLACK_HOLE_PATH).convert("RGBA")

# Helper to save to both repos
def save_asset(subfolder, filename, img):
    for root in REPO_ROOTS:
        out_dir = os.path.join(root, "assets", subfolder)
        os.makedirs(out_dir, exist_ok=True)
        out_path = os.path.join(out_dir, filename)
        img.save(out_path, format="PNG")
        print(f"Saved {os.path.join(subfolder, filename)} to {root}")

# -------------------------------------------------------------
# 1. BLACK HOLE BURPS SUITE (Faithfully scaled from fx_black_hole.png)
# -------------------------------------------------------------
def build_scaled_vortex(target_w, target_h, frames=8):
    sheet = Image.new("RGBA", (target_w * frames, target_h), TRANSPARENT)
    for i in range(frames):
        src_frame = black_hole_img.crop((i * 64, 0, (i + 1) * 64, 64))
        # Scale keeping binary alpha
        scaled = src_frame.resize((target_w, target_h), Image.Resampling.NEAREST)
        
        # Enforce clean binary alpha
        data = list(scaled.getdata())
        clean_data = [(r, g, b, 255 if a >= 128 else 0) for r, g, b, a in data]
        scaled.putdata(clean_data)
        
        sheet.paste(scaled, (i * target_w, 0))
    return sheet

# Small (96x96, 8f)
vortex_s = build_scaled_vortex(96, 96, 8)
save_asset("fx", "gut_vortex_s.png", vortex_s)

# Medium (160x160, 8f)
vortex_m = build_scaled_vortex(160, 160, 8)
save_asset("fx", "gut_vortex_m.png", vortex_m)

# Large (224x224, 8f)
vortex_l = build_scaled_vortex(224, 224, 8)
save_asset("fx", "gut_vortex_l.png", vortex_l)

# Opening Tear (80x80, 5 frames)
def build_vortex_open():
    fw, fh = 80, 80
    frames = 5
    sheet = Image.new("RGBA", (fw * frames, fh), TRANSPARENT)
    f0_bh = black_hole_img.crop((0, 0, 64, 64))
    
    # Scale steps from pinprick to 80x80
    sizes = [16, 32, 52, 68, 80]
    for i, sz in enumerate(sizes):
        f = Image.new("RGBA", (fw, fh), TRANSPARENT)
        sub = f0_bh.resize((sz, sz), Image.Resampling.NEAREST)
        # Paste centered
        ox = (fw - sz) // 2
        oy = (fh - sz) // 2
        f.paste(sub, (ox, oy), sub)
        
        # Add crack / tear spikes in frame 0-2
        d = ImageDraw.Draw(f)
        cx, cy = fw // 2, fh // 2
        if i == 0:
            d.line([cx - 10, cy, cx + 10, cy], fill=(192, 107, 255, 255), width=2)
            d.line([cx, cy - 10, cx, cy + 10], fill=(255, 255, 255, 255), width=2)
        elif i == 1:
            d.line([cx - 20, cy, cx + 20, cy], fill=(192, 107, 255, 255), width=1)
            d.line([cx, cy - 20, cx, cy + 20], fill=(139, 118, 217, 255), width=1)
            
        sheet.paste(f, (i * fw, 0))
    return sheet

save_asset("fx", "gut_vortex_open.png", build_vortex_open())

# Collapse & Burp (224x224, 6 frames)
def build_vortex_close():
    fw, fh = 224, 224
    frames = 6
    sheet = Image.new("RGBA", (fw * frames, fh), TRANSPARENT)
    f0_bh = black_hole_img.crop((0, 0, 64, 64))
    
    # Frames 0-2: Contraction
    sizes = [224, 140, 64]
    for i in range(3):
        sz = sizes[i]
        f = Image.new("RGBA", (fw, fh), TRANSPARENT)
        sub = f0_bh.resize((sz, sz), Image.Resampling.NEAREST)
        ox = (fw - sz) // 2
        oy = (fh - sz) // 2
        f.paste(sub, (ox, oy), sub)
        sheet.paste(f, (i * fw, 0))
        
    # Frame 3: Singularity spark
    f3 = Image.new("RGBA", (fw, fh), TRANSPARENT)
    d3 = ImageDraw.Draw(f3)
    cx, cy = fw // 2, fh // 2
    d3.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], fill=(255, 255, 255, 255), outline=INK, width=2)
    d3.ellipse([cx - 16, cy - 16, cx + 16, cy + 16], outline=(192, 107, 255, 255), width=2)
    sheet.paste(f3, (3 * fw, 0))
    
    # Frame 4: Shockwave ring & puff
    f4 = Image.new("RGBA", (fw, fh), TRANSPARENT)
    d4 = ImageDraw.Draw(f4)
    d4.ellipse([cx - 50, cy - 50, cx + 50, cy + 50], outline=(192, 107, 255, 255), width=3)
    # Gas puffs
    for dx, dy in [(-25, -20), (28, -15), (-18, 30), (22, 25), (0, -40)]:
        d4.ellipse([cx + dx - 18, cy + dy - 18, cx + dx + 18, cy + dy + 18], fill=(77, 63, 99, 255), outline=INK, width=2)
    sheet.paste(f4, (4 * fw, 0))
    
    # Frame 5: Dissipating burp cloud
    f5 = Image.new("RGBA", (fw, fh), TRANSPARENT)
    d5 = ImageDraw.Draw(f5)
    for dx, dy in [(-45, -35), (48, -25), (-35, 45), (40, 40), (0, -60), (0, 50)]:
        d5.ellipse([cx + dx - 14, cy + dy - 14, cx + dx + 14, cy + dy + 14], fill=(47, 43, 107, 255), outline=INK, width=1)
    sheet.paste(f5, (5 * fw, 0))
    
    return sheet

save_asset("fx", "gut_vortex_close.png", build_vortex_close())

# Held Foe (32x32, 4 frames)
def build_vortex_held():
    fw, fh = 32, 32
    frames = 4
    sheet = Image.new("RGBA", (fw * frames, fh), TRANSPARENT)
    for i in range(frames):
        f = Image.new("RGBA", (fw, fh), TRANSPARENT)
        d = ImageDraw.Draw(f)
        offset = (i * 4) % 12
        # Streaks pulling left
        d.line([28 - offset, 8, 4, 16], fill=(192, 107, 255, 255), width=2)
        d.line([30 - offset, 16, 2, 16], fill=(255, 255, 255, 255), width=2)
        d.line([26 - offset, 24, 6, 16], fill=(139, 118, 217, 255), width=2)
        sheet.paste(f, (i * fw, 0))
    return sheet

save_asset("fx", "vortex_held.png", build_vortex_held())


# -------------------------------------------------------------
# 2. HOLOGRAPHIC DIVER GHOST (Rewind Rift - Orange / Amber Hologram of our Diver!)
# -------------------------------------------------------------
def build_recall_ghost():
    # 64x64 frame, 3 frames @ 6 fps, anchor [32, 60]
    fw, fh = 64, 64
    frames = 3
    sheet = Image.new("RGBA", (fw * frames, fh), TRANSPARENT)
    
    # Get frame 0 of hero_s0_idle as the canonical diver shape
    diver_f0 = hero_idle_img.crop((0, 0, 64, 64))
    
    # Palette map for Orange / Amber Cyberpunk Hologram
    AMBER_HI = (255, 224, 58, 255)    # #FFE03A Luminous Gold
    AMBER_MID = (240, 168, 48, 255)   # #F0A830 Tachymeter Amber
    AMBER_CORE = (255, 138, 26, 255)  # #FF8A1A Blaze Orange
    AMBER_DARK = (180, 70, 0, 255)    # Deep Amber Shadow
    CYAN_SPARK = (124, 245, 208, 255) # Tachyon Visor Glint
    
    for f_idx in range(frames):
        f = Image.new("RGBA", (fw, fh), TRANSPARENT)
        for y in range(fh):
            # Scanline / dither modulation by frame
            scan_active = True
            if f_idx == 0:
                # Frame 0: High-density scanlines (every 2nd line bright, every 4th blank)
                if y % 4 == 3: scan_active = False
            elif f_idx == 1:
                # Frame 1: 50% scanline + alternating pixels
                if y % 2 == 1: scan_active = False
            elif f_idx == 2:
                # Frame 2: Sparse 25% holographic wireframe
                if y % 3 != 0: scan_active = False
                
            for x in range(fw):
                px = diver_f0.getpixel((x, y))
                if px[3] > 0 and scan_active:
                    # Stipple / dither check for fading
                    if f_idx == 1 and (x + y) % 2 == 1:
                        continue
                    if f_idx == 2 and (x * 3 + y * 2) % 4 != 0:
                        continue
                        
                    # Color map based on original diver luminance
                    lum = (px[0] * 299 + px[1] * 587 + px[2] * 114) // 1000
                    
                    # Visor check (y between 12 and 18, x between 28 and 38 in original)
                    if 12 <= y <= 16 and 28 <= x <= 36 and px[1] > px[0] + 50:
                        color = CYAN_SPARK
                    elif lum > 180:
                        color = AMBER_HI
                    elif lum > 120:
                        color = AMBER_MID
                    elif lum > 60:
                        color = AMBER_CORE
                    else:
                        color = AMBER_DARK
                        
                    f.putpixel((x, y), color)
                    
        # Add 1px hologram projection base emitter lines
        d = ImageDraw.Draw(f)
        base_w = 16 - f_idx * 4
        d.line([32 - base_w, 60, 32 + base_w, 60], fill=AMBER_HI if f_idx == 0 else AMBER_MID, width=1)
        
        sheet.paste(f, (f_idx * fw, 0))
        
    return sheet

save_asset("fx", "recall_ghost.png", build_recall_ghost())


# -------------------------------------------------------------
# 3. SHADOW LEGION CLONES (Obsidian Diver modeled directly on our Hero Sprite!)
# -------------------------------------------------------------
def build_shadow_clone_idle():
    # 64x64, 6 frames @ 8 fps, anchor [32, 60]
    fw, fh = 64, 64
    frames = 6
    sheet = Image.new("RGBA", (fw * frames, fh), TRANSPARENT)
    
    # 4 breathing idle frames mapped to 6 frames: [0, 1, 2, 3, 2, 1]
    idle_sequence = [0, 1, 2, 3, 2, 1]
    
    for i, seq_idx in enumerate(idle_sequence):
        src_f = hero_idle_img.crop((seq_idx * 64, 0, (seq_idx + 1) * 64, 64))
        f = Image.new("RGBA", (fw, fh), TRANSPARENT)
        
        # Color remap to Obsidian Diver Armor
        for y in range(fh):
            for x in range(fw):
                px = src_f.getpixel((x, y))
                if px[3] > 0:
                    lum = (px[0] * 299 + px[1] * 587 + px[2] * 114) // 1000
                    
                    # Visor slit detection
                    if 12 <= y <= 16 and 28 <= x <= 36 and px[1] > px[0] + 40:
                        c = (124, 245, 208, 255) # Glowing cyan visor
                    elif lum < 35:
                        c = INK
                    elif lum < 70:
                        c = (21, 19, 36, 255)    # Midnight shadow
                    elif lum < 120:
                        c = (42, 37, 62, 255)    # Deep purple obsidian
                    elif lum < 180:
                        c = (62, 56, 117, 255)   # Obsidian highlight rim
                    else:
                        c = (139, 118, 217, 255) # Vapor highlight
                        
                    f.putpixel((x, y), c)
                    
        # Add subtle void smoke wisps curling from heels/backpack
        d = ImageDraw.Draw(f)
        wisp_phase = (i * 2) % 6
        d.point([(24 - wisp_phase, 56), (25 - wisp_phase, 54), (39 + wisp_phase, 56), (40 + wisp_phase, 54)], fill=(139, 118, 217, 255))
        
        sheet.paste(f, (i * fw, 0))
    return sheet

save_asset("hero", "shadow_clone_idle.png", build_shadow_clone_idle())


def build_shadow_clone_fire():
    # 64x64, 4 frames @ 12 fps, anchor [32, 60]
    fw, fh = 64, 64
    frames = 4
    sheet = Image.new("RGBA", (fw * frames, fh), TRANSPARENT)
    
    # Base diver from hero_stand_pistol cropped with [8, 16] offset to match anchor [32, 60]
    for i in range(frames):
        src_f = hero_stand_pistol_img.crop((i * 80 + 8, 16, i * 80 + 72, 80))
        f = Image.new("RGBA", (fw, fh), TRANSPARENT)
        
        # Color remap to Obsidian
        for y in range(fh):
            for x in range(fw):
                px = src_f.getpixel((x, y))
                if px[3] > 0:
                    lum = (px[0] * 299 + px[1] * 587 + px[2] * 114) // 1000
                    if 12 <= y <= 16 and 28 <= x <= 36 and px[1] > px[0] + 40:
                        c = (124, 245, 208, 255)
                    elif lum < 35:
                        c = INK
                    elif lum < 70:
                        c = (21, 19, 36, 255)
                    elif lum < 120:
                        c = (42, 37, 62, 255)
                    elif lum < 180:
                        c = (62, 56, 117, 255)
                    else:
                        c = (139, 118, 217, 255)
                    f.putpixel((x, y), c)
                    
        d = ImageDraw.Draw(f)
        # Recoil kickback + muzzle flash on frame 0 & 1
        if i == 0:
            # Brilliant muzzle flash burst at barrel tip (approx x=50, y=36)
            d.ellipse([50, 32, 60, 42], fill=(255, 224, 58, 255), outline=INK, width=1)
            d.point([(61, 37), (55, 30), (55, 44)], fill=(255, 138, 26, 255))
        elif i == 1:
            # Cavitation bubble puff
            d.ellipse([53, 34, 58, 40], outline=(124, 245, 208, 255), width=1)
            
        sheet.paste(f, (i * fw, 0))
    return sheet

save_asset("hero", "shadow_clone_fire.png", build_shadow_clone_fire())


# -------------------------------------------------------------
# 4. HIGH-DETAIL ICONS & PARTICLES
# -------------------------------------------------------------
def build_detailed_rewind_icon():
    im = Image.new("RGBA", (32, 32), TRANSPARENT)
    d = ImageDraw.Draw(im)
    
    # Octagonal Titanium Beveled Chassis
    chassis_poly = [(8, 2), (23, 2), (29, 8), (29, 23), (23, 29), (8, 29), (2, 23), (2, 8)]
    d.polygon(chassis_poly, fill=(35, 32, 85, 255), outline=INK)
    # Corner screw studs
    for sx, sy in [(8, 4), (23, 4), (27, 8), (27, 23), (23, 27), (8, 27), (4, 23), (4, 8)]:
        d.point([(sx, sy)], fill=(127, 230, 255, 255))
        
    # Top Crown Plunger
    d.rectangle([13, 0, 18, 3], fill=(94, 107, 138, 255), outline=INK, width=1)
    d.line([14, 1, 17, 1], fill=(255, 224, 58, 255))
    
    # Recessed Dark OLED Dial
    d.ellipse([5, 5, 26, 26], fill=(11, 10, 31, 255), outline=(47, 43, 107, 255), width=1)
    
    # Outer Tachymeter Amber Dial Ring
    d.arc([7, 7, 24, 24], start=0, end=360, fill=(240, 168, 48, 255), width=1)
    # Cardinal tick marks
    d.point([(16, 7), (16, 24), (7, 16), (24, 16)], fill=(255, 224, 58, 255))
    d.point([(10, 10), (21, 10), (10, 21), (21, 21)], fill=(255, 138, 26, 255))
    
    # High-Tech Holographic Reverse Chevrons (<<)
    d.polygon([(14, 12), (10, 16), (14, 20)], outline=(255, 224, 58, 255), fill=(240, 168, 48, 255))
    d.polygon([(20, 12), (16, 16), (20, 20)], outline=(255, 224, 58, 255), fill=(240, 168, 48, 255))
    
    # Leaking Cyan Tachyon Particles
    d.point([(3, 3), (28, 4), (28, 28), (4, 28), (11, 8), (21, 23)], fill=(124, 245, 208, 255))
    return im

save_asset("icons", "icon_rewind-rift.png", build_detailed_rewind_icon())


def build_detailed_bloodrush_icon():
    im = Image.new("RGBA", (32, 32), TRANSPARENT)
    d = ImageDraw.Draw(im)
    
    # Damascus Steel Hooked Sickle Blade
    blade_poly = [(4, 27), (8, 24), (16, 17), (23, 10), (27, 4), (26, 7), (21, 14), (13, 22), (6, 28)]
    d.polygon(blade_poly, fill=(205, 191, 174, 255), outline=INK)
    # Damascus ripples & razor edge
    d.line([(26, 5), (22, 11), (15, 18), (7, 26)], fill=(255, 255, 255, 255), width=1)
    d.line([(24, 8), (18, 15), (10, 23)], fill=(94, 107, 138, 255), width=1)
    
    # Spine hook barb
    d.polygon([(23, 10), (26, 10), (23, 13)], fill=(94, 107, 138, 255), outline=INK)
    
    # Brass Bolster & Rivets
    d.rectangle([3, 26, 7, 29], fill=(240, 168, 48, 255), outline=INK, width=1)
    d.point([(5, 27)], fill=(255, 224, 58, 255))
    
    # Trailing Arterial Blood Droplet Chain with Glints
    drops = [(28, 3, 2), (25, 2, 2), (29, 9, 3), (26, 16, 2), (22, 22, 2)]
    for bx, by, br in drops:
        d.ellipse([bx - br, by - br, bx + br, by + br], fill=(224, 32, 32, 255), outline=INK, width=1)
        d.point([(bx - 1, by - 1)], fill=(255, 255, 255, 255))
        
    return im

save_asset("icons", "icon_bloodrush.png", build_detailed_bloodrush_icon())


# -------------------------------------------------------------
# 5. CYBERPUNK TACHYMETER RIFT PORTAL (fx/rift_portal.png)
# -------------------------------------------------------------
def build_detailed_rift_portal():
    fw, fh = 48, 48
    frames = 8
    sheet = Image.new("RGBA", (fw * frames, fh), TRANSPARENT)
    cx, cy = fw // 2, fh // 2
    
    for i in range(frames):
        f = Image.new("RGBA", (fw, fh), TRANSPARENT)
        d = ImageDraw.Draw(f)
        ang = -(i * (2 * math.pi / frames)) # Turning counter-clockwise!
        
        # Outer Tachymeter Dial Ring
        d.ellipse([cx - 21, cy - 21, cx + 21, cy + 21], outline=(240, 168, 48, 255), width=2)
        # Inner Horizon
        d.ellipse([cx - 15, cy - 15, cx + 15, cy + 15], fill=(11, 10, 31, 255), outline=(255, 138, 26, 255), width=1)
        
        # Rotating Tick Marks (8 radial ticks)
        for t_idx in range(8):
            a = ang + t_idx * (math.pi / 4)
            x1 = cx + math.cos(a) * 16
            y1 = cy + math.sin(a) * 16
            x2 = cx + math.cos(a) * 20
            y2 = cy + math.sin(a) * 20
            d.line([x1, y1, x2, y2], fill=(255, 224, 58, 255), width=1)
            
        # Center Tachyon Vortex Core
        for a_step in range(4):
            v_ang = ang * 2 + a_step * (math.pi / 2)
            vx = cx + math.cos(v_ang) * 9
            vy = cy + math.sin(v_ang) * 9
            d.line([cx, cy, vx, vy], fill=(124, 245, 208, 255), width=1)
            d.point([(int(vx), int(vy))], fill=(255, 255, 255, 255))
            
        sheet.paste(f, (i * fw, 0))
    return sheet

save_asset("fx", "rift_portal.png", build_detailed_rift_portal())

print("\nAll enhanced mythic assets crafted successfully across both repositories!")

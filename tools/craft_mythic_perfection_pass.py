import os, sys, math, json
from PIL import Image, ImageDraw

REPO_ROOTS = [
    "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab",
    "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab/.claude/worktrees/mythics"
]

INK = (7, 6, 15, 255)         # #07060F
TRANS = (0, 0, 0, 0)

MAIN_ASSETS = os.path.join(REPO_ROOTS[0], "assets")
HERO_IDLE_PATH = os.path.join(MAIN_ASSETS, "hero", "hero_s0_idle.png")
HERO_STAND_PISTOL_PATH = os.path.join(MAIN_ASSETS, "hero", "hero_s0_stand_pistol.png")
BLACK_HOLE_PATH = os.path.join(MAIN_ASSETS, "world", "fx_black_hole.png")
SWARMER_PATH = os.path.join(MAIN_ASSETS, "mutants", "swarmer_idle.png")

hero_idle_img = Image.open(HERO_IDLE_PATH).convert("RGBA")
hero_stand_pistol_img = Image.open(HERO_STAND_PISTOL_PATH).convert("RGBA")
black_hole_img = Image.open(BLACK_HOLE_PATH).convert("RGBA")
swarmer_img = Image.open(SWARMER_PATH).convert("RGBA")

def save_asset(subfolder, filename, img):
    for root in REPO_ROOTS:
        out_dir = os.path.join(root, "assets", subfolder)
        os.makedirs(out_dir, exist_ok=True)
        out_path = os.path.join(out_dir, filename)
        img.save(out_path, format="PNG")
        print(f"Saved {os.path.join(subfolder, filename)} to {root}")

# Helper: Add 1px ink outline
def add_outline(src):
    w, h = src.size
    out = Image.new("RGBA", (w, h), TRANS)
    pix_src = src.load()
    pix_out = out.load()
    for y in range(h):
        for x in range(w):
            if pix_src[x, y][3] > 0:
                pix_out[x, y] = pix_src[x, y]
            else:
                has_neighbor = False
                for dy in [-1, 0, 1]:
                    for dx in [-1, 0, 1]:
                        if dx == 0 and dy == 0: continue
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h:
                            if pix_src[nx, ny][3] > 0 and pix_src[nx, ny] != INK:
                                has_neighbor = True
                                break
                    if has_neighbor: break
                if has_neighbor:
                    pix_out[x, y] = INK
    return out


# =============================================================
# 1. RESTORE & ENHANCE FLENSING BLADE ICON (icon_bloodrush.png)
# =============================================================
def build_perfect_bloodrush_icon():
    im = Image.new("RGBA", (32, 32), TRANS)
    pix = im.load()
    
    STEEL_HI = (244, 241, 232, 255)
    STEEL_MID = (148, 160, 184, 255)
    STEEL_SHADE = (94, 107, 138, 255)
    STEEL_DARK = (42, 38, 80, 255)
    
    HANDLE_CORD = (60, 48, 75, 255)
    HANDLE_SHADE = (35, 28, 45, 255)
    BRASS = (255, 194, 51, 255)
    BRASS_SHADE = (180, 120, 30, 255)
    
    BLOOD_GLINT = (255, 163, 180, 255)
    BLOOD_HI = (255, 45, 85, 255)
    BLOOD_MID = (217, 20, 56, 255)
    BLOOD_DARK = (122, 12, 34, 255)
    SWIPE_ARC = (255, 100, 120, 255)
    
    # Pommel
    pix[6, 26] = BRASS
    pix[7, 26] = BRASS_SHADE
    pix[6, 27] = BRASS_SHADE
    
    # Grip shaft
    grip = [(7, 25), (8, 24), (8, 25), (9, 23), (9, 24), (10, 22), (10, 23), (11, 21), (11, 22)]
    for x, y in grip:
        pix[x, y] = HANDLE_CORD if (x + y) % 2 == 0 else HANDLE_SHADE
    
    # Crossguard
    guard = [(11, 19), (12, 20), (13, 21), (10, 21), (12, 19)]
    for x, y in guard:
        pix[x, y] = BRASS
    pix[13, 21] = BRASS_SHADE
    pix[10, 21] = BRASS_SHADE
    
    # Curved Flensing Blade
    blade_spine = [
        (12, 18), (13, 17), (14, 16), (15, 15), (16, 14), (17, 13), 
        (18, 12), (19, 11), (20, 10), (21, 9), (22, 8), (23, 7), (24, 7), (25, 8)
    ]
    for x, y in blade_spine: pix[x, y] = STEEL_HI
        
    blade_core = [
        (13, 18), (14, 17), (15, 16), (16, 15), (17, 14), (18, 13),
        (19, 12), (20, 11), (21, 10), (22, 9), (23, 8), (24, 8)
    ]
    for x, y in blade_core: pix[x, y] = STEEL_MID
        
    blade_under = [
        (14, 18), (15, 17), (16, 16), (17, 15), (18, 14), (19, 13),
        (20, 12), (21, 11), (22, 10), (23, 9)
    ]
    for x, y in blade_under: pix[x, y] = STEEL_SHADE

    blade_edge = [
        (15, 18), (16, 17), (17, 16), (18, 15), (19, 14), (20, 13), (21, 12)
    ]
    for x, y in blade_edge: pix[x, y] = STEEL_DARK

    # Talon Gut Hook (curves down and back)
    hook = [
        (25, 9), (26, 10), (26, 11), (25, 12), (24, 13), (23, 14), (22, 14)
    ]
    for x, y in hook: pix[x, y] = STEEL_HI if y <= 10 else STEEL_MID
    pix[24, 12] = STEEL_MID
    pix[23, 13] = STEEL_SHADE
    pix[22, 14] = STEEL_HI # sharp barb glint!

    # Fresh Blood dripping off the barb
    pix[22, 15] = BLOOD_HI
    pix[22, 16] = BLOOD_MID
    pix[21, 16] = BLOOD_DARK
    pix[21, 17] = BLOOD_MID
    pix[21, 18] = BLOOD_DARK

    # Blood on blade edge
    pix[19, 13] = BLOOD_MID
    pix[20, 12] = BLOOD_HI
    pix[21, 11] = BLOOD_GLINT
    pix[23, 10] = BLOOD_MID

    # Three Blood Droplets Trailing in the Arc
    # Droplet 1 (large, close)
    pix[17, 18] = BLOOD_GLINT
    pix[18, 18] = BLOOD_HI
    pix[17, 19] = BLOOD_MID
    pix[18, 19] = BLOOD_DARK

    # Droplet 2 (mid-arc)
    pix[12, 14] = BLOOD_GLINT
    pix[13, 14] = BLOOD_HI
    pix[12, 15] = BLOOD_MID
    pix[13, 15] = BLOOD_DARK

    # Droplet 3 (trailing)
    pix[7, 15] = BLOOD_HI
    pix[8, 15] = BLOOD_MID
    pix[7, 16] = BLOOD_DARK

    # Kinetic Swipe Arc & Mythic Sparkle
    pix[15, 8] = SWIPE_ARC
    pix[16, 7] = SWIPE_ARC
    pix[18, 6] = SWIPE_ARC
    pix[20, 5] = STEEL_HI
    pix[20, 4] = BLOOD_GLINT
    pix[20, 6] = BLOOD_GLINT
    pix[19, 5] = BLOOD_GLINT
    pix[21, 5] = BLOOD_GLINT

    im = add_outline(im)
    return im

save_asset("icons", "icon_bloodrush.png", build_perfect_bloodrush_icon())


# =============================================================
# 2. CLEAN HELMET RECTANGLES: OBSIDIAN DIVER IDLE & FIRE
# =============================================================
def remap_diver_to_obsidian(src_frame):
    w, h = src_frame.size
    out = Image.new("RGBA", (w, h), TRANS)
    pix_src = src_frame.load()
    pix_out = out.load()
    
    # Exact mint visor color in hero_s0_idle is (124, 245, 208)
    VISOR_MINT = (124, 245, 208, 255)
    OBSIDIAN_CORE = (21, 19, 36, 255)
    OBSIDIAN_PLATE = (42, 37, 62, 255)
    OBSIDIAN_RIM = (62, 56, 117, 255)
    OBSIDIAN_HI = (139, 118, 217, 255)
    
    for y in range(h):
        for x in range(w):
            p = pix_src[x, y]
            if p[3] > 0:
                # Check if this pixel is the actual visor
                if p[0] == 124 and p[1] == 245 and p[2] == 208:
                    pix_out[x, y] = VISOR_MINT
                elif p[0] == 63 and p[1] == 201 and p[2] == 164: # teal suit mid
                    pix_out[x, y] = OBSIDIAN_PLATE
                elif p[0] == 27 and p[1] == 62 and p[2] == 69:   # dark teal shadow
                    pix_out[x, y] = OBSIDIAN_CORE
                else:
                    lum = (p[0] * 299 + p[1] * 587 + p[2] * 114) // 1000
                    if lum < 35:
                        pix_out[x, y] = INK
                    elif lum < 70:
                        pix_out[x, y] = OBSIDIAN_CORE
                    elif lum < 120:
                        pix_out[x, y] = OBSIDIAN_PLATE
                    elif lum < 180:
                        pix_out[x, y] = OBSIDIAN_RIM
                    else:
                        pix_out[x, y] = OBSIDIAN_HI
    return out

def build_perfect_shadow_clone_idle():
    fw, fh = 64, 64
    frames = 6
    sheet = Image.new("RGBA", (fw * frames, fh), TRANS)
    idle_sequence = [0, 1, 2, 3, 2, 1]
    
    for i, seq_idx in enumerate(idle_sequence):
        src_f = hero_idle_img.crop((seq_idx * 64, 0, (seq_idx + 1) * 64, 64))
        f = remap_diver_to_obsidian(src_f)
        
        # Subtle void smoke wisps curling from heels
        d = ImageDraw.Draw(f)
        wisp = (i * 2) % 6
        d.point([(23 - wisp, 56), (24 - wisp, 54), (40 + wisp, 56), (41 + wisp, 54)], fill=(139, 118, 217, 255))
        
        sheet.paste(f, (i * fw, 0))
    return sheet

save_asset("hero", "shadow_clone_idle.png", build_perfect_shadow_clone_idle())


def build_perfect_shadow_clone_fire():
    # 64x64, 4 frames @ 12 fps, anchor [32, 60]
    fw, fh = 64, 64
    frames = 4
    sheet = Image.new("RGBA", (fw * frames, fh), TRANS)
    
    for i in range(frames):
        src_f = hero_stand_pistol_img.crop((i * 80 + 8, 16, i * 80 + 72, 80))
        f = remap_diver_to_obsidian(src_f)
        d = ImageDraw.Draw(f)
        
        # High-Detail Pixel-Art Muzzle Flash and Bolt
        if i == 0:
            # Brilliant 4-point directional plasma muzzle flash at barrel tip (x=50, y=36)
            # White core
            d.rectangle([50, 35, 53, 37], fill=(255, 255, 255, 255))
            # Gold starburst points
            d.point([(49, 36), (54, 36), (51, 34), (51, 38)], fill=(255, 224, 58, 255))
            d.point([(55, 36), (56, 36), (51, 33), (51, 39)], fill=(255, 138, 26, 255))
            # Outgoing laser bolt
            d.rectangle([57, 35, 62, 37], fill=(255, 224, 58, 255))
            d.point([(58, 36), (59, 36), (60, 36)], fill=(255, 255, 255, 255))
        elif i == 1:
            # Cavitation bubble displacement + spark motes
            d.ellipse([51, 34, 55, 38], outline=(124, 245, 208, 255), width=1)
            d.point([(58, 33), (60, 36), (57, 39)], fill=(255, 224, 58, 255))
        elif i == 2:
            # Soft trailing gas wisp
            d.point([(52, 35), (53, 36), (54, 35)], fill=(139, 118, 217, 255))
            
        sheet.paste(f, (i * fw, 0))
    return sheet

save_asset("hero", "shadow_clone_fire.png", build_perfect_shadow_clone_fire())


# =============================================================
# 3. CLEAN HELMET ON REWIND RIFT PATH HOLOGRAM (fx/recall_ghost.png)
# =============================================================
def build_perfect_recall_ghost():
    fw, fh = 64, 64
    frames = 3
    sheet = Image.new("RGBA", (fw * frames, fh), TRANS)
    diver_f0 = hero_idle_img.crop((0, 0, 64, 64))
    
    AMBER_HI = (255, 224, 58, 255)    # Luminous Gold
    AMBER_MID = (240, 168, 48, 255)   # Tachymeter Amber
    AMBER_CORE = (255, 138, 26, 255)  # Blaze Orange
    AMBER_DARK = (180, 70, 0, 255)    # Deep Amber Shadow
    
    for f_idx in range(frames):
        f = Image.new("RGBA", (fw, fh), TRANS)
        for y in range(fh):
            # Scanline modulation
            scan_active = True
            if f_idx == 0 and y % 3 == 2: scan_active = False
            elif f_idx == 1 and y % 2 == 1: scan_active = False
            elif f_idx == 2 and y % 3 != 0: scan_active = False
            
            for x in range(fw):
                px = diver_f0.getpixel((x, y))
                if px[3] > 0 and scan_active:
                    # Dither check for age
                    if f_idx == 1 and (x + y) % 2 == 1: continue
                    if f_idx == 2 and (x * 3 + y * 2) % 4 != 0: continue
                    
                    # Visor gets glowing gold amber highlight seamlessly
                    if px[0] == 124 and px[1] == 245 and px[2] == 208:
                        color = AMBER_HI
                    else:
                        lum = (px[0] * 299 + px[1] * 587 + px[2] * 114) // 1000
                        if lum > 170: color = AMBER_HI
                        elif lum > 110: color = AMBER_MID
                        elif lum > 60: color = AMBER_CORE
                        else: color = AMBER_DARK
                        
                    f.putpixel((x, y), color)
                    
        # Holographic projection base emitter
        d = ImageDraw.Draw(f)
        bw = 14 - f_idx * 4
        d.line([32 - bw, 60, 32 + bw, 60], fill=AMBER_HI if f_idx == 0 else AMBER_MID, width=1)
        sheet.paste(f, (f_idx * fw, 0))
    return sheet

save_asset("fx", "recall_ghost.png", build_perfect_recall_ghost())


# =============================================================
# 4. HIGH-DETAIL REWIND RIFT SNAP FLASH (fx/recall_arrive.png)
# =============================================================
def build_perfect_recall_arrive():
    fw, fh = 64, 64
    frames = 6
    sheet = Image.new("RGBA", (fw * frames, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    GOLD = (255, 224, 58, 255)
    AMBER = (255, 138, 26, 255)
    CYAN = (124, 245, 208, 255)
    WHITE = (255, 255, 255, 255)
    
    # Frame 0: Tachyon coordinate convergence
    f0 = Image.new("RGBA", (fw, fh), TRANS)
    d0 = ImageDraw.Draw(f0)
    for ang in [0, 45, 90, 135, 180, 225, 270, 315]:
        rad = math.radians(ang)
        x1 = cx + math.cos(rad) * 22
        y1 = cy + math.sin(rad) * 22
        x2 = cx + math.cos(rad) * 8
        y2 = cy + math.sin(rad) * 8
        d0.line([x1, y1, x2, y2], fill=GOLD if ang % 90 == 0 else CYAN, width=1)
    sheet.paste(f0, (0, 0))
    
    # Frame 1: Violent 8-point compass starburst snap
    f1 = Image.new("RGBA", (fw, fh), TRANS)
    d1 = ImageDraw.Draw(f1)
    # White diamond core
    d1.polygon([(cx - 7, cy), (cx, cy - 7), (cx + 7, cy), (cx, cy + 7)], fill=WHITE, outline=INK)
    # 4 major cardinal spikes
    d1.line([cx - 24, cy, cx + 24, cy], fill=GOLD, width=2)
    d1.line([cx, cy - 24, cx, cy + 24], fill=GOLD, width=2)
    # 4 diagonal cyan rays
    for ang in [45, 135, 225, 315]:
        rad = math.radians(ang)
        d1.line([cx, cy, cx + math.cos(rad) * 16, cy + math.sin(rad) * 16], fill=CYAN, width=1)
    sheet.paste(f1, (fw, 0))
    
    # Frame 2: Expanding radial shockwave ring + 12 sparks
    f2 = Image.new("RGBA", (fw, fh), TRANS)
    d2 = ImageDraw.Draw(f2)
    d2.ellipse([cx - 16, cy - 16, cx + 16, cy + 16], outline=GOLD, width=2)
    for i in range(12):
        rad = i * (math.pi / 6)
        sx = cx + math.cos(rad) * 22
        sy = cy + math.sin(rad) * 22
        d2.point([(int(sx), int(sy))], fill=WHITE if i % 2 == 0 else AMBER)
    sheet.paste(f2, (2 * fw, 0))
    
    # Frame 3: Displacement ripple ring
    f3 = Image.new("RGBA", (fw, fh), TRANS)
    d3 = ImageDraw.Draw(f3)
    d3.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], outline=AMBER, width=1)
    sheet.paste(f3, (3 * fw, 0))
    
    # Frame 4: Dispersing motes
    f4 = Image.new("RGBA", (fw, fh), TRANS)
    d4 = ImageDraw.Draw(f4)
    for rad, dist in [(0.4, 26), (1.8, 28), (3.2, 25), (4.7, 27)]:
        d4.point([(int(cx + math.cos(rad) * dist), int(cy + math.sin(rad) * dist))], fill=CYAN)
    sheet.paste(f4, (4 * fw, 0))
    
    # Frame 5: Dissipated faint motes
    f5 = Image.new("RGBA", (fw, fh), TRANS)
    d5 = ImageDraw.Draw(f5)
    d5.point([(cx - 15, cy - 12), (cx + 18, cy + 14)], fill=AMBER)
    sheet.paste(f5, (5 * fw, 0))
    
    return sheet

save_asset("fx", "recall_arrive.png", build_perfect_recall_arrive())


# =============================================================
# 5. HIGH-DETAIL SHADOW LEGION CLONE DISSOLVE (fx/clone_fade.png)
# =============================================================
def build_perfect_clone_fade():
    fw, fh = 64, 64
    frames = 6
    sheet = Image.new("RGBA", (fw * frames, fh), TRANS)
    diver_f0 = hero_idle_img.crop((0, 0, 64, 64))
    obsidian_diver = remap_diver_to_obsidian(diver_f0)
    
    PURPLE_CORE = (192, 107, 255, 255)
    PURPLE_MID = (139, 118, 217, 255)
    VOID_DARK = (42, 37, 62, 255)
    CYAN_SPARK = (124, 245, 208, 255)
    
    # Frame 0: Boots sublimating into dark smoke
    f0 = obsidian_diver.copy()
    d0 = ImageDraw.Draw(f0)
    # Erase bottom feet & replace with upward smoke
    for y in range(54, 62):
        for x in range(20, 44):
            if f0.getpixel((x, y))[3] > 0 and (x + y) % 2 == 0:
                f0.putpixel((x, y), TRANS)
    for sx, sy in [(22, 53), (25, 51), (38, 52), (41, 50)]:
        d0.point([(sx, sy)], fill=PURPLE_MID)
    sheet.paste(f0, (0, 0))
    
    # Frame 1: Lower half dissolved, torso fragmenting
    f1 = obsidian_diver.copy()
    d1 = ImageDraw.Draw(f1)
    for y in range(40, 64):
        for x in range(16, 48):
            f1.putpixel((x, y), TRANS)
    # Billowing smoke vortices in lower half
    for cy_s, r in [(46, 10), (52, 14)]:
        d1.ellipse([32 - r, cy_s - r//2, 32 + r, cy_s + r//2], fill=VOID_DARK, outline=INK)
    sheet.paste(f1, (fw, 0))
    
    # Frame 2: Torso gone, helmet & shoulders dissolving into cyan embers
    f2 = Image.new("RGBA", (fw, fh), TRANS)
    d2 = ImageDraw.Draw(f2)
    # Remaining helmet shards
    for y in range(6, 22):
        for x in range(22, 42):
            px = obsidian_diver.getpixel((x, y))
            if px[3] > 0 and (x + y * 2) % 3 != 0:
                f2.putpixel((x, y), px)
    # Smoke cloud in mid
    d2.ellipse([20, 24, 44, 44], fill=VOID_DARK, outline=INK)
    d2.ellipse([26, 18, 38, 30], fill=PURPLE_MID)
    d2.point([(26, 12), (36, 10), (31, 8)], fill=CYAN_SPARK)
    sheet.paste(f2, (2 * fw, 0))
    
    # Frame 3: Billowing cloud of void smoke
    f3 = Image.new("RGBA", (fw, fh), TRANS)
    d3 = ImageDraw.Draw(f3)
    d3.ellipse([16, 16, 48, 48], fill=VOID_DARK, outline=INK)
    d3.ellipse([22, 22, 42, 42], fill=PURPLE_CORE)
    d3.ellipse([26, 26, 38, 38], fill=(77, 63, 99, 255))
    sheet.paste(f3, (3 * fw, 0))
    
    # Frame 4: Dispersing smoke wisps
    f4 = Image.new("RGBA", (fw, fh), TRANS)
    d4 = ImageDraw.Draw(f4)
    for ox, oy, rw, rh in [(20, 20, 10, 6), (36, 18, 12, 7), (24, 34, 14, 8), (38, 32, 10, 6)]:
        d4.ellipse([ox, oy, ox + rw, oy + rh], fill=VOID_DARK)
    sheet.paste(f4, (4 * fw, 0))
    
    # Frame 5: Fading wisps into dark water
    f5 = Image.new("RGBA", (fw, fh), TRANS)
    d5 = ImageDraw.Draw(f5)
    d5.point([(22, 18), (38, 16), (28, 32), (36, 30)], fill=PURPLE_MID)
    sheet.paste(f5, (5 * fw, 0))
    
    return sheet

save_asset("fx", "clone_fade.png", build_perfect_clone_fade())


# =============================================================
# 6. COSMIC DISSIPATION FOR BURPS CLOSING (fx/gut_vortex_close.png)
# (NO CRUDE CIRCLES! Replaced with authentic cosmic shockwave filaments)
# =============================================================
def build_perfect_vortex_close():
    fw, fh = 224, 224
    frames = 6
    sheet = Image.new("RGBA", (fw * frames, fh), TRANS)
    f0_bh = black_hole_img.crop((0, 0, 64, 64))
    cx, cy = fw // 2, fh // 2
    
    # Frames 0-2: Singularity contraction
    sizes = [224, 130, 50]
    for i in range(3):
        sz = sizes[i]
        f = Image.new("RGBA", (fw, fh), TRANS)
        sub = f0_bh.resize((sz, sz), Image.Resampling.NEAREST)
        data = list(sub.getdata())
        clean_data = [(r, g, b, 255 if a >= 128 else 0) for r, g, b, a in data]
        sub.putdata(clean_data)
        ox = (fw - sz) // 2
        oy = (fh - sz) // 2
        f.paste(sub, (ox, oy), sub)
        sheet.paste(f, (i * fw, 0))
        
    # Frame 3: Brilliant white-hot quantum collapse spark (12x12)
    f3 = Image.new("RGBA", (fw, fh), TRANS)
    d3 = ImageDraw.Draw(f3)
    d3.polygon([(cx - 10, cy), (cx, cy - 10), (cx + 10, cy), (cx, cy + 10)], fill=(255, 255, 255, 255), outline=INK)
    d3.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=(255, 255, 255, 255))
    sheet.paste(f3, (3 * fw, 0))
    
    # Frame 4: Cosmic shockwave ring + radiating starlight filaments (NO CIRCLES!)
    f4 = Image.new("RGBA", (fw, fh), TRANS)
    d4 = ImageDraw.Draw(f4)
    # Gravitational shockwave ring
    d4.ellipse([cx - 80, cy - 80, cx + 80, cy + 80], outline=(192, 107, 255, 255), width=2)
    # Spiral starlight filaments radiating outward
    for a_idx in range(16):
        ang = a_idx * (math.pi / 8)
        # Logarithmic spiral curve
        pts = []
        for r in range(20, 75, 5):
            cur_ang = ang + r * 0.03
            pts.append((cx + math.cos(cur_ang) * r, cy + math.sin(cur_ang) * r))
        for p1, p2 in zip(pts[:-1], pts[1:]):
            d4.line([p1, p2], fill=(139, 118, 217, 255), width=1)
        # Starlight speck at tip
        d4.point([pts[-1]], fill=(255, 255, 255, 255))
    sheet.paste(f4, (4 * fw, 0))
    
    # Frame 5: Fading cosmic wake (radius 105) dispersing into the floor
    f5 = Image.new("RGBA", (fw, fh), TRANS)
    d5 = ImageDraw.Draw(f5)
    d5.ellipse([cx - 105, cy - 105, cx + 105, cy + 105], outline=(77, 63, 99, 255), width=1)
    for a_idx in range(12):
        ang = a_idx * (math.pi / 6) + 0.2
        sx = cx + math.cos(ang) * 95
        sy = cy + math.sin(ang) * 95
        d5.point([(int(sx), int(sy))], fill=(139, 118, 217, 255))
    sheet.paste(f5, (5 * fw, 0))
    
    return sheet

save_asset("fx", "gut_vortex_close.png", build_perfect_vortex_close())


# =============================================================
# 7. RECOGNIZABLE SPAGHETTIFIED HELD FOE (fx/vortex_held.png)
# (Recognizable swarmer/mutant stretched by gravitational tidal force)
# =============================================================
def build_perfect_vortex_held():
    fw, fh = 32, 32
    frames = 4
    sheet = Image.new("RGBA", (fw * frames, fh), TRANS)
    f0_sw = swarmer_img.crop((0, 0, 32, 32))
    
    VIOLET_HI = (192, 107, 255, 255)
    VIOLET_MID = (139, 118, 217, 255)
    VIOLET_DARK = (77, 63, 99, 255)
    WHITE = (255, 255, 255, 255)
    
    for f_idx in range(frames):
        f = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(f)
        
        # 1. Left half (x from 2 to 14): Recognizable struggling mutant body & carapace
        for y in range(fh):
            for x in range(2, 15):
                px = f0_sw.getpixel((x, y))
                if px[3] > 0:
                    f.putpixel((x, y), px)
                    
        # 2. Right half (x from 15 to 30): Spaghettified tidal distortion streaming into center (+X)
        jitter = (f_idx * 3) % 5
        # Top stretching tendril
        d.line([14, 11, 26 + (f_idx % 3), 15], fill=VIOLET_HI, width=2)
        d.point([(27 + (f_idx % 3), 15)], fill=WHITE)
        # Mid stretching core (torso pulled into point)
        d.line([14, 16, 29, 16], fill=VIOLET_MID, width=2)
        d.line([20, 16, 31, 16], fill=WHITE, width=1)
        # Bottom stretching tendril
        d.line([14, 21, 25 + jitter, 17], fill=VIOLET_HI, width=2)
        d.point([(26 + jitter, 17)], fill=WHITE)
        
        # Gravitational compression contour across the torso
        d.line([12, 10, 14, 22], fill=VIOLET_HI, width=1)
        
        sheet.paste(f, (f_idx * fw, 0))
    return sheet

save_asset("fx", "vortex_held.png", build_perfect_vortex_held())

print("\nAll refined assets crafted successfully!")

#!/usr/bin/env python3
"""
Batch 0: Brighter Plasma Rifle Accents
Redraws/brightens glowing plasma accents on all 6 plasma rifle sheets to
plasma orange #FF8A1A -> hot white #FFFFFF.
Strict guardrails:
- 100% binary alpha {0, 255}
- 0 prohibited colors (#7CF5D0 mint reserved for diver, #F4E04D prohibited)
- Exact dimensions, frame counts, anchors, and muzzle offsets preserved.
"""

from PIL import Image
import os

BASE_DIR = '/Users/mathewbudnik/daily-lab'

# 1. assets/hero/gun_rifle.png (720x48, 15 frames of 48x48)
def update_gun_rifle():
    p = os.path.join(BASE_DIR, 'assets/hero/gun_rifle.png')
    img = Image.open(p).convert('RGBA')
    color_map = {
        (180, 255, 255, 255): (255, 255, 255, 255), # hot white core
        (124, 245, 208, 255): (254, 215, 60, 255),  # flame yellow-gold (#FED73C)
        (0, 240, 255, 255):   (255, 138, 26, 255),  # plasma orange (#FF8A1A)
        (63, 201, 164, 255):  (234, 88, 12, 255),   # deep fiery orange (#EA580C)
    }
    out = img.copy()
    for y in range(out.height):
        for x in range(out.width):
            c = out.getpixel((x, y))
            if c in color_map:
                out.putpixel((x, y), color_map[c])
    out.save(p)
    print(f"Updated {p}: size={out.size}")

# 2. assets/hero/hero_weapon_plasma_rifle.png (56x25, 1 frame, anchor [14, 12], muzzle [55, 5])
def update_weapon_plasma_rifle():
    p = os.path.join(BASE_DIR, 'assets/hero/hero_weapon_plasma_rifle.png')
    img = Image.open(p).convert('RGBA')
    out = img.copy()
    
    # Palette
    HOT_WHITE   = (255, 255, 255, 255) # #FFFFFF
    FLAME_GOLD  = (254, 215, 60, 255)  # #FED73C
    PLASMA_ORANGE = (255, 138, 26, 255) # #FF8A1A
    DEEP_ORANGE = (234, 88, 12, 255)   # #EA580C
    EMBER_RED   = (220, 38, 38, 255)   # #DC2626
    
    # Scope sight (x=26, y=1..2)
    out.putpixel((26, 1), HOT_WHITE)
    out.putpixel((26, 2), PLASMA_ORANGE)
    
    # Scope front aperture ring
    out.putpixel((25, 1), FLAME_GOLD)
    out.putpixel((27, 1), PLASMA_ORANGE)
    
    # Upper plasma cell/conduit: y=6, x=17..31
    # x=17: deep orange connector, x=18..19: orange, x=20: gold, x=21..27: white, x=28..29: gold, x=30..31: orange
    conduit_map = {
        17: DEEP_ORANGE,
        18: PLASMA_ORANGE,
        19: PLASMA_ORANGE,
        20: FLAME_GOLD,
        21: HOT_WHITE,
        22: HOT_WHITE,
        23: HOT_WHITE,
        24: HOT_WHITE,
        25: HOT_WHITE,
        26: HOT_WHITE,
        27: HOT_WHITE,
        28: FLAME_GOLD,
        29: FLAME_GOLD,
        30: PLASMA_ORANGE,
        31: PLASMA_ORANGE,
    }
    for x, col in conduit_map.items():
        out.putpixel((x, 6), col)
        
    # Barrel coils (row 7: x=32, 36..38, 40..41, 44..45, 48..49)
    out.putpixel((32, 7), DEEP_ORANGE)
    
    # Coil 1: 36..38
    out.putpixel((36, 7), PLASMA_ORANGE)
    out.putpixel((37, 7), HOT_WHITE)
    out.putpixel((38, 7), DEEP_ORANGE)
    
    # Coil 2: 40..41
    out.putpixel((40, 7), PLASMA_ORANGE)
    out.putpixel((41, 7), HOT_WHITE)
    out.putpixel((41, 5), FLAME_GOLD)
    
    # Coil 3: 44..45
    out.putpixel((44, 7), PLASMA_ORANGE)
    out.putpixel((45, 7), HOT_WHITE)
    
    # Coil 4: 48..49
    out.putpixel((48, 7), PLASMA_ORANGE)
    out.putpixel((49, 7), HOT_WHITE)
    
    # Barrel top glints: y=5, x=47..49
    out.putpixel((47, 5), FLAME_GOLD)
    out.putpixel((48, 5), PLASMA_ORANGE)
    out.putpixel((49, 5), DEEP_ORANGE)
    
    # Lower receiver cell: y=11, x=15..21
    out.putpixel((15, 11), DEEP_ORANGE)
    out.putpixel((17, 11), PLASMA_ORANGE)
    out.putpixel((18, 11), FLAME_GOLD)
    out.putpixel((19, 11), HOT_WHITE)
    out.putpixel((20, 11), FLAME_GOLD)
    out.putpixel((21, 11), PLASMA_ORANGE)
    
    # Receiver charge gauge: y=8..10, x=14
    out.putpixel((14, 8), DEEP_ORANGE)
    out.putpixel((14, 9), PLASMA_ORANGE)
    out.putpixel((14, 10), FLAME_GOLD)
    
    # Power vent & grip coupling: y=13 x=24, y=17 x=31
    out.putpixel((24, 13), PLASMA_ORANGE)
    out.putpixel((31, 17), PLASMA_ORANGE)
    
    # Muzzle emitter rings: x=49..50
    out.putpixel((49, 9), PLASMA_ORANGE)
    out.putpixel((49, 10), FLAME_GOLD)
    out.putpixel((49, 12), DEEP_ORANGE)
    out.putpixel((50, 13), PLASMA_ORANGE)
    out.putpixel((50, 14), PLASMA_ORANGE)
    out.putpixel((50, 15), DEEP_ORANGE)
    
    out.save(p)
    print(f"Updated {p}: size={out.size}")

# 3. assets/hero/hero_menu_pose_rifle.png (160x160)
def update_hero_menu_pose_rifle():
    p = os.path.join(BASE_DIR, 'assets/hero/hero_menu_pose_rifle.png')
    img = Image.open(p).convert('RGBA')
    out = img.copy()
    
    HOT_WHITE     = (255, 255, 255, 255)
    FLAME_GOLD    = (254, 215, 60, 255)
    PLASMA_ORANGE = (255, 138, 26, 255)
    DEEP_ORANGE   = (234, 88, 12, 255)
    
    # Sight on rifle: (86-89, 85-86)
    out.putpixel((86, 85), PLASMA_ORANGE)
    out.putpixel((87, 85), HOT_WHITE)
    out.putpixel((89, 85), PLASMA_ORANGE)
    out.putpixel((86, 86), DEEP_ORANGE)
    out.putpixel((87, 86), PLASMA_ORANGE)
    out.putpixel((89, 86), DEEP_ORANGE)
    
    # Chamber glint: (98-99, 90)
    out.putpixel((98, 90), FLAME_GOLD)
    out.putpixel((99, 90), HOT_WHITE)
    
    # Shoulder stock glint: (57, 78)
    out.putpixel((57, 78), PLASMA_ORANGE)
    
    # Barrel coils along y=95-96
    # (92, 95): e0f7fa -> HOT_WHITE
    # (93, 95): 00e5ff -> PLASMA_ORANGE
    # (97, 95): e0f7fa -> FLAME_GOLD
    # (98, 95): 00e5ff -> HOT_WHITE
    # (99, 95): 00e5ff -> PLASMA_ORANGE
    # (102, 95): e0f7fa -> FLAME_GOLD
    # (103, 95): e0f7fa -> HOT_WHITE
    # (104, 95): 00e5ff -> PLASMA_ORANGE
    # (108, 95): e0f7fa -> FLAME_GOLD
    # (109, 95): 00e5ff -> HOT_WHITE
    # (113, 95): e0f7fa -> FLAME_GOLD
    # (114, 95): 00e5ff -> HOT_WHITE
    # (115, 95): 00e5ff -> PLASMA_ORANGE
    # (122-124, 95-96): muzzle emitter
    barrel_map = {
        (92, 95): HOT_WHITE,
        (93, 95): PLASMA_ORANGE,
        (97, 95): FLAME_GOLD,
        (98, 95): HOT_WHITE,
        (99, 95): PLASMA_ORANGE,
        (102, 95): FLAME_GOLD,
        (103, 95): HOT_WHITE,
        (104, 95): PLASMA_ORANGE,
        (108, 95): FLAME_GOLD,
        (109, 95): HOT_WHITE,
        (113, 95): FLAME_GOLD,
        (114, 95): HOT_WHITE,
        (115, 95): PLASMA_ORANGE,
        (122, 95): FLAME_GOLD,
        (123, 95): PLASMA_ORANGE,
        (124, 95): DEEP_ORANGE,
        (122, 96): FLAME_GOLD,
        (123, 96): PLASMA_ORANGE,
        (124, 96): DEEP_ORANGE,
    }
    for pt, col in barrel_map.items():
        out.putpixel(pt, col)
        
    # Plasma cell / magazine: (89-92, 100-106)
    for y in range(100, 107):
        out.putpixel((89, y), DEEP_ORANGE)
        out.putpixel((90, y), FLAME_GOLD if y in [101, 102, 104] else PLASMA_ORANGE)
        out.putpixel((91, y), HOT_WHITE if y in [101, 102, 104] else FLAME_GOLD)
        out.putpixel((92, y), PLASMA_ORANGE)
        
    out.save(p)
    print(f"Updated {p}: size={out.size}")

# 4. assets/hero/hero_s0_stand_rifle.png (320x80, 4 frames of 80x80)
def update_hero_s0_stand_rifle():
    p = os.path.join(BASE_DIR, 'assets/hero/hero_s0_stand_rifle.png')
    img = Image.open(p).convert('RGBA')
    out = img.copy()
    
    HOT_WHITE     = (255, 255, 255, 255)
    FLAME_GOLD    = (254, 215, 60, 255)
    PLASMA_ORANGE = (255, 138, 26, 255)
    DEEP_ORANGE   = (234, 88, 12, 255)
    
    # Stand frames 0..3 have a vertical bob: y_offsets = [0, -1, 0, 1]
    y_offs = [0, -1, 0, 1]
    for f in range(4):
        bx = f * 80
        yo = y_offs[f]
        
        # Sight at receiver:
        out.putpixel((bx + 40, 48 + yo), PLASMA_ORANGE)
        out.putpixel((bx + 41, 48 + yo), FLAME_GOLD)
        
        # Barrel coils:
        # y=52: 43(00e5ff), 45(e0f7fa), 46(7cf5d0), 47(7cf5d0), 50(00e5ff), 52(e0f7fa), 56(00e5ff)
        out.putpixel((bx + 43, 52 + yo), PLASMA_ORANGE)
        out.putpixel((bx + 45, 52 + yo), HOT_WHITE)
        out.putpixel((bx + 46, 52 + yo), FLAME_GOLD)
        out.putpixel((bx + 47, 52 + yo), PLASMA_ORANGE)
        out.putpixel((bx + 50, 52 + yo), HOT_WHITE)
        out.putpixel((bx + 52, 52 + yo), FLAME_GOLD)
        out.putpixel((bx + 56, 52 + yo), PLASMA_ORANGE)
        
        # y=53: coils bottom (0891b2 / 00e5ff) -> DEEP_ORANGE / PLASMA_ORANGE
        out.putpixel((bx + 43, 53 + yo), DEEP_ORANGE)
        out.putpixel((bx + 45, 53 + yo), DEEP_ORANGE)
        out.putpixel((bx + 50, 53 + yo), DEEP_ORANGE)
        out.putpixel((bx + 52, 53 + yo), DEEP_ORANGE)
        out.putpixel((bx + 56, 53 + yo), DEEP_ORANGE)
        
        # Magazine / plasma cell: (41..42, 55..57)
        for my in range(55, 58):
            out.putpixel((bx + 41, my + yo), FLAME_GOLD if my == 56 else PLASMA_ORANGE)
            out.putpixel((bx + 42, my + yo), HOT_WHITE if my == 56 else FLAME_GOLD)
            
    out.save(p)
    print(f"Updated {p}: size={out.size}")

# 5. assets/hero/hero_s0_armed_rifle.png (320x80, 4 frames of 80x80)
def update_hero_s0_armed_rifle():
    p = os.path.join(BASE_DIR, 'assets/hero/hero_s0_armed_rifle.png')
    img = Image.open(p).convert('RGBA')
    out = img.copy()
    
    HOT_WHITE     = (255, 255, 255, 255)
    FLAME_GOLD    = (254, 215, 60, 255)
    PLASMA_ORANGE = (255, 138, 26, 255)
    DEEP_ORANGE   = (234, 88, 12, 255)
    
    # Frames 0..3 y-offsets: frame 0: 0, frame 1: -1, frame 2: -1, frame 3: 0
    y_offs = [0, -1, -1, 0]
    for f in range(4):
        bx = f * 80
        yo = y_offs[f]
        
        # Sight: (41, 34), (43, 34)
        out.putpixel((bx + 41, 34 + yo), FLAME_GOLD)
        out.putpixel((bx + 43, 34 + yo), PLASMA_ORANGE)
        
        # Barrel coils:
        # y=40: 45, 46, 49, 50, 53, 54, 57, 58, 61, 62 (#0891b2) -> DEEP_ORANGE
        for cx in [45, 46, 49, 50, 53, 54, 57, 58, 61, 62]:
            out.putpixel((bx + cx, 40 + yo), DEEP_ORANGE)
            
        # y=41: 46(d9fff3), 49(e0f7fa), 50(00e5ff), 53(e0f7fa), 54(00e5ff), 57(e0f7fa), 58(00e5ff), 61(e0f7fa), 62(00e5ff)
        out.putpixel((bx + 46, 41 + yo), FLAME_GOLD)
        out.putpixel((bx + 49, 41 + yo), HOT_WHITE)
        out.putpixel((bx + 50, 41 + yo), PLASMA_ORANGE)
        out.putpixel((bx + 53, 41 + yo), HOT_WHITE)
        out.putpixel((bx + 54, 41 + yo), PLASMA_ORANGE)
        out.putpixel((bx + 57, 41 + yo), HOT_WHITE)
        out.putpixel((bx + 58, 41 + yo), PLASMA_ORANGE)
        out.putpixel((bx + 61, 41 + yo), HOT_WHITE)
        out.putpixel((bx + 62, 41 + yo), PLASMA_ORANGE)
        
        # y=42: 49..62 (#0891b2) -> DEEP_ORANGE
        for cx in [49, 50, 53, 54, 57, 58, 61, 62]:
            out.putpixel((bx + cx, 42 + yo), DEEP_ORANGE)
            
        # Magazine: (43..45, 45..49)
        for my in [45, 46, 48, 49]:
            out.putpixel((bx + 43, my + yo), DEEP_ORANGE)
            out.putpixel((bx + 44, my + yo), HOT_WHITE if my in [46, 48] else FLAME_GOLD)
            out.putpixel((bx + 45, my + yo), PLASMA_ORANGE)
            
    out.save(p)
    print(f"Updated {p}: size={out.size}")

# 6. assets/hero/hero_s0_walk_rifle.png (480x80, 6 frames of 80x80)
def update_hero_s0_walk_rifle():
    p = os.path.join(BASE_DIR, 'assets/hero/hero_s0_walk_rifle.png')
    img = Image.open(p).convert('RGBA')
    out = img.copy()
    
    HOT_WHITE     = (255, 255, 255, 255)
    FLAME_GOLD    = (254, 215, 60, 255)
    PLASMA_ORANGE = (255, 138, 26, 255)
    DEEP_ORANGE   = (234, 88, 12, 255)
    
    # Walk frames 0..5 y-offsets: frame 0: 0, 1: 1, 2: 0, 3: 0, 4: 1, 5: 0
    y_offs = [0, 1, 0, 0, 1, 0]
    for f in range(6):
        bx = f * 80
        yo = y_offs[f]
        
        # Sight:
        out.putpixel((bx + 40, 48 + yo), PLASMA_ORANGE)
        out.putpixel((bx + 41, 48 + yo), FLAME_GOLD)
        
        # Barrel coils:
        out.putpixel((bx + 43, 52 + yo), PLASMA_ORANGE)
        out.putpixel((bx + 45, 52 + yo), HOT_WHITE)
        out.putpixel((bx + 46, 52 + yo), FLAME_GOLD)
        out.putpixel((bx + 47, 52 + yo), PLASMA_ORANGE)
        out.putpixel((bx + 50, 52 + yo), HOT_WHITE)
        out.putpixel((bx + 52, 52 + yo), FLAME_GOLD)
        out.putpixel((bx + 56, 52 + yo), PLASMA_ORANGE)
        
        out.putpixel((bx + 43, 53 + yo), DEEP_ORANGE)
        out.putpixel((bx + 45, 53 + yo), DEEP_ORANGE)
        out.putpixel((bx + 50, 53 + yo), DEEP_ORANGE)
        out.putpixel((bx + 52, 53 + yo), DEEP_ORANGE)
        out.putpixel((bx + 56, 53 + yo), DEEP_ORANGE)
        
        # Magazine:
        for my in range(55, 58):
            out.putpixel((bx + 41, my + yo), FLAME_GOLD if my == 56 else PLASMA_ORANGE)
            out.putpixel((bx + 42, my + yo), HOT_WHITE if my == 56 else FLAME_GOLD)
            
    out.save(p)
    print(f"Updated {p}: size={out.size}")

def main():
    print("Crafting Batch 0: Brighter Plasma Rifle Accents...")
    update_gun_rifle()
    update_weapon_plasma_rifle()
    update_hero_menu_pose_rifle()
    update_hero_s0_stand_rifle()
    update_hero_s0_armed_rifle()
    update_hero_s0_walk_rifle()
    print("Batch 0 craft complete!")

if __name__ == '__main__':
    main()

import os, sys
from PIL import Image
sys.path.append("tools")
from check_diver import detail, body, opaque, hist, DIRS, LIMITS, ANCHOR, STAND_HEIGHT, HEIGHT_TOL, OUTLINE, PALETTE

from craft_model_sheet_d0 import (
    C_OUTLINE, C_SHADOW_DK, C_UNDER_DK, C_UNDER_TEAL,
    C_MINT_SHADE, C_MINT_HI, C_LAV_HI, C_LAV_SHADE, C_LAV_DK,
    C_VISOR_HI, C_VISOR_SH, C_GLINT, snap_palette, enforce_outline, build_pose_se
)

se = build_pose_se()
print("Pose SE detail:", detail(se, body(opaque(se))))

def add_surface_texture(im, dither_mint=True, rib_tank=True, weave_under=True):
    w, h = im.size
    pix = im.load()
    out = im.copy()
    opix = out.load()
    
    for y in range(h):
        for x in range(w):
            c = pix[x, y]
            if c[3] == 0 or c[:3] in [(11, 10, 31), (255, 255, 255)]:
                continue
            
            # 1. Tank / rebreather ribbing
            if rib_tank and c[:3] in [(185, 164, 255), (139, 118, 217), (139, 133, 184)]:
                # Alternate ribbed horizontal bands
                if y % 2 == 0:
                    if c[:3] == (185, 164, 255): opix[x, y] = C_LAV_SHADE
                    elif c[:3] == (139, 118, 217): opix[x, y] = C_LAV_DK
                else:
                    if c[:3] == (139, 118, 217) and x % 2 == 0: opix[x, y] = C_LAV_HI
            
            # 2. Mint armor dithering / panel detail
            elif dither_mint and c[:3] in [(124, 245, 208), (63, 201, 164)]:
                # Dither boundary or add subtle texture
                if c[:3] == (63, 201, 164):
                    if (x + y) % 3 == 0:
                        opix[x, y] = C_UNDER_TEAL # panel shadow grain
                    elif (x + y) % 2 == 0 and x < 42:
                        opix[x, y] = C_MINT_HI # highlight speck
                elif c[:3] == (124, 245, 208):
                    if (x + y) % 2 == 1 and x > 38:
                        opix[x, y] = C_MINT_SHADE
            
            # 3. Undersuit weave
            elif weave_under and c[:3] in [(42, 37, 62), (27, 62, 69)]:
                if (x + y) % 2 == 0:
                    opix[x, y] = C_UNDER_DK if c[:3] == (27, 62, 69) else C_UNDER_TEAL
    
    out = snap_palette(out)
    out = enforce_outline(out)
    return out

# Let's test on existing model poses
from craft_model_sheet_d0 import build_pose_s, build_pose_e, build_pose_ne, build_pose_n

poses = {
    "s": build_pose_s(se),
    "e": build_pose_e(se),
    "ne": build_pose_ne(se),
    "n": build_pose_n(se),
}

for name, p in poses.items():
    raw_score = detail(p, body(opaque(p)))
    enriched = add_surface_texture(p)
    rich_score = detail(enriched, body(opaque(enriched)))
    print(f"Pose {name}: raw={raw_score:.3f} -> enriched={rich_score:.3f}")

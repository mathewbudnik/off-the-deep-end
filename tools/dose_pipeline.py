#!/usr/bin/env python3
"""
tools/dose_pipeline.py
Sprite processing & verification pipeline for the DOSE Dispensary Machine (DX briefs).

Guardrails:
1. 100% Locked 24-Color Palette (§10.2 of docs/2026-11-07-dose-bible.md).
2. Binary Alpha: Exactly 0 or 255.
3. Mechanical Manipulation Only:
   - Frame cutting / cropping
   - Magenta keying (#FF00FF -> transparent)
   - Palette snapping (weighted Euclidean nearest-neighbor)
   - Grid-snap via majority-vote downscale (Open Decision A, Option 1) vs direct crop (Option 2)
   - Outer outline enforcement (#0B0A1F)
   - Automated quality audit & showcase generation
"""

import os
import sys
from collections import Counter
from PIL import Image, ImageDraw

# Locked 24-color cassette-futurist palette (§10.2)
LOCKED_PALETTE_HEX = [
    # Outline and void
    "#0B0A1F", "#07060F",
    # Indigo housing
    "#15133A", "#232055", "#2F2B6B", "#3A4C8F",
    # Steel highlight
    "#9A96BE", "#D6D3EA",
    # Cream shell
    "#F4F1E8", "#9C93B5", "#6F5A86",
    # Phosphor (peach)
    "#FFB59A", "#B5715F", "#7A4A48",
    # Brass
    "#E8C77A", "#B8863B", "#7A5524", "#4A3018",
    # Glass and frost
    "#9FE8FF", "#5C8FBF",
    # Accents
    "#C2183A", "#FF9EC7", "#FFFFFF",
    # Glove only
    "#7CF5D0", "#3FC9A4", "#D9FFF3",
]

def hex_to_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

LOCKED_PALETTE_RGB = [hex_to_rgb(h) for h in LOCKED_PALETTE_HEX]
LOCKED_PALETTE_SET = set(LOCKED_PALETTE_RGB)

INK_OUTLINE = hex_to_rgb("#0B0A1F")
DARK_VOID = hex_to_rgb("#07060F")
WALL_INDIGO = hex_to_rgb("#15133A")

def is_magenta(r, g, b):
    """Detects magenta / fuchsia keying background with high tolerance."""
    return (r > 160 and b > 160 and g < 110) or (r > 190 and b > 190 and g < 140) or (r > 120 and b > 120 and g < 60)

def nearest_palette_color(r, g, b, allow_mint=False):
    """Finds the closest color in the locked palette using weighted Euclidean distance."""
    best_color = None
    min_dist = float('inf')
    
    # Hero mint colors (indices 23, 24, 25) are reserved for the glove ONLY
    palette = LOCKED_PALETTE_RGB if allow_mint else LOCKED_PALETTE_RGB[:23]
    
    for pr, pg, pb in palette:
        # Weighted RGB distance matching human visual sensitivity
        dr = r - pr
        dg = g - pg
        db = b - pb
        dist = 2 * dr * dr + 4 * dg * dg + 3 * db * db
        if dist < min_dist:
            min_dist = dist
            best_color = (pr, pg, pb)
            
    return best_color

def majority_vote_grid_snap(img, target_w, target_h, allow_mint=False):
    """
    Open Decision A, Option 1:
    Downscale raw generation to target pixel dimensions using cell-by-cell majority vote.
    Does NOT use Lanczos or bilinear blending.
    For each cell corresponding to 1 final pixel, counts pixel votes and picks the dominant palette color.
    """
    img_rgb = img.convert("RGB")
    src_w, src_h = img_rgb.size
    
    cell_w = src_w / target_w
    cell_h = src_h / target_h
    
    out = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    out_pix = out.load()
    src_pix = img_rgb.load()
    
    for ty in range(target_h):
        y_start = int(ty * cell_h)
        y_end = max(y_start + 1, int((ty + 1) * cell_h))
        for tx in range(target_w):
            x_start = int(tx * cell_w)
            x_end = max(x_start + 1, int((tx + 1) * cell_w))
            
            votes = Counter()
            magenta_count = 0
            total_samples = 0
            
            for sy in range(y_start, min(src_h, y_end)):
                for sx in range(x_start, min(src_w, x_end)):
                    total_samples += 1
                    r, g, b = src_pix[sx, sy]
                    if is_magenta(r, g, b):
                        magenta_count += 1
                    else:
                        snapped = nearest_palette_color(r, g, b, allow_mint=allow_mint)
                        votes[snapped] += 1
                        
            # If > 50% of the cell is magenta background, make it transparent
            if magenta_count > (total_samples / 2) or not votes:
                out_pix[tx, ty] = (0, 0, 0, 0)
            else:
                dominant_color, _ = votes.most_common(1)[0]
                out_pix[tx, ty] = (*dominant_color, 255)
                
    return out

def enforce_outer_outline(im):
    """Guarantees boundary pixels against transparency have #0B0A1F outline."""
    w, h = im.size
    pix = im.load()
    out = im.copy()
    out_pix = out.load()
    
    for y in range(h):
        for x in range(w):
            if pix[x, y][3] == 255:
                # Check 4-neighbors for transparency
                has_transparent_neighbor = False
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if nx < 0 or nx >= w or ny < 0 or ny >= h or pix[nx, ny][3] == 0:
                        has_transparent_neighbor = True
                        break
                if has_transparent_neighbor:
                    out_pix[x, y] = (*INK_OUTLINE, 255)
    return out

def audit_sprite(im, name="sprite", allow_mint=False):
    """Runs strict automated validation checks against §10 guardrails."""
    w, h = im.size
    pix = im.load()
    errors = []
    
    used_colors = set()
    non_binary_alpha = 0
    
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a != 0 and a != 255:
                non_binary_alpha += 1
            if a == 255:
                rgb = (r, g, b)
                used_colors.add(rgb)
                if rgb not in LOCKED_PALETTE_SET:
                    errors.append(f"Illegal color {rgb} at ({x}, {y})")
                elif not allow_mint and rgb in {hex_to_rgb("#7CF5D0"), hex_to_rgb("#3FC9A4"), hex_to_rgb("#D9FFF3")}:
                    errors.append(f"Hero mint {rgb} used outside glove at ({x}, {y})")
                    
    if non_binary_alpha > 0:
        errors.append(f"{non_binary_alpha} pixels with non-binary alpha (must be 0 or 255)")
        
    return {
        "name": name,
        "width": w,
        "height": h,
        "used_colors_count": len(used_colors),
        "errors": errors,
        "passed": len(errors) == 0
    }

def create_showcase(sprite, name, scale_factors=(1, 2, 4), bg_color=WALL_INDIGO):
    """Builds a side-by-side review showcase image at 1x, 2x, 4x on wall indigo #15133A."""
    sw, sh = sprite.size
    padding = 16
    
    total_w = sum(sw * s + padding for s in scale_factors) + padding
    total_h = max(sh * s for s in scale_factors) + padding * 2 + 40
    
    showcase = Image.new("RGBA", (total_w, total_h), (*bg_color, 255))
    draw = ImageDraw.Draw(showcase)
    
    draw.text((padding, 8), f"DOSE Review: {name} ({sw}x{sh} at 1x, 2x, 4x)", fill=(244, 241, 232))
    
    cur_x = padding
    for s in scale_factors:
        scaled = sprite.resize((sw * s, sh * s), Image.NEAREST)
        y = padding + 28
        # Draw 1px border box
        draw.rectangle([cur_x - 1, y - 1, cur_x + sw * s, y + sh * s], outline=INK_OUTLINE)
        showcase.paste(scaled, (cur_x, y), scaled)
        draw.text((cur_x, y + sh * s + 4), f"{s}x", fill=(154, 150, 190))
        cur_x += sw * s + padding
        
    return showcase

if __name__ == "__main__":
    print("DOSE Sprite Pipeline loaded successfully.")
    print(f"Locked palette: {len(LOCKED_PALETTE_HEX)} colors registered.")

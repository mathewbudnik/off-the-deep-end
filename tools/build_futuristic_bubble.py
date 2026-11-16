#!/usr/bin/env python3
"""
build_futuristic_bubble.py
Builds an authentic retro 16-bit futuristic hexagonal energy forcefield for Beefcake Gland.
- 6 frames @ 8fps, 104x104 each (total strip 624x104)
- Geodesic hexagonal energy lattice with sci-fi deflection nodes
- Animated sweeping holographic scanline & revolving edge pulses
- Strict PALETTE colors: #07060F (ink), #7CF5D0 (mint), #7FE6FF (cryo), #D9FFF3 (hi), #FFFFFF (specular)
- 100% binary alpha (0 or 255)
"""

import math
from PIL import Image, ImageDraw

FW, FH, N = 104, 104, 6
CX, CY = 52, 52
R_OUTER = 32

# Palette RGB
INK       = (7, 6, 15, 255)       # #07060F
CRYO_DIM  = (47, 43, 107, 255)    # #2F2B6B
CRYO_MID  = (77, 123, 255, 255)   # #4D7BFF
CRYO_NEON = (127, 230, 255, 255)  # #7FE6FF
MINT_MAIN = (124, 245, 208, 255)  # #7CF5D0
MINT_HI   = (217, 255, 243, 255)  # #D9FFF3
WHITE     = (255, 255, 255, 255)  # #FFFFFF

def draw_hex(draw, cx, cy, r, fill=None, outline=None, width=1):
    pts = []
    for i in range(6):
        a = i * math.pi / 3 - math.pi / 6
        pts.append((cx + int(round(r * math.cos(a))), cy + int(round(r * math.sin(a)))))
    if fill:
        draw.polygon(pts, fill=fill)
    if outline:
        for i in range(6):
            draw.line([pts[i], pts[(i + 1) % 6]], fill=outline, width=width)
    return pts

def main():
    strip = Image.new("RGBA", (FW * N, FH), (0, 0, 0, 0))

    # Precalculate hexagonal honeycomb centers inside radius 34
    # Hex size: side length s = 10
    s = 10
    dx = s * 1.73205
    dy = s * 1.5
    
    hex_centers = []
    for row in range(-3, 4):
        for col in range(-3, 4):
            hx = CX + int(round(col * dx + (row % 2) * (dx / 2)))
            hy = CY + int(round(row * dy))
            d = math.hypot(hx - CX, hy - CY)
            if d <= R_OUTER + 2:
                hex_centers.append((hx, hy, d))

    for f in range(N):
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        d = ImageDraw.Draw(frame)

        # 1. Outer geodesic forcefield perimeter ring (12-sided polygonal shield dome)
        num_sides = 12
        outer_pts = []
        for i in range(num_sides):
            a = i * (math.pi * 2 / num_sides)
            # Subtle breathing pulse (0.8px)
            pulse = math.sin(f * (math.pi / 3) + i * 0.5) * 0.8
            r = R_OUTER + pulse
            outer_pts.append((CX + int(round(r * math.cos(a))), CY + int(round(r * math.sin(a)))))

        # Outer Ink Boundary
        for i in range(num_sides):
            p1, p2 = outer_pts[i], outer_pts[(i + 1) % num_sides]
            d.line([p1, p2], fill=INK, width=3)

        # Outer Glowing Energy Rim
        for i in range(num_sides):
            p1, p2 = outer_pts[i], outer_pts[(i + 1) % num_sides]
            col = CRYO_NEON if (i + f) % 2 == 0 else MINT_MAIN
            d.line([p1, p2], fill=col, width=2)

        # 2. Futuristic Hexagonal Energy Honeycomb Grid
        for hx, hy, dist in hex_centers:
            # Draw hex outline
            # Pulse intensity based on vertical scanline position
            scan_y = (CY - R_OUTER) + ((f * 14) % (R_OUTER * 2 + 10))
            is_scanned = abs(hy - scan_y) < 6
            grid_col = MINT_HI if is_scanned else (CRYO_NEON if dist < R_OUTER - 4 else CRYO_MID)
            
            # Subtle internal hex cell wireframe
            draw_hex(d, hx, hy, 6, fill=None, outline=grid_col, width=1)
            
            # Intersection deflector nodes (micro pips)
            if dist < R_OUTER - 2:
                d.point([(hx, hy)], fill=WHITE if is_scanned else MINT_MAIN)

        # 3. Orbiting Peripheral Deflection Nodes (3 emitter brackets)
        for i in range(3):
            node_ang = (i * math.pi * 2 / 3) + f * (math.pi / 6)
            nx = CX + int(round((R_OUTER - 1) * math.cos(node_ang)))
            ny = CY + int(round((R_OUTER - 1) * math.sin(node_ang)))
            # 3x3 emitter diamond
            d.polygon([(nx, ny - 2), (nx + 2, ny), (nx, ny + 2), (nx - 2, ny)], fill=WHITE, outline=INK)

        # 4. Specular Curved Refraction Glint (Top-left high-tech flare)
        glint_pts = [
            (CX - 22, CY - 18), (CX - 18, CY - 22), (CX - 12, CY - 25),
            (CX - 6, CY - 27), (CX + 2, CY - 26)
        ]
        for gx, gy in glint_pts:
            d.point([(gx, gy)], fill=WHITE)
            d.point([(gx + 1, gy), (gx, gy + 1)], fill=MINT_HI)

        # 5. Holographic Sweep Scanline (Futuristic horizontal data wave)
        scan_y = int(CY - R_OUTER + 6 + (f * 9) % (R_OUTER * 2 - 12))
        chord_half = int(math.sqrt(max(0, R_OUTER * R_OUTER - (scan_y - CY) ** 2)) * 0.85)
        if chord_half > 4:
            d.line([(CX - chord_half, scan_y), (CX + chord_half, scan_y)], fill=WHITE, width=1)
            d.point([(CX - chord_half, scan_y), (CX + chord_half, scan_y)], fill=CRYO_NEON)

        strip.paste(frame, (f * FW, 0), frame)

    strip.save("assets/vfx/bubble.png")
    print("Saved futuristic hexagonal bubble shield to assets/vfx/bubble.png (624x104, 6 frames @ 8fps)")

if __name__ == "__main__":
    main()

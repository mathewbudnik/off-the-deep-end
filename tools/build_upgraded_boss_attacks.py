#!/usr/bin/env python3
"""
tools/build_upgraded_boss_attacks.py
Mechanically slices, downscales, quantizes, and builds the 8 upgraded Boss Attack & Combat VFX sheets
to the high-contrast Prism Lens standard:
  1. boss/amalgam_tentacle_idle.png (192x64, 4 frames 48x64)
  2. boss/amalgam_tentacle_erupt.png (384x128, 6 frames 64x128)
  3. boss/amalgam_tentacle_slam.png (288x80, 6 frames 48x80)
  4. boss/tell_cracked_ring.png (384x64, 6 frames 64x64)
  5. boss/pyroclast_magma_glob.png (96x24, 4 frames 24x24)
  6. boss/pyroclast_lava_pool.png (288x48, 6 frames 48x48)
  7. boss/rime_blink_mark.png (384x64, 6 frames 64x64)
  8. boss/fx_glacier_spike.png (288x64, 6 frames 48x64)
"""

import os
import math
from PIL import Image

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)
ASSETS_DIR = os.path.join(PROJECT_ROOT, "assets", "boss")
EXTRACT_DIR = os.path.join(PROJECT_ROOT, "assets", "boss_review", "test_extract")

# PALETTES
PALETTE_AMALGAM = [
    (0, 0, 0, 0),         # Transparent
    (7, 6, 15, 255),      # Chitin outline
    (30, 77, 58, 255),    # Chitin dark (#1E4D3A)
    (56, 138, 106, 255),  # Chitin mid (#388A6A)
    (80, 189, 146, 255),  # Chitin light (#50BD92)
    (140, 255, 0, 255),   # Bio-core (#8CFF00)
    (183, 255, 56, 255),  # Bio-core highlight (#B7FF38)
    (216, 255, 112, 255), # Bio-core specular (#D8FF70)
    (255, 255, 255, 255)  # White glint
]

PALETTE_PYROCLAST = [
    (0, 0, 0, 0),         # Transparent
    (30, 26, 38, 255),    # Basalt dark (#1E1A26)
    (61, 43, 61, 255),    # Basalt mid (#3D2B3D)
    (194, 24, 58, 255),   # Crimson magma (#C2183A)
    (255, 64, 88, 255),   # Bright molten red (#FF4058)
    (255, 138, 26, 255),  # Blaze orange (#FF8A1A)
    (255, 170, 0, 255),   # Flare amber (#FFAA00)
    (255, 224, 58, 255),  # Solar fire yellow (#FFE03A)
    (255, 255, 255, 255)  # White heat spark
]

PALETTE_RIME = [
    (0, 0, 0, 0),         # Transparent
    (7, 6, 15, 255),      # Abyssal outline (#07060F)
    (30, 40, 61, 255),    # Dark slate blue (#1E283D)
    (62, 193, 255, 255),  # Glacial cyan (#3EC1FF)
    (98, 193, 255, 255),  # Bright cyan (#62C1FF)
    (159, 232, 255, 255), # Frost permafrost (#9FE8FF)
    (220, 248, 255, 255), # Pale ice highlight (#DCF8FF)
    (255, 255, 255, 255)  # White diamond glint
]

def quantize_image(im, palette):
    w, h = im.size
    px = im.load()
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out_px = out.load()

    non_trans_palette = [c for c in palette if c[3] > 0]

    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 128:
                out_px[x, y] = (0, 0, 0, 0)
                continue

            # Find nearest palette color
            best_c = None
            best_dist = float('inf')
            for c in non_trans_palette:
                dr = r - c[0]
                dg = g - c[1]
                db = b - c[2]
                dist = dr * dr + dg * dg + db * db
                if dist < best_dist:
                    best_dist = dist
                    best_c = c

            out_px[x, y] = (best_c[0], best_c[1], best_c[2], 255)
    return out

def build_pyroclast_glob():
    print("Building boss/pyroclast_magma_glob.png (96x24, 4 frames 24x24)...")
    raw = Image.open(f"{EXTRACT_DIR}/pyroclast_glob.png")
    # Base glob fitted into 22x22 inside 24x24
    w, h = raw.size
    scale = 20.0 / max(w, h)
    gw, gh = max(1, int(w * scale)), max(1, int(h * scale))
    scaled = raw.resize((gw, gh), Image.BILINEAR)

    sheet = Image.new("RGBA", (96, 24), (0, 0, 0, 0))
    for i in range(4):
        angle = i * 90
        rotated = scaled.rotate(angle, Image.NEAREST, expand=False)
        rx, ry = rotated.size
        px = i * 24 + (24 - rx) // 2
        py = (24 - ry) // 2
        sheet.alpha_composite(rotated, (px, py))

    final = quantize_image(sheet, PALETTE_PYROCLAST)
    final.save(f"{ASSETS_DIR}/pyroclast_magma_glob.png")
    print(f"Saved {ASSETS_DIR}/pyroclast_magma_glob.png")

def build_pyroclast_pool():
    print("Building boss/pyroclast_lava_pool.png (288x48, 6 frames 48x48)...")
    raw_pool = Image.open(f"{EXTRACT_DIR}/pyroclast_pool.png")
    raw_impact = Image.open(f"{EXTRACT_DIR}/pyroclast_impact.png")
    raw_cool = Image.open(f"{EXTRACT_DIR}/pyroclast_cool.png")

    pw, ph = raw_pool.size
    scale = 44.0 / max(pw, ph)
    gw, gh = int(pw * scale), int(ph * scale)
    base_pool = raw_pool.resize((gw, gh), Image.BILINEAR)

    # 6 frames of pulsing/bubbling
    sheet = Image.new("RGBA", (288, 48), (0, 0, 0, 0))
    for i in range(6):
        # subtle breathing scale 0.96 to 1.04
        t = i / 6.0
        breath = 1.0 + 0.04 * math.sin(t * math.pi * 2)
        fw = int(gw * breath)
        fh = int(gh * breath)
        frame_im = base_pool.resize((fw, fh), Image.BILINEAR)

        # Invert slightly or shift center for bubbling sensation
        off_x = int(math.sin(t * math.pi * 2) * 1.5)
        off_y = int(math.cos(t * math.pi * 2) * 1.5)

        x_pos = i * 48 + (48 - fw) // 2 + off_x
        y_pos = (48 - fh) // 2 + off_y
        sheet.alpha_composite(frame_im, (x_pos, y_pos))

    final = quantize_image(sheet, PALETTE_PYROCLAST)
    final.save(f"{ASSETS_DIR}/pyroclast_lava_pool.png")
    print(f"Saved {ASSETS_DIR}/pyroclast_lava_pool.png")

def build_rime_blink():
    print("Building boss/rime_blink_mark.png (384x64, 6 frames 64x64)...")
    raw = Image.open(f"{EXTRACT_DIR}/rime_blink_seal.png")
    rw, rh = raw.size
    scale = 60.0 / max(rw, rh)
    gw, gh = int(rw * scale), int(rh * scale)
    base_seal = raw.resize((gw, gh), Image.BILINEAR)

    sheet = Image.new("RGBA", (384, 64), (0, 0, 0, 0))
    # Frames 0 to 5 represent convergence of tell from faint condensing to locked blinding frost seal
    for i in range(6):
        k = (i + 1) / 6.0 # 0.16 to 1.0
        cur_w = max(4, int(gw * (0.65 + 0.35 * k)))
        cur_h = max(4, int(gh * (0.65 + 0.35 * k)))
        f_im = base_seal.resize((cur_w, cur_h), Image.BILINEAR)

        # Alpha modulation for convergence
        f_alpha = f_im.copy()
        px = f_alpha.load()
        alpha_mult = 0.4 + 0.6 * k
        for y in range(cur_h):
            for x in range(cur_w):
                r, g, b, a = px[x, y]
                px[x, y] = (r, g, b, int(a * alpha_mult))

        x_pos = i * 64 + (64 - cur_w) // 2
        y_pos = (64 - cur_h) // 2
        sheet.alpha_composite(f_alpha, (x_pos, y_pos))

    final = quantize_image(sheet, PALETTE_RIME)
    final.save(f"{ASSETS_DIR}/rime_blink_mark.png")
    print(f"Saved {ASSETS_DIR}/rime_blink_mark.png")

def build_rime_spike():
    print("Building boss/fx_glacier_spike.png (288x64, 6 frames 48x64)...")
    raw_erupt = Image.open(f"{EXTRACT_DIR}/rime_spike_erupt.png")
    raw_solid = Image.open(f"{EXTRACT_DIR}/rime_spike_solid.png")
    raw_shatter = Image.open(f"{EXTRACT_DIR}/rime_spike_shatter.png")

    # Fit solid monolith in 40x60
    sw, sh = raw_solid.size
    scale = 58.0 / sh
    solid_w, solid_h = int(sw * scale), int(sh * scale)
    im_solid = raw_solid.resize((solid_w, solid_h), Image.BILINEAR)

    # Fit erupt in 44x58
    ew, eh = raw_erupt.size
    scale_e = 58.0 / eh
    erupt_w, erupt_h = int(ew * scale_e), int(eh * scale_e)
    im_erupt = raw_erupt.resize((erupt_w, erupt_h), Image.BILINEAR)

    # Fit shatter in 46x58
    tw, th = raw_shatter.size
    scale_t = 58.0 / th
    shatter_w, shatter_h = int(tw * scale_t), int(th * scale_t)
    im_shatter = raw_shatter.resize((shatter_w, shatter_h), Image.BILINEAR)

    sheet = Image.new("RGBA", (288, 64), (0, 0, 0, 0))

    # Frame 0: Small eruptive needle (30% height)
    f0 = im_erupt.resize((int(erupt_w * 0.5), int(erupt_h * 0.3)), Image.BILINEAR)
    sheet.alpha_composite(f0, (0 * 48 + (48 - f0.width) // 2, 60 - f0.height))

    # Frame 1: Mid emergence (65% height)
    f1 = im_erupt.resize((int(erupt_w * 0.8), int(erupt_h * 0.65)), Image.BILINEAR)
    sheet.alpha_composite(f1, (1 * 48 + (48 - f1.width) // 2, 60 - f1.height))

    # Frame 2: Full eruption peak (100% height erupt)
    sheet.alpha_composite(im_erupt, (2 * 48 + (48 - erupt_w) // 2, 60 - erupt_h))

    # Frame 3: Solid monolithic glacier spike standing firm
    sheet.alpha_composite(im_solid, (3 * 48 + (48 - solid_w) // 2, 60 - solid_h))

    # Frame 4: Explosive shattering into polygonal crystal shards
    sheet.alpha_composite(im_shatter, (4 * 48 + (48 - shatter_w) // 2, 60 - shatter_h))

    # Frame 5: Fading frost mist & dispersing crystals
    f5 = im_shatter.resize((int(shatter_w * 1.15), int(shatter_h * 1.1)), Image.BILINEAR)
    px = f5.load()
    for y in range(f5.height):
        for x in range(f5.width):
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, int(a * 0.45))
    sheet.alpha_composite(f5, (5 * 48 + (48 - f5.width) // 2, 60 - f5.height))

    final = quantize_image(sheet, PALETTE_RIME)
    final.save(f"{ASSETS_DIR}/fx_glacier_spike.png")
    print(f"Saved {ASSETS_DIR}/fx_glacier_spike.png")

def build_amalgam_spire_idle():
    print("Building boss/amalgam_tentacle_idle.png (192x64, 4 frames 48x64)...")
    raw = Image.open(f"{EXTRACT_DIR}/amalgam_spire_idle.png")
    rw, rh = raw.size
    scale = 60.0 / rh
    gw, gh = int(rw * scale), int(rh * scale)
    base = raw.resize((gw, gh), Image.BILINEAR)

    sheet = Image.new("RGBA", (192, 64), (0, 0, 0, 0))
    for i in range(4):
        t = i / 4.0
        pulse = 1.0 + 0.03 * math.sin(t * math.pi * 2)
        fw = int(gw * pulse)
        fh = int(gh * pulse)
        f_im = base.resize((fw, fh), Image.BILINEAR)
        x_pos = i * 48 + (48 - fw) // 2
        y_pos = 62 - fh
        sheet.alpha_composite(f_im, (x_pos, y_pos))

    final = quantize_image(sheet, PALETTE_AMALGAM)
    final.save(f"{ASSETS_DIR}/amalgam_tentacle_idle.png")
    print(f"Saved {ASSETS_DIR}/amalgam_tentacle_idle.png")

def build_amalgam_spire_erupt():
    print("Building boss/amalgam_tentacle_erupt.png (384x128, 6 frames 64x128)...")
    raw = Image.open(f"{EXTRACT_DIR}/amalgam_spire_erupt.png")
    rw, rh = raw.size
    scale = 120.0 / rh
    gw, gh = int(rw * scale), int(rh * scale)
    base = raw.resize((gw, gh), Image.BILINEAR)

    sheet = Image.new("RGBA", (384, 128), (0, 0, 0, 0))
    # Eruption progression: 0% -> 25% -> 55% -> 85% -> 100% -> settled
    height_ratios = [0.25, 0.50, 0.78, 1.0, 1.04, 1.0]
    for i, hr in enumerate(height_ratios):
        cur_h = max(4, int(gh * hr))
        cur_w = max(4, int(gw * (0.7 + 0.3 * hr)))
        f_im = base.resize((cur_w, cur_h), Image.BILINEAR)
        x_pos = i * 64 + (64 - cur_w) // 2
        y_pos = 124 - cur_h
        sheet.alpha_composite(f_im, (x_pos, y_pos))

    final = quantize_image(sheet, PALETTE_AMALGAM)
    final.save(f"{ASSETS_DIR}/amalgam_tentacle_erupt.png")
    print(f"Saved {ASSETS_DIR}/amalgam_tentacle_erupt.png")

def build_amalgam_talon_slam():
    print("Building boss/amalgam_tentacle_slam.png (288x80, 6 frames 48x80)...")
    raw = Image.open(f"{EXTRACT_DIR}/amalgam_talon_slam.png")
    rw, rh = raw.size
    scale = 74.0 / rh
    gw, gh = int(rw * scale), int(rh * scale)
    base = raw.resize((gw, gh), Image.BILINEAR)

    sheet = Image.new("RGBA", (288, 80), (0, 0, 0, 0))
    # Slam sequence: windup recoil -> downward slash -> impact crash -> shockwave -> settle
    for i in range(6):
        t = i / 5.0
        # Rotate slightly along strike path
        angle = -15 + 30 * t if i < 3 else 15 - 5 * (i - 3)
        scale_k = 0.9 + 0.15 * math.sin(t * math.pi)
        fw = int(gw * scale_k)
        fh = int(gh * scale_k)
        f_im = base.resize((fw, fh), Image.BILINEAR).rotate(angle, Image.NEAREST, expand=False)
        x_pos = i * 48 + (48 - f_im.width) // 2
        y_pos = 76 - f_im.height
        sheet.alpha_composite(f_im, (x_pos, y_pos))

    final = quantize_image(sheet, PALETTE_AMALGAM)
    final.save(f"{ASSETS_DIR}/amalgam_tentacle_slam.png")
    print(f"Saved {ASSETS_DIR}/amalgam_tentacle_slam.png")

def build_tell_cracked_ring():
    print("Building boss/tell_cracked_ring.png (384x64, 6 frames 64x64)...")
    raw = Image.open(f"{EXTRACT_DIR}/amalgam_fissure_tell.png")
    rw, rh = raw.size
    scale = 60.0 / max(rw, rh)
    gw, gh = int(rw * scale), int(rh * scale)
    base = raw.resize((gw, gh), Image.BILINEAR)

    sheet = Image.new("RGBA", (384, 64), (0, 0, 0, 0))
    for i in range(6):
        t = i / 6.0
        pulse = 1.0 + 0.05 * math.sin(t * math.pi * 2)
        fw = int(gw * pulse)
        fh = int(gh * pulse)
        f_im = base.resize((fw, fh), Image.BILINEAR)
        x_pos = i * 64 + (64 - fw) // 2
        y_pos = (64 - fh) // 2
        sheet.alpha_composite(f_im, (x_pos, y_pos))

    final = quantize_image(sheet, PALETTE_AMALGAM)
    final.save(f"{ASSETS_DIR}/tell_cracked_ring.png")
    print(f"Saved {ASSETS_DIR}/tell_cracked_ring.png")

def main():
    build_pyroclast_glob()
    build_pyroclast_pool()
    build_rime_blink()
    build_rime_spike()
    build_amalgam_spire_idle()
    build_amalgam_spire_erupt()
    build_amalgam_talon_slam()
    build_tell_cracked_ring()
    print("\nALL 8 UPGRADED BOSS ATTACK SHEETS BUILT SUCCESSFULLY!")

if __name__ == "__main__":
    main()

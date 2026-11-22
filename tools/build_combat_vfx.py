#!/usr/bin/env python3
"""
Extract, key, scale, quantize, and package the 4 Combat VFX & Boss Attack sprite sheets:
1. boss/dread_maw_gnash (5 frames of 48x48, total 240x48)
2. fx/drone_tether (4 frames of 32x16, total 128x16)
3. fx/gunbot_hatch (5 frames of 32x32, total 160x32)
4. vfx/meat_frenzy (6 frames of 48x48, total 288x48)
"""

import os
import json
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path("/Users/mathewbudnik/daily-lab")
RAW_IMG = ROOT / "assets/world_review/combat_vfx_raw.png"
MANIFEST_PATH = ROOT / "assets/manifest.json"
REVIEW_DIR = ROOT / "assets/world_review"

def is_magenta(r, g, b, a=255):
    if a < 128:
        return True
    return (r > 160) and (b > 160) and (g < 90) and (abs(r - b) < 70)

def key_crop(img, bbox):
    crop = img.crop(bbox).convert("RGBA")
    w, h = crop.size
    pix = crop.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if is_magenta(r, g, b, a):
                pix[x, y] = (0, 0, 0, 0)
            elif r > 130 and b > 130 and g < r * 0.75 and g < b * 0.75:
                pix[x, y] = (0, 0, 0, 0)
    
    # tight bbox
    vis = crop.getbbox()
    if vis:
        crop = crop.crop(vis)
    return crop

def fit_frame(crop, target_w, target_h, anchor_mode="center"):
    # Scale keeping aspect ratio
    cw, ch = crop.size
    scale = min(target_w / cw, target_h / ch)
    # Don't scale above 1.0 if not needed, but scale down smoothly
    sw = max(1, round(cw * scale))
    sh = max(1, round(ch * scale))
    
    scaled = crop.resize((sw, sh), Image.Resampling.BOX)
    
    # Place on transparent target_w x target_h canvas
    frame = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    if anchor_mode == "center":
        ox = (target_w - sw) // 2
        oy = (target_h - sh) // 2
    elif anchor_mode == "left":
        ox = 0
        oy = (target_h - sh) // 2
    elif anchor_mode == "bottom":
        ox = (target_w - sw) // 2
        oy = target_h - sh
    else:
        ox = (target_w - sw) // 2
        oy = (target_h - sh) // 2
        
    frame.paste(scaled, (ox, oy), scaled)
    
    # Threshold alpha to pure binary 0 or 255
    pix = frame.load()
    for y in range(target_h):
        for x in range(target_w):
            r, g, b, a = pix[x, y]
            if a < 128:
                pix[x, y] = (0, 0, 0, 0)
            else:
                pix[x, y] = (r, g, b, 255)
    return frame

def make_sheet(frames, frame_w, frame_h):
    sheet = Image.new("RGBA", (frame_w * len(frames), frame_h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.paste(f, (i * frame_w, 0), f)
    return sheet

def make_gif(frames, out_path, fps=12):
    # Composite each frame over floor #15133A
    bg_frames = []
    fw, fh = frames[0].size
    for f in frames:
        bg = Image.new("RGB", (fw * 3, fh * 3), (21, 19, 58))
        f_3x = f.resize((fw * 3, fh * 3), Image.Resampling.NEAREST)
        bg.paste(f_3x, (0, 0), f_3x)
        bg_frames.append(bg)
    
    duration = int(1000 / fps)
    bg_frames[0].save(out_path, save_all=True, append_images=bg_frames[1:], duration=duration, loop=0)

def main():
    print(f"Loading {RAW_IMG}...")
    raw = Image.open(RAW_IMG).convert("RGBA")
    
    # -------------------------------------------------------------
    # 1. BOSS/DREAD_MAW_GNASH (5 frames of 48x48)
    # Strip y=[12, 216]
    # -------------------------------------------------------------
    gnash_boxes = [
        (28, 12, 215, 216),
        (265, 12, 465, 216),
        (505, 12, 695, 216),
        (735, 12, 950, 216),
        (975, 12, 1180, 216),
    ]
    gnash_frames = [fit_frame(key_crop(raw, b), 48, 48, "center") for b in gnash_boxes]
    gnash_sheet = make_sheet(gnash_frames, 48, 48)
    
    gnash_path = ROOT / "assets/boss/dread_maw_gnash.png"
    gnash_path.parent.mkdir(parents=True, exist_ok=True)
    gnash_sheet.save(gnash_path)
    make_gif(gnash_frames, REVIEW_DIR / "boss_dread_maw_gnash_review.gif", fps=12)
    print(f"[OK] boss/dread_maw_gnash.png: {gnash_sheet.size} (5 frames 48x48)")

    # -------------------------------------------------------------
    # 2. FX/DRONE_TETHER (4 frames of 32x16, anchor left [0, 8])
    # Strip y=[280, 380]
    # -------------------------------------------------------------
    tether_boxes = [
        (0, 280, 285, 380),
        (305, 280, 588, 380),
        (608, 280, 895, 380),
        (915, 280, 1200, 380),
    ]
    tether_frames = [fit_frame(key_crop(raw, b), 32, 16, "left") for b in tether_boxes]
    tether_sheet = make_sheet(tether_frames, 32, 16)
    
    tether_path = ROOT / "assets/fx/drone_tether.png"
    tether_path.parent.mkdir(parents=True, exist_ok=True)
    tether_sheet.save(tether_path)
    make_gif(tether_frames, REVIEW_DIR / "fx_drone_tether_review.gif", fps=12)
    print(f"[OK] fx/drone_tether.png: {tether_sheet.size} (4 frames 32x16)")

    # -------------------------------------------------------------
    # 3. FX/GUNBOT_HATCH (5 frames of 32x32, anchor [16, 16])
    # Strip y=[455, 640]
    # -------------------------------------------------------------
    hatch_boxes = [
        (52, 455, 195, 640),
        (290, 455, 435, 640),
        (490, 455, 715, 640),
        (730, 455, 945, 640),
        (985, 455, 1180, 640),
    ]
    hatch_frames = [fit_frame(key_crop(raw, b), 32, 32, "bottom") for b in hatch_boxes]
    hatch_sheet = make_sheet(hatch_frames, 32, 32)
    
    hatch_path = ROOT / "assets/fx/gunbot_hatch.png"
    hatch_path.parent.mkdir(parents=True, exist_ok=True)
    hatch_sheet.save(hatch_path)
    make_gif(hatch_frames, REVIEW_DIR / "fx_gunbot_hatch_review.gif", fps=14)
    print(f"[OK] fx/gunbot_hatch.png: {hatch_sheet.size} (5 frames 32x32)")

    # -------------------------------------------------------------
    # 4. VFX/MEAT_FRENZY (6 frames of 48x48, anchor [24, 24])
    # Strip y=[695, 876]
    # Frames: [0, 1, 2, 3] + [4, 5]
    # -------------------------------------------------------------
    frenzy_boxes = [
        (4, 695, 207, 876),
        (216, 695, 409, 876),
        (412, 695, 600, 876),
        (603, 695, 791, 876),
        (805, 695, 980, 876),
        (1010, 695, 1175, 876),
    ]
    frenzy_frames = [fit_frame(key_crop(raw, b), 48, 48, "center") for b in frenzy_boxes]
    frenzy_sheet = make_sheet(frenzy_frames, 48, 48)
    
    frenzy_path = ROOT / "assets/vfx/meat_frenzy.png"
    frenzy_path.parent.mkdir(parents=True, exist_ok=True)
    frenzy_sheet.save(frenzy_path)
    make_gif(frenzy_frames, REVIEW_DIR / "vfx_meat_frenzy_review.gif", fps=12)
    print(f"[OK] vfx/meat_frenzy.png: {frenzy_sheet.size} (6 frames 48x48)")

    # -------------------------------------------------------------
    # 5. REGISTER IN MANIFEST.JSON
    # -------------------------------------------------------------
    with open(MANIFEST_PATH) as f:
        manifest = json.load(f)
    
    entries = {
        "boss/dread_maw_gnash.png": {
            "file": "boss/dread_maw_gnash.png",
            "name": "Boss: Dread Maw Snapping Jaw Attack",
            "frameW": 48, "frameH": 48, "frames": 5, "fps": 12, "loop": False,
            "anchor": [24, 24]
        },
        "fx/drone_tether.png": {
            "file": "fx/drone_tether.png",
            "name": "FX: Healer Drone Restorative Energy Tether",
            "frameW": 32, "frameH": 16, "frames": 4, "fps": 12, "loop": True,
            "anchor": [0, 8]
        },
        "fx/gunbot_hatch.png": {
            "file": "fx/gunbot_hatch.png",
            "name": "FX: Gunbot Brood Pod Hatch Burst",
            "frameW": 32, "frameH": 32, "frames": 5, "fps": 14, "loop": False,
            "anchor": [16, 16]
        },
        "vfx/meat_frenzy.png": {
            "file": "vfx/meat_frenzy.png",
            "name": "VFX: Immortal Meat Pact Fight For Your Life Frenzy Heartbeat",
            "frameW": 48, "frameH": 48, "frames": 6, "fps": 12, "loop": True,
            "anchor": [24, 24]
        }
    }
    
    for k, v in entries.items():
        manifest["sprites"][k] = v
        print(f"  [Manifest] Registered {k}")
        
    with open(MANIFEST_PATH, "w") as f:
        json.dump(manifest, f, indent=2)
        
    print(f"Updated manifest.json: total {len(manifest['sprites'])} sprites.")

if __name__ == "__main__":
    main()

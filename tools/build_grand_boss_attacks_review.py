#!/usr/bin/env python3
"""
tools/build_grand_boss_attacks_review.py
Builds an annotated high-resolution pixel art showcase composite for
the Grand Boss Attack Redesign suite.
"""

import os
import json
from PIL import Image, ImageDraw, ImageFont

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
REVIEW_DIR = os.path.join(ASSETS_DIR, "boss_review")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

os.makedirs(REVIEW_DIR, exist_ok=True)
os.makedirs(ARTIFACT_DIR, exist_ok=True)

BG_COLOR = (11, 10, 31, 255)       # #0B0A1F
CARD_BG = (21, 19, 58, 255)        # #15133A
BORDER_COLOR = (47, 43, 107, 255)   # #2F2B6B
TEXT_COLOR = (244, 241, 232, 255)   # #F4F1E8
TITLE_COLOR = (244, 224, 77, 255)   # #F4E04D danger yellow
SUB_COLOR = (124, 245, 208, 255)    # #7CF5D0 mint
MUTANT_COLOR = (192, 107, 255, 255) # #C06BFF violet

def create_showcase():
    W = 1280
    H = 920
    canvas = Image.new("RGBA", (W, H), BG_COLOR)
    draw = ImageDraw.Draw(canvas)

    # Header Card
    draw.rectangle([20, 20, W - 20, 90], fill=CARD_BG, outline=BORDER_COLOR, width=2)
    # Header texts
    # Fallback to default font
    draw.text((40, 30), "THE AMALGAM & THE WARDEN: GRAND BOSS ATTACK SUITE", fill=TITLE_COLOR)
    draw.text((40, 56), "Colossal 240-unit sweep scythe, 120-unit cataclysmic tentacle slam, towering 55-unit stalk, and 120° shield bash", fill=SUB_COLOR)

    # 1. Left Column: Colossal Sweep Arm (64x512)
    draw.rectangle([20, 110, 320, H - 20], fill=CARD_BG, outline=BORDER_COLOR, width=2)
    draw.text((36, 122), "AMALGAM SWEEP SCYTHE", fill=MUTANT_COLOR)
    draw.text((36, 140), "Reach: 240 world units (64x512 px)", fill=TEXT_COLOR)
    
    sweep_path = os.path.join(ASSETS_DIR, "boss", "amalgam_sweep_arm.png")
    if os.path.exists(sweep_path):
        with Image.open(sweep_path) as img:
            # Show frames 0, 1, 2, 3 side-by-side
            fw = 64
            fh = 512
            for f in range(min(4, img.width // fw)):
                frame = img.crop((f * fw, 0, (f + 1) * fw, fh))
                # Draw at 1x
                dest_x = 36 + f * 68
                dest_y = 170
                # Frame background
                draw.rectangle([dest_x - 1, dest_y - 1, dest_x + fw, dest_y + fh], outline=BORDER_COLOR)
                canvas.paste(frame, (dest_x, dest_y), frame)
                draw.text((dest_x + 22, dest_y + fh + 6), f"f{f}", fill=SUB_COLOR)

    # 2. Middle Column: Tentacle Slam (80x260) & Towering Stalk (64x128)
    draw.rectangle([340, 110, 800, H - 20], fill=CARD_BG, outline=BORDER_COLOR, width=2)
    draw.text((356, 122), "TENTACLE SLAM IMPACT & TOWERING STALK", fill=MUTANT_COLOR)
    draw.text((356, 140), "Slam: 120 units (80x260 px) · Stalk & Erupt: 55 units (64x128 px)", fill=TEXT_COLOR)

    slam_path = os.path.join(ASSETS_DIR, "vfx", "tentacle_slam.png")
    if os.path.exists(slam_path):
        with Image.open(slam_path) as img:
            fw = 80
            fh = 260
            draw.text((356, 170), "Ground Slam (Frames 0-5):", fill=TITLE_COLOR)
            # Draw frames 0, 1, 2, 3, 4 at 1x scale
            for f in range(min(5, img.width // fw)):
                frame = img.crop((f * fw, 0, (f + 1) * fw, fh))
                dest_x = 356 + f * 86
                dest_y = 195
                draw.rectangle([dest_x - 1, dest_y - 1, dest_x + fw, dest_y + fh], outline=BORDER_COLOR)
                canvas.paste(frame, (dest_x, dest_y), frame)
                label = "Apex" if f == 0 else "Desc" if f == 1 else "Pre" if f == 2 else "IMPACT" if f == 3 else "Recoil"
                draw.text((dest_x + 14, dest_y + fh + 6), label, fill=TITLE_COLOR if f == 3 else SUB_COLOR)

    # Lower Middle: Stalk & Eruption
    stalk_path = os.path.join(ASSETS_DIR, "boss", "tentacle.png")
    erupt_path = os.path.join(ASSETS_DIR, "boss", "amalgam_tentacle_erupt.png")
    ring_path = os.path.join(ASSETS_DIR, "boss", "tell_cracked_ring.png")

    draw.text((356, 500), "Towering Stalk (4f):", fill=SUB_COLOR)
    if os.path.exists(stalk_path):
        with Image.open(stalk_path) as img:
            fw = 64
            fh = 128
            for f in range(min(4, img.width // fw)):
                frame = img.crop((f * fw, 0, (f + 1) * fw, fh))
                dest_x = 356 + f * 72
                dest_y = 525
                draw.rectangle([dest_x - 1, dest_y - 1, dest_x + fw, dest_y + fh], outline=BORDER_COLOR)
                canvas.paste(frame, (dest_x, dest_y), frame)

    draw.text((356, 675), "Warning Fissure Ring (64x64):", fill=TITLE_COLOR)
    if os.path.exists(ring_path):
        with Image.open(ring_path) as img:
            fw = 64
            fh = 64
            for f in range(min(6, img.width // fw)):
                frame = img.crop((f * fw, 0, (f + 1) * fw, fh))
                dest_x = 356 + f * 70
                dest_y = 700
                draw.rectangle([dest_x - 1, dest_y - 1, dest_x + fw, dest_y + fh], outline=BORDER_COLOR)
                canvas.paste(frame, (dest_x, dest_y), frame)

    # 3. Right Column: Warden Shield Bash & Ground Pound
    draw.rectangle([820, 110, W - 20, H - 20], fill=CARD_BG, outline=BORDER_COLOR, width=2)
    draw.text((836, 122), "THE WARDEN: KINETIC SWIPE & POUND", fill=TITLE_COLOR)
    draw.text((836, 140), "Shield Bash Arc (160x96) · Seismic Pound (160x160)", fill=TEXT_COLOR)

    bash_path = os.path.join(ASSETS_DIR, "boss", "fx_warden_shield_bash.png")
    if os.path.exists(bash_path):
        with Image.open(bash_path) as img:
            fw = 160
            fh = 96
            draw.text((836, 170), "Shield Bash 120° Swipe Arc (Frames 1-3):", fill=SUB_COLOR)
            for i, f in enumerate([1, 2, 3]):
                frame = img.crop((f * fw, 0, (f + 1) * fw, fh))
                dest_x = 836 + (i % 2) * 200
                dest_y = 200 + (i // 2) * 115
                draw.rectangle([dest_x - 1, dest_y - 1, dest_x + fw, dest_y + fh], outline=BORDER_COLOR)
                canvas.paste(frame, (dest_x, dest_y), frame)
                draw.text((dest_x + 50, dest_y + fh + 4), f"Bash f{f}", fill=TITLE_COLOR)

    pound_path = os.path.join(ASSETS_DIR, "boss", "fx_warden_ground_pound.png")
    if os.path.exists(pound_path):
        with Image.open(pound_path) as img:
            fw = 160
            fh = 160
            draw.text((836, 450), "Grand Ground Pound Seismic Wave:", fill=TITLE_COLOR)
            for i, f in enumerate([0, 1, 2, 3]):
                frame = img.crop((f * fw, 0, (f + 1) * fw, fh))
                dest_x = 836 + (i % 2) * 200
                dest_y = 480 + (i // 2) * 190
                draw.rectangle([dest_x - 1, dest_y - 1, dest_x + fw, dest_y + fh], outline=BORDER_COLOR)
                canvas.paste(frame, (dest_x, dest_y), frame)
                draw.text((dest_x + 50, dest_y + fh + 4), f"Pound f{f}", fill=SUB_COLOR)

    # Save to both locations
    out1 = os.path.join(REVIEW_DIR, "grand_boss_attacks_showcase.png")
    out2 = os.path.join(ARTIFACT_DIR, "grand_boss_attacks_showcase.png")
    canvas.save(out1)
    canvas.save(out2)
    print(f"Saved review showcase to:\n  {out1}\n  {out2}")

if __name__ == "__main__":
    create_showcase()

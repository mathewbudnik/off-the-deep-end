#!/usr/bin/env python3
"""
tools/build_boss_attacks_review.py
Generates animated review GIFs and a comprehensive comparison showcase board
for Mathew's review of the upgraded Boss Attack & Combat VFX suites.
"""

import os
from PIL import Image, ImageDraw, ImageFont

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)
ASSETS_DIR = os.path.join(PROJECT_ROOT, "assets", "boss")
REVIEW_DIR = os.path.join(PROJECT_ROOT, "assets", "boss_review")
BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"
os.makedirs(REVIEW_DIR, exist_ok=True)

def slice_sheet(path, frame_w, frame_h, frames):
    im = Image.open(path)
    res = []
    for i in range(frames):
        box = (i * frame_w, 0, (i + 1) * frame_w, frame_h)
        res.append(im.crop(box))
    return res

def create_gif(frames, out_path, duration=100, scale=3, bg_color=(10, 18, 20, 255)):
    scaled_frames = []
    for f in frames:
        fw, fh = f.size
        # Composite on dark navy lab background
        canvas = Image.new("RGBA", (fw * scale, fh * scale), bg_color)
        f_scaled = f.resize((fw * scale, fh * scale), Image.NEAREST)
        canvas.alpha_composite(f_scaled, (0, 0))
        # Convert to P mode for GIF with transparency or RGB
        scaled_frames.append(canvas.convert("RGB"))
    
    scaled_frames[0].save(
        out_path,
        save_all=True,
        append_images=scaled_frames[1:],
        duration=duration,
        loop=0
    )
    print(f"Created GIF: {out_path}")

def main():
    # 1. Amalgam Spire Idle GIF
    idle_frames = slice_sheet(f"{ASSETS_DIR}/amalgam_tentacle_idle.png", 48, 64, 4)
    create_gif(idle_frames, f"{REVIEW_DIR}/amalgam_spire_idle_motion.gif", duration=125, scale=3)

    # 2. Amalgam Spire Erupt GIF
    erupt_frames = slice_sheet(f"{ASSETS_DIR}/amalgam_tentacle_erupt.png", 64, 128, 6)
    create_gif(erupt_frames, f"{REVIEW_DIR}/amalgam_spire_erupt_motion.gif", duration=100, scale=2)

    # 3. Amalgam Talon Slam GIF
    slam_frames = slice_sheet(f"{ASSETS_DIR}/amalgam_tentacle_slam.png", 48, 80, 6)
    create_gif(slam_frames, f"{REVIEW_DIR}/amalgam_talon_slam_motion.gif", duration=100, scale=3)

    # 4. Amalgam Tell Ring GIF
    tell_frames = slice_sheet(f"{ASSETS_DIR}/tell_cracked_ring.png", 64, 64, 6)
    create_gif(tell_frames, f"{REVIEW_DIR}/amalgam_tell_ring_motion.gif", duration=125, scale=3)

    # 5. Pyroclast Magma Glob GIF
    glob_frames = slice_sheet(f"{ASSETS_DIR}/pyroclast_magma_glob.png", 24, 24, 4)
    create_gif(glob_frames, f"{REVIEW_DIR}/pyroclast_magma_glob_motion.gif", duration=100, scale=6)

    # 6. Pyroclast Lava Pool GIF
    pool_frames = slice_sheet(f"{ASSETS_DIR}/pyroclast_lava_pool.png", 48, 48, 6)
    create_gif(pool_frames, f"{REVIEW_DIR}/pyroclast_lava_pool_motion.gif", duration=100, scale=4)

    # 7. Rime Blink Mark GIF
    blink_frames = slice_sheet(f"{ASSETS_DIR}/rime_blink_mark.png", 64, 64, 6)
    create_gif(blink_frames, f"{REVIEW_DIR}/rime_blink_mark_motion.gif", duration=100, scale=3)

    # 8. Rime Glacier Spike GIF
    spike_frames = slice_sheet(f"{ASSETS_DIR}/fx_glacier_spike.png", 48, 64, 6)
    create_gif(spike_frames, f"{REVIEW_DIR}/rime_glacier_spike_motion.gif", duration=100, scale=3)

    # 9. Master Multi-Boss Attack Montage GIF
    # Combine 3 flagship animations side by side: Amalgam Spire Erupt/Slam + Pyroclast Lava Pool + Rime Glacial Spike
    montage_frames = []
    # 6 frames loop
    for i in range(6):
        m_canvas = Image.new("RGBA", (640, 240), (10, 18, 20, 255))
        
        # Amalgam Erupt (scale 1.5)
        ae = erupt_frames[i].resize((int(64 * 1.5), int(128 * 1.5)), Image.NEAREST)
        m_canvas.alpha_composite(ae, (30, 240 - ae.height - 20))
        
        # Amalgam Slam (scale 2.0)
        asl = slam_frames[i].resize((int(48 * 2.0), int(80 * 2.0)), Image.NEAREST)
        m_canvas.alpha_composite(asl, (150, 240 - asl.height - 20))
        
        # Pyroclast Pool (scale 2.8)
        pp = pool_frames[i].resize((int(48 * 2.8), int(48 * 2.8)), Image.NEAREST)
        m_canvas.alpha_composite(pp, (280, 240 - pp.height - 35))
        
        # Rime Glacial Spike (scale 2.4)
        rs = spike_frames[i].resize((int(48 * 2.4), int(64 * 2.4)), Image.NEAREST)
        m_canvas.alpha_composite(rs, (450, 240 - rs.height - 20))
        
        montage_frames.append(m_canvas.convert("RGB"))

    montage_path = f"{REVIEW_DIR}/boss_attacks_v2_montage.gif"
    montage_frames[0].save(
        montage_path,
        save_all=True,
        append_images=montage_frames[1:],
        duration=110,
        loop=0
    )
    print(f"Created Master Montage GIF: {montage_path}")

    # Copy GIF and showcase to brain dir
    os.system(f"cp {montage_path} {BRAIN_DIR}/boss_attacks_v2_montage.gif")
    os.system(f"cp {REVIEW_DIR}/pyroclast_lava_pool_motion.gif {BRAIN_DIR}/pyroclast_lava_pool_motion.gif")
    os.system(f"cp {REVIEW_DIR}/rime_glacier_spike_motion.gif {BRAIN_DIR}/rime_glacier_spike_motion.gif")
    os.system(f"cp {REVIEW_DIR}/amalgam_spire_erupt_motion.gif {BRAIN_DIR}/amalgam_spire_erupt_motion.gif")

if __name__ == "__main__":
    main()

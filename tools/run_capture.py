import os, subprocess, time, glob, shutil
from PIL import Image

OUT_DIR = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab/captures/dose_review"
DONE_FILE = os.path.join(OUT_DIR, "DONE.png")

if os.path.exists(OUT_DIR):
    shutil.rmtree(OUT_DIR)
os.makedirs(OUT_DIR, exist_ok=True)

chrome_cmd = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "--headless",
    "--disable-gpu",
    "--virtual-time-budget=15000",
    "http://127.0.0.1:8790/.claude/worktrees/splice-bench/tools/capture_dispensary.html"
]

proc = subprocess.Popen(chrome_cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
print("Launched Chrome, waiting for capture...")

start_t = time.time()
while time.time() - start_t < 35:
    if os.path.exists(DONE_FILE):
        print("Done file detected!")
        time.sleep(0.5)
        break
    time.sleep(0.2)

proc.terminate()
try:
    proc.wait(timeout=2)
except:
    proc.kill()

files = sorted([f for f in glob.glob(f"{OUT_DIR}/frame_*.png") if not f.endswith("DONE.png")])
print(f"Captured {len(files)} frames")

if files:
    frames = [Image.open(f).convert("RGBA") for f in files]
    review_dir = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab/.claude/worktrees/splice-bench/assets/dose_review"
    brain_dir = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"
    os.makedirs(review_dir, exist_ok=True)
    os.makedirs(brain_dir, exist_ok=True)

    gif_path = os.path.join(review_dir, "dispensary_overhaul_v4.gif")
    art_gif = os.path.join(brain_dir, "dispensary_overhaul_v4.gif")
    
    frames[0].save(gif_path, save_all=True, append_images=frames[1:], duration=65, loop=0)
    frames[0].save(art_gif, save_all=True, append_images=frames[1:], duration=65, loop=0)
    print("GIF saved to", gif_path, "and", art_gif)

    # Save key milestone frames at 2x crisp scale:
    # Frame indices across the sequence:
    # Total frames ~70-100
    N = len(frames)
    print(f"Total frame count: {N}")
    def save_milestone(idx, name):
        if 0 <= idx < N:
            im = frames[idx].resize((frames[idx].width * 2, frames[idx].height * 2), Image.NEAREST)
            im.save(os.path.join(review_dir, f"{name}.png"))
            im.save(os.path.join(brain_dir, f"{name}.png"))
            print(f"Saved {name}.png (from frame {idx})")

    save_milestone(25, "review_stage1_idle_2x")
    save_milestone(50, "review_stage2_unbox_2x")
    save_milestone(68, "review_stage3_risen_2x")
    save_milestone(85, "review_stage4_inspect0_2x")
    save_milestone(108, "review_stage4_inspect1_2x")
    save_milestone(126, "review_stage4_inspect2_2x")
    save_milestone(136, "review_stage5_flush_2x")


# tools/cut_stings.py
# Cuts the reward stings out of Mathew's Suno "Victory Jingle" (24.8 s, ~105 BPM, A major, one continuous loop with no pauses).
# Each cut starts on a strong onset (spectral-flux peak) and runs whole beats (1 beat = 0.574 s), with a 5 ms fade-in and a fade-out tail.
# Retune by ear: change a row of CUTS and rerun. macOS only (afconvert encodes the m4a).
#
#   python3 tools/cut_stings.py "~/Downloads/Victory Jingle - usesuno.com.wav"
import os, subprocess, sys, tempfile
import numpy as np
from scipy.io import wavfile

BEAT = 60 / 104.5
# name: (start s, beats, fade-out s). clear = the floor-clear breather, pick = a reel or pod pick taken, level = a level-up (frequent: keep it short).
CUTS = {
    "clear": (0.23, 4, 0.35),
    "pick": (7.54, 2, 0.25),
    "level": (15.13, 1, 0.2),
}

def main(src):
    sr, x = wavfile.read(os.path.expanduser(src))
    x = x.astype(np.float32) / (32768 if x.dtype == np.int16 else 1)
    root = os.path.join(os.path.dirname(__file__), "..", "audio")
    for name, (start, beats, fade) in CUTS.items():
        a, n = int(start * sr), int(beats * BEAT * sr)
        seg = x[a:a + n].copy()
        env = np.ones(len(seg), np.float32)
        fi, fo = int(0.005 * sr), int(fade * sr)
        env[:fi] = np.linspace(0, 1, fi)
        env[-fo:] *= np.linspace(1, 0, fo) ** 2
        seg *= env[:, None] if seg.ndim > 1 else env
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
            wavfile.write(f.name, sr, seg)
        out = os.path.normpath(os.path.join(root, f"sting-{name}.m4a"))
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "128000", f.name, out], check=True)
        os.unlink(f.name)
        print(f"{out}: {start:.2f} s + {beats} beats ({beats * BEAT:.2f} s)")

if __name__ == "__main__":
    main(sys.argv[1])

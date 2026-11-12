"""Menu art from Gemini (Mathew, 2026-11-11; brief docs/2026-11-11-menus-airlock-brief.md): the settings, board and personnel
parts, the board and personnel plates, and the practice airlock door. Raw images: assets/ui/review/menus_raw/.

Parts are cut from the magenta sheet by bounding box, keyed (alpha 0 or 255), area-scaled to a target size and cut to a small
palette; plates go through tools/build_screen_plates.py's plate(). Mechanical clean-up only; nothing is painted.

Usage: python3 tools/build_menu_parts.py
"""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from build_screen_plates import plate  # noqa: E402

RAW = ROOT / "assets/ui/review/menus_raw"
OUT = ROOT / "assets/ui"
# name: (box in the sheet, (w, h) target; one of them may be None to keep the aspect)
PARTS = {
    "prefs/slider_track": ((48, 150, 520, 214), (None, 12)),
    "prefs/slider_knob_up": ((108, 312, 360, 560), (None, 24)),
    "prefs/slider_knob_down": ((448, 368, 704, 560), (None, 20)),
    "prefs/checkbox_off": ((1056, 72, 1280, 296), (24, 24)),
    "prefs/checkbox_on": ((1056, 352, 1280, 576), (24, 24)),
    "prefs/btn_save_up": ((1392, 64, 2000, 304), (200, None)),
    "prefs/btn_save_down": ((1392, 344, 2000, 584), (200, None)),
    "board/tab_off": ((48, 744, 1024, 960), (118, None)),
    "board/tab_on": ((48, 1000, 1024, 1232), (118, None)),
    "board/nav_up": ((1240, 744, 2000, 960), (170, None)),
    "board/nav_down": ((1240, 1016, 2000, 1232), (170, None)),
    "board/row_bar": ((48, 1288, 2000, 1408), (330, None)),
    "personnel/slot_locked": ((48, 1544, 340, 1840), (44, 44)),
    "personnel/slot_open": ((384, 1548, 676, 1848), (44, 44)),
    "personnel/slot_selected": ((704, 1532, 1020, 1852), (48, 48)),
    "personnel/feat_locked": ((1128, 1532, 1256, 1656), (14, 14)),
    "personnel/feat_on": ((1132, 1748, 1256, 1872), (14, 14)),
    "personnel/bar_track": ((1356, 1540, 2000, 1660), (180, None)),
    "personnel/bar_fill": ((1356, 1748, 2000, 1850), (180, None)),
}
PLATES = {"board_plate.jpg": "scenes/board.png", "personnel_plate.jpg": "scenes/personnel.png"}
DOOR_H = 168


def magenta(r, g, b):
    return r > 70 and b > 70 and g < 0.55 * min(r, b) and abs(r - b) < 0.45 * max(r, b)


def keyed(im):
    out = im.convert("RGBA")
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, _ = px[x, y]
            if magenta(r, g, b): px[x, y] = (0, 0, 0, 0)
    return out.crop(out.getbbox())


def lit_like_the_room(im, plate_path, box, amount=0.45):
    """The door was drawn under white light; the room is lit teal and dim. Multiply it toward the wall's own average colour
    where it stands (amount 0..1) so it sits in the room's light instead of on top of it. Lamps keep their hue."""
    wall = Image.open(plate_path).convert("RGB").crop(box)
    n = wall.width * wall.height
    avg = [sum(c) / n for c in zip(*wall.getdata())]
    peak = max(avg)
    k = [a / peak for a in avg]  # the light's colour, brightest channel 1
    out = im.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a:
                c = [round(v * (1 - amount + amount * kk) * 0.9) for v, kk in zip((r, g, b), k)]
                px[x, y] = (*c, a)
    return out


def shrink(im, w, h):
    if w is None: w = max(1, round(im.width * h / im.height))
    if h is None: h = max(1, round(im.height * w / im.width))
    s = im.convert("RGBa").resize((w, h), Image.Resampling.BOX).convert("RGBA")
    a = s.getchannel("A").point(lambda v: 255 if v >= 128 else 0)
    rgb = s.convert("RGB").quantize(colors=32, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
    rgb.putalpha(a)
    px = rgb.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0: px[x, y] = (0, 0, 0, 0)
    return rgb


if __name__ == "__main__":
    sheet = Image.open(RAW / "parts_sheet.jpg").convert("RGB")
    for name, (box, (w, h)) in PARTS.items():
        dst = OUT / f"{name}.png"
        dst.parent.mkdir(parents=True, exist_ok=True)
        p = shrink(keyed(sheet.crop(box)), w, h)
        p.save(dst)
        print(name, p.size)
    for raw, name in PLATES.items():
        plate(RAW / raw).save(OUT / name)
        print(name)
    # The airlock: three doors side by side, each keyed and scaled to DOOR_H tall on a shared cell (frames 0 locked, 1 open, 2 pressed).
    doors = Image.open(RAW / "practice_airlock.jpg").convert("RGB")
    cw = doors.width // 3
    cells = [keyed(doors.crop((i * cw, 0, (i + 1) * cw, doors.height))) for i in range(3)]
    frames = [shrink(c, None, DOOR_H) for c in cells]
    fw = max(f.width for f in frames)
    strip = Image.new("RGBA", (fw * 3, DOOR_H), (0, 0, 0, 0))
    for i, f in enumerate(frames): strip.alpha_composite(f, (i * fw + (fw - f.width) // 2, 0))
    strip = lit_like_the_room(strip, OUT / "scenes/lab_scene.png", (296, 440, 390, 600))
    (OUT / "home").mkdir(exist_ok=True)
    strip.save(OUT / "home/practice_airlock.png")
    print("home/practice_airlock", strip.size)

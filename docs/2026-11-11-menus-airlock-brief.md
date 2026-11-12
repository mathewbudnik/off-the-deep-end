# Art brief: practice airlock and the secondary menus (settings, board, personnel file)

Status: built 2026-11-11 from Gemini's art (Mathew). Raw images: `assets/ui/review/menus_raw/`; cut by `tools/build_menu_parts.py`.

Gemini's brief gave boxes for each screen, but the delivered art doesn't match them exactly, so the code uses positions measured from the plates. What was built:

- **Practice airlock** (`ui/home/practice_airlock.png`, 3 frames of 99 × 168: locked, open, pressed), drawn at 88 × 150 on home's right wall (x 300, y 446). Locked before today's dive; open after; the pressed frame shows while held.
- **Settings** keeps its copy and rows. It sits on the intake's amber clipboard (9-sliced; no separate plate came), with dark row slots, Gemini's slider track and knob, LED checkboxes and the green FILE AND CLOSE plate.
- **Board** (`ui/scenes/board.png`): the tab name on the nameplate, TODAY / ALL TIME / MINE in the tab sockets (`ui/board/tab_on|off.png`), rows on the CRT (your row on `ui/board/row_bar.png`), search in the input bar, My records and Back on the two keys.
- **Personnel file** (`ui/scenes/personnel.png`): portrait, clearance bar and level square, titles in the title strip, the wardrobe in the plate's 5 + 4 sockets and the 7 strain colours below (`ui/personnel/slot_*.png`), 19 feat pips (`feat_*.png`) on a panel over the plate's dashed feat boxes, the service record on the olive LCD, back to lab on the red bar.

Home clean-up in the same pass:
- The specimen file is no longer a paper slip. The after-dive red button opens it, and its anomaly line goes on the console.
- The console is one line per row.
- TODAY'S DIVERS sits on one line above the monitor, with ▲YOU inside the screen.
- The notebook tag sits on the plate's paper strip.
- tmrw sits on the console's top.
- The stretched side bars on wide screens are dimmed.

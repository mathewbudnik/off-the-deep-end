# Art brief: screen plates from Mathew's mock-ups (for Gemini)

Status: requested by Mathew 2026-11-11 · Claude writes, Gemini draws, Mathew approves.

## What this is

Mathew had Gemini mock up five screens: the lab home, the dive dossier, the intake form, the autopsy report and the death debrief. The references are in `docs/art-ref/mockups/` (`home.jpg`, `dossier.jpg`, `intake.jpg`, `autopsy.jpg`, `debrief.jpg`).

The mock-ups have their text, numbers and dates painted in, so they can't go in the game as they are. This brief asks for the same art **with every text area left empty**. Claude then draws the live text (dive number, dates, names, scores) on top, in the game's fonts.

## Rules for every plate

- **Size:** 390 × 844 px, the phone screen at 1 art px per CSS px (the current plates in `assets/ui/scenes/` are this size). Generate at 4× (1560 × 3376) on a clean pixel grid, so it downsamples to 390 × 844 with nearest-neighbour.
- **Style:** match the mock-up exactly: chunky pixel art, rusted teal-green metal, pipes and cables, hard pixel edges, light from the top. No blur, no gradients inside shapes, no anti-aliased edges.
- **Palette:** the mock-ups' teal, rust and dark green (Mathew 2026-11-11: the menus follow the mock-ups). Keep the diver's mint `#7CF5D0` out of the plates; the diver is drawn on top and must stay the brightest thing.
- **Yellow:** hazard stripes and the intake clipboard use a deep amber (about `#E0A82E`), never the danger yellow `#F4E04D`, which means "an enemy is about to hit you".
- **No text anywhere:** no letters, numbers, labels, icons or logos. Where the mock-up has text, leave the panel, screen or paper plain.
- **Keep the boxes below empty and in place.** The x, y, w and h values are in 390 × 844 pixels, top-left origin. The code puts live text and parts exactly there.
- **Sprites** (buttons, frames) are separate PNGs with transparent backgrounds, alpha exactly 0 or 255, and no text.

Delivery is unchanged: files go in `daily-lab/assets/` at the paths given, each with an entry in `assets/manifest.json`, a log entry in `docs/agent-handoff.md`, and no git.

## 1. Lab home: `ui/scenes/lab_scene.png` (before today's dive)

Reference: `home.jpg`. Same room, same layout as today's plate, repainted in the mock-up's style.

Keep empty:

| Area | Box (x, y, w, h) | What the code draws there |
|---|---|---|
| Title wall | 0, 50, 390, 110 | "DAILY LAB" and the subtitle. Plain wall with pipes only behind it. |
| BOARD plate | 10, 10, 62, 54 | A blank riveted metal box (the label is code). |
| SETTINGS plate | 318, 10, 62, 54 | Its twin. |
| Tank cap displays | 145, 205, 150, 40 | Two small blank dark windows: the tally (left) and the streak count (right). |
| Tank glass | 110, 170, 170, 330 | The tank's frame and cap, with **empty, see-through glass**: no water, bubbles or diver (all drawn by code). |
| Tank base plates | 140, 528, 110, 60 | Two blank nameplates, one above the other. |
| Clipboard | 18, 286, 74, 110 | A clipboard with blank lined paper. |
| Notebook tag | 18, 400, 80, 22 | Nothing; the code tapes a paper tag here. |
| Monitor | 294, 290, 84, 92 | A wall monitor with a **dark, empty screen**. |
| Practice tank | 318, 426, 68, 168 | A small side tank or pipe stack, glass empty. |
| Console screen | 22, 720, 190, 90 | A dark green CRT, empty. |
| DIVE ring | 262, 722, 84, 84 | The ring of amber lamps, with an **empty centre** (the button is a sprite). |
| How-to sticky | 202, 798, 64, 46 | A blank yellow sticky note. |

## 2. Lab home after the dive: `ui/scenes/lab_after.png`

Same as plate 1, with these changes:
- The tank glass is cracked and drained.
- A countdown box (a dark nixie-tube window) sits at 16, 206, 100, 48, with an empty panel above it at 16, 188, 100, 16.

## 3. DIVE button: `ui/home/dive_button.png`

- 76 × 76, 2 frames (up, pressed), anchor [38, 38].
- A big round red button seen from the front, like the mock-up's, with no text.
- Pressed: the button sits 3 px lower and is darker.

## 4. Dive dossier: `ui/scenes/dossier.png` and `ui/scenes/dossier_top.png`

Reference: `dossier.jpg`.

- **`dossier.png`:** a dark slate-metal clipboard on the desk, with wires and a red pen along the top. The board covers 28, 58, 334, 760. Its face is plain dark metal with no panels painted on it; the panels below are sprites.
- **`dossier_top.png`:** the clipboard's metal clamp and the pen only, on a transparent background, at the same position (it sits over the paper).

Sprites (transparent, no text):

| Sheet | Size | What |
|---|---|---|
| `ui/dossier/portrait_frame.png` | 96 × 96 | Bracketed metal frame with a dark glass inside (the diver or strain goes in the middle). |
| `ui/dossier/gun_card.png` | 300 × 104 | The cyan bracket card from the mock-up, empty. |
| `ui/dossier/lcd.png` | 300 × 64 | The olive LCD panel ("TODAY'S BOARD SO FAR"), empty. |
| `ui/dossier/file_button.png` | 160 × 36, 2 frames | The cyan SPECIMEN FILE button, empty, up and pressed. |
| `ui/dossier/dive_button.png` | 300 × 72, 2 frames | The red bar button with clamps and wires, empty, up and pressed. |

## 5. Intake form: `ui/scenes/intake_desk.png` and `ui/scenes/intake_top.png`

Reference: `intake.jpg`. These replace today's files of the same names.

- **`intake_desk.png`:** a rusted amber hazard clipboard on the desk, covering 30, 60, 290, 744. Its face is plain amber with wear, with no panels painted on it.
- **`intake_top.png`:** the clipboard's clamp only, transparent elsewhere.

Sprites:

| Sheet | Size | What |
|---|---|---|
| `ui/intake/panel.png` | 270 × 240 | The dark inset panel with corner ticks, empty. |
| `ui/intake/number_box.png` | 130 × 64 | The two small dark boxes from the header (number and date), each empty. |
| `ui/intake/sig_plate.png` | 270 × 120 | The steel signature plate with screws and an empty dashed line. |

## 6. Autopsy report: `ui/scenes/autopsy.png`

Reference: `autopsy.jpg`.

- A wall-mounted diagnostics terminal.
- **Screen:** 34, 64, 322, 640, dark green and **empty**.
- **Hardware strip:** 0, 716, 390, 128. Vents, three status lamps and a tiny side monitor, all without text.

Sprite:
- **`ui/autopsy/polaroid.png`:** 76 × 86. A slightly tilted instant photo with an empty 64 × 56 picture area and an empty caption strip below it.

## 7. Death debrief: `ui/scenes/debrief.png`

Reference: `debrief.jpg`.

- **Top monitor:** screen 44, 60, 302, 230, empty.
- **Lower console:** screen 40, 318, 310, 330, empty.
- **Button bay:** 0, 664, 390, 180. Three empty sockets at 24, 690, 92, 112; 132, 690, 92, 112; and 240, 690, 92, 112. Leave the socket area at 340, 700, 44, 44 empty; the knob is a sprite.

Sprites:

| Sheet | Size | What |
|---|---|---|
| `ui/debrief/btn_green.png` | 92 × 112, 2 frames | A square arcade button in green, up and pressed, empty. |
| `ui/debrief/btn_violet.png` | 92 × 112, 2 frames | The same in violet. |
| `ui/debrief/btn_amber.png` | 92 × 112, 2 frames | The same in amber. |
| `ui/debrief/knob.png` | 44 × 44, 2 frames | The reset knob, turned and not turned. |

## Priority

1. The lab home: plates 1, 2 and 3.
2. The autopsy and the debrief: plates 6 and 7.
3. The dossier: plate 4.
4. The intake: plate 5.

## Copy for these screens (Mathew approved 2026-11-11)

The mock-ups were drawn from old screenshots. Their text is checked against `docs/2026-11-07-world-premise.md`:

| Mock-up text | Use |
|---|---|
| Home "SUBJECT 1101", dossier "SUBJECT vs SPECIMEN" | DIVER 1101, DIVER vs STRAIN (player-facing screens say diver) |
| Home "RELEASE SUBJECT" | TODAY'S DIVE |
| Intake "NEW SUBJECT INTAKE" and the 5 rules | Keep the diver release (the contract), in the yellow-clipboard look |
| Autopsy "Subject 1101", "TERMINATED" | As in the mock-up: the autopsy is the lab's own report |
| Debrief "Specimen is still in there. See you tomorrow. — Dr. V" | As in the mock-up (typo fixed): Vey's friendly line with a second meaning |
| Intake sticky "you'll be fine. probably. — Dr. V" | Left off: a note from Vey on the topside contract gives the twist away |
| Console "SPECIMEN: CONTAINED", "ATTEMPTS LEFT: 1", "CLEARANCE RECEIPT", "DEATH DEBRIEF" | As written, with live numbers (done: the console's second line) |

After a cleared run (Mathew 2026-11-11, "use your best judgement"): the debrief is titled FIELD DEBRIEF, stamped STRAIN DESTROYED, and Vey writes "Closer than anyone has come. Tomorrow, then. — Dr. V" (honest on its face; she still wants you back down there).

## Built (2026-11-11)

Gemini delivered full plates and a magenta parts sheet instead of the sprites above. `tools/build_screen_plates.py` and `tools/build_ui_parts.py` crop, key and scale them (raw files in `assets/ui/review/plates_raw/`). The DIVE button is cut from the after-dive plate; the debrief's arcade keys are the plate's own grey keys, lit by a colour layer.

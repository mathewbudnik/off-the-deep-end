// The review gallery's views (review.html, tools/review.js, tools/review_shots.mjs): id, title, and what to look at.
// `flag` is a rough edge the reviewer should know about (optional).
// Add a view here and a renderer in tools/review.js whenever a slice changes what a screen shows.
export const VIEWS = [
  { id: "receipt-death", title: "Receipt after a death", note: "Floor-4 death, one floor event won, day 4 of a streak. Every dive pays, and this one reaches Clearance 4." },
  { id: "receipt-levelup", title: "Receipt with a level-up", note: "First clear, scrolled to the end: the level stamp, a new rank title and the feats recorded. A report this long scrolls.", flag: "The fullest reports are still taller than the sheet. The receipt rows are tighter now, and the report scrolls itself to each part as it is revealed." },
  { id: "file-new", title: "Personnel file, new subject", note: "Level 1: one title, one suit, every feat unknown." },
  { id: "file-veteran", title: "Personnel file, veteran", note: "Field Medic worn (flat until its art lands), a feat title worn, the wardrobe row and the strain colours, Dr. V's line under the suit." },
  { id: "suits", title: "All 16 suits", note: "Standard issue, the final wardrobe of eight on the Clearance track (C5 Burn Team to C50 Glitch), seven strain colours.", flag: "The wardrobe suits are shown in their flat fallback colours: each one's drawn art waits for the 8-direction diver (roadmap 0.6), then the art pipeline (skins design §5)." },
  { id: "home", title: "Home with the worn title", note: "The title sits under the tank plate; tapping the plate opens the file." },
  { id: "board", title: "Board: TODAY", note: "The day's board, with your row pinned under the list. It starts empty at the ET rollover." },
  { id: "board-alltime", title: "Board: ALL TIME", note: "Each player's best run over every day, with the day it was set." },
  { id: "board-mine", title: "Board: MINE", note: "This device's dives: the best one, then every dive newest first. Guests see it too." },
  { id: "pause-sheet", title: "Pause sheet", note: "Polish P1. The pause button (top right in a fight) opens this over the frozen arena: RESUME, the build with each item's numbers at its level, a sound switch and SETTINGS. The ranked daily has no leave; practice does." },
  { id: "resume-count", title: "Resume count", note: "Polish P1. RESUME counts 3-2-1 before the fight runs again; the phone locking or the app going to the background pauses by itself." },
  { id: "settings-home", title: "Settings from home", note: "Polish P2. The SETTINGS wall panel (top right of the lab, where the floating sound and FX buttons were) opens a lab form: music and effects volume, all sound off, screen shake, vibration, damage numbers, reduced effects, left-handed." },
  { id: "settings-pause", title: "Settings from pause", note: "Polish P2. The same form over the pause sheet; changes apply at once and survive a reload." },
  { id: "home-after-board", title: "Home after the dive, board on", note: "Polish P3. The TODAY'S SUBJECTS monitor now opens the daily board and shows today's top three on its screen; a BOARD plate (top left) is the board's door before the dive too." },
  { id: "result-with-rank", title: "Autopsy with the board", note: "Polish P3. The placing is a stamped line that opens the board, and a BOARD button sits beside TRANSMIT." },
  { id: "board-landed", title: "Board opened on your row", note: "Polish P3. Opened from the autopsy, the board scrolls to your row and flashes it; a row below the list stays pinned. MY RECORDS opens the lab's stats." },
  { id: "result-death-killer", title: "Autopsy: terminated by", note: "Polish P5. A death names what killed you, with its sprite and the depth, under the verdict.", flag: "Provisional: the killer is the foe nearest the diver when the last heart went." },
  { id: "result-damage-table", title: "Autopsy: damage by source", note: "Polish P5. The full file lists where the run's damage came from: the gun, items, reactions, burns and toxins, lab events.", flag: "Items are one row: damage events carry no item id yet." },
  { id: "result-clear", title: "Autopsy: the receipt ticks in", note: "Polish P5. Plays live: the Clearance lines tick in one by one with a rising tick, then the total rolls up. A tap lands it at once." },
  { id: "home-living", title: "The living home", note: "Polish P6. The diver breathes in the tank, the strip light catches now and then, the console glows, and DAILY LAB settles in on the first visit. A new suit sweeps the tank with light and SUIT ISSUED.", flag: "The blink and the 8-direction look need an idle sheet (art); this is the code half." },
  { id: "home-glass-tap", title: "Tapping the tank glass", note: "Polish P6. A tap on the glass: the diver turns toward it and flinches, bubbles burst from the tap, a thunk and a buzz.", flag: "Bubbles held mid-rise for the photo." },
  { id: "intake-ticking", title: "Intake: the form arrives", note: "Polish P7. Plays live: the form slides out of the tray and each arrangement line ticks itself in turn (a tap ticks it now). ENTER waits for every tick and a signature." },
  { id: "intake-signed", title: "Intake: ADMITTED", note: "Polish P7. Signing with the pen following the finger; once the ink counts, ADMITTED slams down with a sound and a buzz and the SIGN HERE flag peels off. ENTER tears the copy off.", flag: "The pen is held down mid-stroke for the photo." },
  { id: "briefing-dossier", title: "Briefing: the specimen dossier", note: "Polish P8. The briefing is a document on the desk: the dive, the subject facing the CLASSIFIED specimen, the strain, its three hidden layers, the reels, the gun card pinned on, and below them today's top three and your streak. A stamp sound on open." },
  { id: "stats-fl1", title: "Stats: an FL1 row", note: "Polish P9. A floor-1 death now files as FL1 (it was binned with FL2 while the autopsy said depth 1), today's FL1 marked." },
  { id: "credits", title: "Credits", note: "Polish P10. Off the settings sheet's credits link: who made what, the tools, and the five typefaces with their licences.", flag: "Provisional wording; the design credit names Mathew." },
  { id: "settings-large-text", title: "Settings: larger text, flashes off", note: "Polish P10. Two new boxes: Screen flashes (off stops the full-screen white flashes and the white kill pops) and Larger paper text (paper sheets x1.15; the autopsy is behind)." },
  { id: "shutter-midframe", title: "Screen shutter, halfway", note: "Polish P4. Every change between lab screens drops a metal blind with a clunk and lifts it off the new screen (about a quarter second). Every lab button now presses in with a click and a tick of vibration; sheets open and close with a sound.", flag: "Held halfway for the photo. Reduced motion skips the shutter." },
  { id: "sharecard", title: "Share card", note: "The worn title beside the subject number." },
  { id: "doors", title: "Section doors", note: "ROADMAP 3.1. After reels 1-4: two seeded doors into the next depth, each with its hazard and reward in real numbers. FLOODED (foes +20% speed, +1 pod), VENTS (a breach every 3.5 s, next reel one rarity up) or QUIET (neither).", flag: "Code-drawn hatches; no door art yet." },
];

// The slice under review: the page heading and what changed (tools/review_page.mjs).
export const REVIEW = {
  title: "Board Views Review",
  slice: "Board views (docs/2026-11-10-board-views-design.md): TODAY, ALL TIME and MINE, plus the career screens",
  summary: "Every screen below is the game's own code drawing fixture data, photographed at phone size. Nothing here is a mock-up.",
  changes: [
    "The board page has three tabs: TODAY (resets each day), ALL TIME (each player's best) and MINE (your own dives).",
    "Every ranked dive now ends with a Clearance receipt and a level bar.",
    "Levels issue rank titles; 19 feats are recorded the first time they are earned.",
    "A personnel file opens from the plate under the tank: pick a title and a suit.",
    "14 suits recolour the diver. The worn title shows on home, the board and the share card.",
    "Fixed after the first review: look-alike suit colours separated, board titles on their own line, a tighter receipt.",
  ],
};

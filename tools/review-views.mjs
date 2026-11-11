// The review gallery's views (review.html, tools/review.js, tools/review_shots.mjs): id, title, and what to look at.
// `flag` is a rough edge the reviewer should know about (optional).
// Add a view here and a renderer in tools/review.js whenever a slice changes what a screen shows.
export const VIEWS = [
  { id: "receipt-death", title: "Receipt after a death", note: "Floor-4 death, one floor event won, day 4 of a streak. Every dive pays, and this one reaches Clearance 4." },
  { id: "receipt-levelup", title: "Receipt with a level-up", note: "First clear, scrolled to the end: the level stamp, a new rank title and the feats recorded. A report this long scrolls.", flag: "The fullest reports are still taller than the sheet. The receipt rows are tighter now, and the report scrolls itself to each part as it is revealed." },
  { id: "file-new", title: "Personnel file, new subject", note: "Level 1: one title, one suit, every feat unknown." },
  { id: "file-veteran", title: "Personnel file, veteran", note: "Deep Navy worn, a feat title worn, four suits issued." },
  { id: "suits", title: "All 14 suits", note: "The diver's sheet recoloured in code. Seven unlock by level, seven by strain feat." },
  { id: "home", title: "Home with the worn title", note: "The title sits under the tank plate; tapping the plate opens the file." },
  { id: "board", title: "Board rows", note: "Suit chip and title on each row (the board server is still off in the live game)." },
  { id: "sharecard", title: "Share card", note: "The worn title beside the subject number." },
];

// The slice under review: the page heading and what changed (tools/review_page.mjs).
export const REVIEW = {
  title: "Lab Career Review",
  slice: "Roadmap Phase 1 · career slices C1 to C6, the share card, and the rough-edge fixes",
  summary: "Every screen below is the game's own code drawing fixture data, photographed at phone size. Nothing here is a mock-up.",
  changes: [
    "Every ranked dive now ends with a Clearance receipt and a level bar.",
    "Levels issue rank titles; 19 feats are recorded the first time they are earned.",
    "A personnel file opens from the plate under the tank: pick a title and a suit.",
    "14 suits recolour the diver. The worn title shows on home, the board and the share card.",
    "Fixed after the first review: look-alike suit colours separated, board titles on their own line, a tighter receipt.",
  ],
};

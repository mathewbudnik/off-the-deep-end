// DOSE's lines and Dr. Vey's notes (docs/2026-11-07-dose-bible.md §6). Draft pools for direction: the copy pass rewrites them.
// DOSE: 3-9 words, one idea, a cheery service phrase plus the wrong detail. Vey: lowercase, 6 words or fewer.
export const DOSE_LINES = {
  wake: ["Pharmacy's open. Pharmacist's damp.", "Now serving: you. Only you.", "Welcome back. Mind the puddle."],
  dispatch: ["Your order's in the tube. Literally.", "Fresh from the pipeline.", "Sending it down. Everything here goes down."],
  common: ["Over the counter, under the radar.", "Generic brand. Same side effects.", "Standard issue. Issues standard."],
  rare: ["Handle with care. Or gloves.", "Twist to open. Twist to regret.", "Prescription strength. Mostly prescription."],
  prismatic: ["Cold storage. Hot property.", "Keep frozen. Unlike your colleagues.", "Chilled to perfection. Thaw responsibly."],
  mythic: ["That one's above my pay grade. I'm unpaid.", "Clearance denied. Vey, you sly thing.", "Override accepted. Liability transferred."],
  upgrade: ["Hold on. That's not on the manifest.", "Wrong shelf. Better shelf."],
  flush: ["Returns? Of course. No questions. One question.", "Return to sender. Sender is me.", "Back it goes. The pipes love a refund."],
  flush3: ["Shopping around. In a pharmacy. Bold.", "Third opinion? I'm all the doctors."],
  idle: ["Take your time. The ocean's patient.", "No rush. Pressure's only rising.", "Browse freely. Freely is a strong word."],
  taken: ["Take as directed. Directions unclear.", "Excellent choice. All choices are excellent.", "Filled. Billed to no one."],
  hurt: ["You look unwell. Professionally speaking.", "Leaking? Me too. Let's not compare."],
  reward: ["Still here? Me too.", "Still here? Loyalty points doubled."],
};
// Repeated boops climb this ladder in order; past the end, Vey's note appears on the glass (BOOP_NOTE).
export const BOOP_LINES = ["Ow.", "That's my face.", "Please don't touch the pharmacist.", "I'm logging this. Somewhere.", "Ma'am. Sir. Diver."];
export const BOOP_NOTE = "stop poking it. it remembers.";
export const VEY_NOTES = ["sealed this one myself.", "tom didn't make it.", "don't. (i did.)", "if you're reading this, run."];
export const VEY_STICKIES = ["it still sets out 300 cups.", "be nice to it. please.", "it thinks i'm on leave.", "don't let it see you limp."];
export const SMALL_PRINT = "Side effects: probable.";

export const words = (s) => s.trim().split(/\s+/).length;

// A TRANSMIT button: one share at a time, and the outcome shown on the button (a silent copy looks like a dead tap).
const LABELS = { shared: "SENT", copied: "COPIED", downloaded: "SAVED", failed: "FAILED" };

// share() -> Promise<"shared" | "copied" | "downloaded" | "cancelled" | "failed">
export function bindTransmit(button, share) {
  const idle = button.textContent;
  let pending = false;
  button.addEventListener("click", async () => {
    if (pending) return;
    pending = true;
    button.textContent = "SENDING…";
    let out = "failed";
    try { out = await share(); } catch { out = "failed"; }
    button.textContent = LABELS[out] ?? idle; // cancelled: back to the label
    pending = false;
  });
}

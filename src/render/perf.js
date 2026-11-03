// Frame pacing, for the dev frame meter and the automatic "reduce effects" switch. Real frame gaps only, never the sim.
export const PERF_WINDOW = 180; // about 3 s at 60 fps
export const SLOW_MS = 1000 / 45; // an average frame slower than 45 fps over the window means the machine is struggling
const IGNORE_MS = 250; // a backgrounded tab's throttled frames say nothing about the machine

export const createPerf = () => ({ gaps: [], slow: false });

// Records one frame gap. Returns true on the frame the machine is first judged slow; slow then stays on for the session.
export function perfFrame(p, gapMs) {
  if (!(gapMs > 0) || gapMs > IGNORE_MS) return false;
  p.gaps.push(gapMs);
  if (p.gaps.length > PERF_WINDOW) p.gaps.shift();
  if (p.slow || p.gaps.length < PERF_WINDOW) return false;
  p.slow = p.gaps.reduce((a, b) => a + b, 0) / p.gaps.length > SLOW_MS;
  return p.slow;
}

export function perfStats(p) {
  if (!p.gaps.length) return { fps: 0, p95: 0 };
  const sorted = [...p.gaps].sort((a, b) => a - b);
  const avg = p.gaps.reduce((a, b) => a + b, 0) / p.gaps.length;
  return { fps: 1000 / avg, p95: sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] };
}

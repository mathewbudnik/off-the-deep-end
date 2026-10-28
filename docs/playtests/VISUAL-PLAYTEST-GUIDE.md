# Scripted visual playtests (browser, `?sim`)

The headless report (`node tools/playtest_report.mjs`) tells you *what* happens. This guide tells you how to *see* it: drive the real page frame by frame from the console, stop at the key moments, take screenshots, and check them against the list at the end.

## 1. Start the page

```bash
# from the folder that contains daily-lab/ (the server serves that folder)
python3 tools/nocache_server.py 8766
```

Open `http://localhost:8766/daily-lab/?sim&fresh&key=2026-10-27` (use the folder name of your checkout or worktree in place of `daily-lab`).

- `sim` exposes `window.__game`, `__frame(dt)`, `__start()` and `__simulateRun`, and does **not** start the loop. These hooks work only on localhost.
- `fresh` uses in-memory storage, so the real daily attempt is never spent. Reload to start over.
- `key=YYYY-MM-DD` picks the day: the boss strain rotates sentinel, hive_mother, prism_core by day of year.
- For a phone-shaped view, set the viewport to 375x812 before you load the page (the browser pane's `resize_window` preset `mobile`).

## 2. The helper

Paste this once per page load. It steps the real `game.js` with the harness autopilot (the same bot the headless report uses), then draws one frame.

```js
const g = __game, { autopilot } = await import("./src/harness.js");
window.pt = {
  g,
  // Step with the bot until pred(game, world) is true, the game leaves fight/endless (reel, pick, final choice, result), or maxS sim seconds pass.
  run(pred, maxS = 300, dt = 1 / 20) {
    for (let t = 0; t < maxS && !pred(g, g.world); t += dt) {
      if (g.state !== "fight" && g.state !== "endless") break;
      g.step(dt, autopilot(g.world));
    }
    const w = g.world; // batch steps queue every damage number at once: drop them so the screenshot shows one frame's worth
    w.events.damage.length = 0; w.events.kills.length = 0;
    __frame(0); // dt 0 renders and syncs the UI without stepping
    return pred(g, w);
  },
  god() { g.world.bonusMaxHp = 1e9; g.world.player.hp = 1e9; }, // same as the dev kit's God box
  skipMenus() { // takes the first card on any reel, pod or bonus pick
    if (g.state === "reel") g.takeReel(g.reelOffers[0]);
    else if (g.state === "pick") g.takePick(g.world.pendingPick.offers[0]);
    else if (g.state === "reward") g.takeReward(g.rewardOffers[0]);
    __frame(0);
  },
};
g.dive(); g.release(g.day.draft[0]); __frame(0); // 1-tap start with the first draft card
```

Why not `__frame(1/20)` in a loop? `__frame` steps with the real touch input, so the diver stands still and dies. The page's own `requestAnimationFrame` loop runs at about 2 fps in a hidden browser pane, so never rely on `__start()` for timing.

Real-time things (reel spin, banner and hint animations, `setTimeout` UI) still run on the wall clock. After a state change, wait about a second before you take the screenshot.

## 3. Key moments

Take a screenshot (`computer` → `screenshot`, or `zoom` on a region to read card text) at each stop.

| Moment | How to stop there | Check |
| --- | --- | --- |
| Floor card | right after the helper's last line: `g.world.state === "cue" && g.world.cue.kind === "floor"` | "FLOOR N" is readable; the opening pack of swarmers is already placed at the bulkheads |
| First fight | `pt.run((g, w) => w.state === "fight" && w.tierT > 3)` | the diver is centred, darts fly to the nearest enemy, hearts in the HUD |
| Supply pod | `pt.run((g, w) => !!w.pod && w.pod.state === "landed")` | the pod is easy to see and clearly reachable; the hint text matches |
| Reel (floor clear) | `pt.run((g) => g.state === "reel")`, wait 1 s | three cards, icon, name, element tag and one line each; the title says FLOOR N CLEAR |
| Event card | `pt.skipMenus(); pt.run((g, w) => w.state === "cue" && w.cue.kind === "event")` | the goal line (for example KILL 5 UP CLOSE) and the reward icon are readable over the fight |
| Event tracker | `pt.run((g, w) => w.challenge?.status === "active" && w.challenge.t > 2)` | the progress is visible; the zone, canisters, drone or marked enemy stands out |
| Boss arrival | `pt.god();` then loop `pt.skipMenus(); pt.run((g, w) => w.tier === 6 && w.enemies.some((e) => e.boss), 60)` until true | the boss name and layer bar sit at the top, and the boss is in view or signposted |
| Boss layer 2, 3 | `pt.run((g, w) => w.enemies.find((e) => e.boss)?.boss.phaseIndex >= 1, 300)` (then `>= 2`) | the layer break reads as a hit (shake, swarmer wave from four edges); the bar and colour change |
| Result / autopsy | each floor starts at full hearts, so drop to 1 heart again after every menu: `for (let i = 0; i < 30 && g.state !== "result"; i++) { pt.skipMenus(); g.world.bonusMaxHp = 0; g.world.player.hp = 1; pt.run((g) => g.state !== "fight", 60); }`, wait 1 s | boss strain, intended counter and the drafted build are shown |

Shortcuts: the in-page **DEV** button opens the dev kit (presets, start tier, god mode, spawn pod, kill all, start any event type). It is the fastest way to reach floor 6 or a given event. `__challenges` is the challenges module if you want to build an event spec yourself.

A weak first-card build can take minutes of sim time to break a boss layer even in god mode. For boss shots, pick a preset (dev kit "All mythics L3") or raise `maxS`.

## 4. What a human tester should look for

Readability
- Can you tell at a glance which enemy the darts are aiming at? Do darts read against every floor tint?
- Are damage numbers useful or just noise? Look hardest late, with reactions firing.
- Do the hint toasts fit the moment they show? A hint that belongs to an event or pod that has already ended is a bug.
- At phone width, does any card line wrap badly or clip? Are the hearts readable at 5 and at 10?
- Is the event goal clear from the card alone in 0.5 s? Is the reward (pick, heal, level up) obvious?
- Boss: is it clear which layer is up and which element would counter it? Does "resist" (0.5x) damage look different from "strong" (1.5x)?

Feel
- Floor 1: does the opening pack arrive in the first second? Is there dead air anywhere on a floor?
- Hurt: is every lost heart clearly caused by something you could see (contact, lunge wind-up, enemy shot)?
- Kills: hitstop and shake on big kills and layer breaks only, never on every dart.
- Reel: rising ticks, then each card locks with a chime. Does one tap feel enough?

Build expression
- After a pick, does the diver's suit change visibly? Are there no floating dot fallbacks?
- When a reaction fires for the first time, does its banner name it? Can you tell what it did?

Broken signals (report with the seed, `key` and a screenshot)
- Anything that never spawns, never ends, or freezes the fight (for example a pick that opens on a frame where the floor ends).
- NaN or `Infinity` in the HUD or in numbers; enemies stuck in walls; a pod that lands under the HUD.

## 5. Recording findings

Add a section to that day's `docs/playtests/<date>-playtest-report.md`, or write a new `docs/playtests/<date>-visual.md`, with: the URL (key), the stop condition used, the screenshot, and what was wrong. Keep the screenshots out of `assets/`.

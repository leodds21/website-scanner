import { describe, expect, it } from "vitest";
import {
  ACCELERATION,
  FINISH_MS,
  INITIAL_PROGRESS,
  MAX_SPEED,
  advanceProgress,
  expectedProgress,
  type ProgressState,
} from "./useSmoothProgress";

const FRAME_MS = 16;

type Run = { times: number[]; shown: number[] };

/**
 * Plays a whole analysis in 16 ms frames. `steps` are the moments each check
 * finishes, with the share of the wait it stands for; `finishAt` is when the
 * last one lands.
 */
function play(seconds: number, steps: { atS: number; weight: number }[]): Run {
  let state: ProgressState = INITIAL_PROGRESS;
  const times: number[] = [];
  const shown: number[] = [];
  const total = steps.reduce((sum, step) => sum + step.weight, 0);
  for (let t = 0; t < seconds * 1000; t += FRAME_MS) {
    const done = steps.filter((step) => step.atS * 1000 <= t).reduce((sum, step) => sum + step.weight, 0);
    state = advanceProgress(state, { elapsedMs: t, realPercent: (done / total) * 100 }, FRAME_MS);
    times.push(t);
    shown.push(state.shown);
  }
  return { times, shown };
}

// What the app really does: six quick checks, then the slow PageSpeed.
const OWN_THEN_PAGESPEED = [
  { atS: 1.2, weight: 7 },
  { atS: 1.6, weight: 3 },
  { atS: 2.4, weight: 8 },
  { atS: 2.9, weight: 4 },
  { atS: 3.8, weight: 8 },
  { atS: 5.1, weight: 10 },
  { atS: 28, weight: 60 },
];

// Largest rise over any window of the given length, in points.
function biggestRise(run: Run, windowS: number, fromS = 0, toS = Infinity): number {
  const span = Math.round((windowS * 1000) / FRAME_MS);
  let worst = 0;
  for (let i = 0; i + span < run.shown.length; i++) {
    if (run.times[i] < fromS * 1000 || run.times[i + span] > toS * 1000) continue;
    worst = Math.max(worst, run.shown[i + span] - run.shown[i]);
  }
  return worst;
}

describe("a whole analysis", () => {
  const run = play(32, OWN_THEN_PAGESPEED);

  it("never moves backwards", () => {
    for (let i = 1; i < run.shown.length; i++) expect(run.shown[i]).toBeGreaterThanOrEqual(run.shown[i - 1]);
  });

  it("never rises faster than its top speed while the checks run, not even when six finish within seconds", () => {
    // Up to the moment the last check lands at 28 s.
    expect(biggestRise(run, 1, 0, 28)).toBeLessThanOrEqual(MAX_SPEED + 0.2);
    expect(biggestRise(run, 0.1, 0, 28)).toBeLessThanOrEqual(MAX_SPEED * 0.1 + 0.05);
  });

  it("keeps moving while the slow check runs, instead of waiting and then leaping", () => {
    for (let from = 6; from + 2 <= 28; from += 2) {
      const at = (s: number) => run.shown[Math.round((s * 1000) / FRAME_MS)];
      expect(at(from + 2) - at(from)).toBeGreaterThan(0.9);
    }
  });

  it("does not leap in the last stretch either: the sweep to 100 is spread over its full time", () => {
    const frame = biggestRise(run, FRAME_MS / 1000, 28, 31);
    // The steepest frame of the sweep, from wherever it started.
    expect(frame).toBeLessThan(0.8);
    expect(run.shown.at(-1)).toBe(100);
  });

  it("stays under 100 until every check is done", () => {
    const beforeLast = run.shown.filter((_, i) => run.times[i] < 28_000);
    expect(Math.max(...beforeLast)).toBeLessThan(99.01);
  });
});

describe("a long wait", () => {
  it("never claims to be finished, however long the slow check takes", () => {
    const run = play(600, OWN_THEN_PAGESPEED.slice(0, 6).concat([{ atS: 10_000, weight: 60 }]));
    expect(Math.max(...run.shown)).toBeLessThan(99.01);
  });
});

describe("a check finishing early, or late", () => {
  it("glides to a real jump at its top speed instead of snapping to it", () => {
    let state: ProgressState = INITIAL_PROGRESS;
    state = advanceProgress(state, { elapsedMs: 0, realPercent: 80 }, FRAME_MS);
    expect(state.shown).toBeLessThan(0.1);
    for (let t = FRAME_MS; t < 4000; t += FRAME_MS) state = advanceProgress(state, { elapsedMs: t, realPercent: 80 }, FRAME_MS);
    expect(state.shown).toBeGreaterThan(15);
    expect(state.shown).toBeLessThan(40);
  });

  it("speeds up gradually, not instantly", () => {
    const first = advanceProgress(INITIAL_PROGRESS, { elapsedMs: 0, realPercent: 80 }, FRAME_MS);
    expect(first.velocity).toBeLessThanOrEqual(ACCELERATION * (FRAME_MS / 1000) + 1e-9);
  });

  it("does not leap after a long gap between frames (a backgrounded tab)", () => {
    const after = advanceProgress({ shown: 10, velocity: 0, finish: null }, { elapsedMs: 60_000, realPercent: 60 }, 60_000);
    expect(after.shown).toBeLessThan(10 + 1);
  });

  it("finishes in the same time whether it was far behind or close", () => {
    for (const from of [20, 60, 90]) {
      let state: ProgressState = { shown: from, velocity: 0, finish: null };
      let t = 0;
      while (state.shown < 100 && t < 10_000) {
        t += FRAME_MS;
        state = advanceProgress(state, { elapsedMs: 40_000 + t, realPercent: 100 }, FRAME_MS);
      }
      expect(t).toBeGreaterThan(FINISH_MS - 2 * FRAME_MS);
      expect(t).toBeLessThan(FINISH_MS + 2 * FRAME_MS);
    }
  });
});

describe("expectedProgress", () => {
  it("rises steadily, slowing as it nears its ceiling, and never passes it", () => {
    const at = [0, 5, 10, 20, 40, 80].map((s) => expectedProgress(s * 1000));
    for (let i = 1; i < at.length; i++) expect(at[i]).toBeGreaterThan(at[i - 1]);
    expect(at[0]).toBe(0);
    expect(expectedProgress(1_000_000)).toBeLessThanOrEqual(95);
  });
});

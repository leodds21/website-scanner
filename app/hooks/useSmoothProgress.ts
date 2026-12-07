import { useEffect, useRef, useState } from "react";

/**
 * The progress shown while the checks run. It's an estimate, and it moves like
 * a real one: steadily, never faster than MAX_SPEED while waiting, never
 * stalling and then leaping.
 *
 * Two things push it forward. The clock, along a curve that slows toward a
 * ceiling it never passes (what a typical run looks like). And the checks
 * that really finished: each counts for its share, and the bar glides to it
 * at the same limited speed instead of jumping. When every check is done it
 * eases to 100 over a fixed FINISH_MS, so the last stretch is a sweep too.
 */

// Where the clock alone stops: the rest is for the checks that are really done.
export const EXPECTED_CEILING = 95;
// How fast the clock curve bends toward its ceiling; a typical run takes about this long to feel done.
export const EXPECTED_TAU_MS = 14_000;
// Finished checks count for this much of their share, so the end is always left to the finish sweep.
export const REAL_SHARE = 0.95;
// Fastest the bar moves while waiting, in points per second, and how quickly it speeds up or slows down.
export const MAX_SPEED = 7;
export const ACCELERATION = 10;
// The time the final sweep to 100 takes. The analysis holds the report back this long.
export const FINISH_MS = 1_700;
// A background tab pauses frames; the first one back must not leap.
const MAX_FRAME_MS = 100;

export type ProgressState = {
  shown: number;
  // Points per second.
  velocity: number;
  // Set once every check is done: where the sweep started, and how long it has run.
  finish: { from: number; elapsedMs: number } | null;
};

export const INITIAL_PROGRESS: ProgressState = { shown: 0, velocity: 0, finish: null };

export function expectedProgress(elapsedMs: number): number {
  return EXPECTED_CEILING * (1 - Math.exp(-elapsedMs / EXPECTED_TAU_MS));
}

// Zero slope at both ends, so the sweep neither starts nor lands abruptly.
const smootherstep = (p: number) => p * p * p * (p * (p * 6 - 15) + 10);

// Pure, so the curve can be tested without a clock.
export function advanceProgress(state: ProgressState, input: { elapsedMs: number; realPercent: number }, dtMs: number): ProgressState {
  const dt = Math.min(Math.max(dtMs, 0), MAX_FRAME_MS);

  if (input.realPercent >= 100 || state.finish) {
    const finish = state.finish ?? { from: state.shown, elapsedMs: 0 };
    const elapsedMs = Math.min(finish.elapsedMs + dt, FINISH_MS);
    const shown = finish.from + (100 - finish.from) * smootherstep(elapsedMs / FINISH_MS);
    const velocity = dt > 0 ? ((shown - state.shown) * 1000) / dt : 0;
    return { shown: Math.max(state.shown, shown), velocity, finish: { from: finish.from, elapsedMs } };
  }

  // Never 100 before the checks are: the sweep owns the last point.
  const target = Math.min(99, Math.max(expectedProgress(input.elapsedMs), input.realPercent * REAL_SHARE));
  const wanted = Math.min(Math.max((target - state.shown) * 1.5, 0), MAX_SPEED);
  const step = ACCELERATION * (dt / 1000);
  const velocity = Math.min(Math.max(wanted, state.velocity - step), state.velocity + step);
  const shown = Math.min(state.shown + (velocity * dt) / 1000, target);
  return { shown: Math.max(state.shown, shown), velocity, finish: null };
}

export function useSmoothProgress(realPercent: number): number {
  const [shown, setShown] = useState(0);
  const real = useRef(realPercent);

  useEffect(() => {
    real.current = realPercent;
  }, [realPercent]);

  useEffect(() => {
    const startedAt = performance.now();
    let state = INITIAL_PROGRESS;
    let last = startedAt;

    let frame = requestAnimationFrame(function tick(now) {
      state = advanceProgress(state, { elapsedMs: now - startedAt, realPercent: real.current }, now - last);
      last = now;
      // Rounded so React skips frames where nothing visibly moved.
      setShown(Math.round(state.shown * 10) / 10);
      frame = requestAnimationFrame(tick);
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  return shown;
}

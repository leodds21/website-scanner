import type { AggregatedScore, ScoreComponentKey } from "./score";
import { SCAN_STEPS, type StepKey } from "./scanSteps";

export const RING_TICKS = 100;

// Ring geometry in viewBox units (-210 to 210), shared by the page and the share image.
export const RING_INNER = 168;
export const RING_OUTER = 192;
export const SEGMENT_GAP_DEG = 2.6;
// A ring of seven checks needs a clearer seam than one of four categories.
export const SCAN_GAP_DEG = 6;

export function polar(deg: number, r: number): { x: number; y: number } {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: Math.cos(rad) * r, y: Math.sin(rad) * r };
}

/** Angle of each tick, with a small gap where one segment meets the next. */
export function tickAngles(segments: { start: number; ticks: number }[], total: number, gapDeg = SEGMENT_GAP_DEG): number[] {
  const angles: number[] = [];
  const gap = segments.length > 1 ? gapDeg : 0;
  for (const segment of segments) {
    const start = (segment.start / total) * 360 + gap / 2;
    const span = (segment.ticks / total) * 360 - gap;
    for (let i = 0; i < segment.ticks; i++) angles.push(start + ((i + 0.5) * span) / segment.ticks);
  }
  return angles;
}

export type RingSegmentInput<K extends string = string, O extends string = string> = {
  key: K;
  // Share of the ring, in any unit: spans are scaled to RING_TICKS.
  span: number;
  // How much of the segment is lit, 0 to 1.
  fill: number;
  // What took the unlit part, in proportion to each weight.
  losses?: { key: O; weight: number }[];
};

export type RingTick<K extends string = string, O extends string = string> = {
  segment: K;
  // 0 to 1: the tick at the edge of the fill can be partly lit.
  lit: number;
  owner: O | null;
};

export type RingSegment<K extends string = string> = { key: K; start: number; ticks: number };

/** Whole ticks per segment that add up to RING_TICKS (largest remainder). */
function allocate(spans: number[]): number[] {
  const total = spans.reduce((sum, span) => sum + span, 0);
  if (total <= 0) return spans.map(() => 0);
  const exact = spans.map((span) => (span / total) * RING_TICKS);
  const whole = exact.map(Math.floor);
  let left = RING_TICKS - whole.reduce((sum, n) => sum + n, 0);
  const byRemainder = exact.map((value, index) => ({ index, rest: value - whole[index] })).sort((a, b) => b.rest - a.rest);
  for (const { index } of byRemainder) {
    if (left-- <= 0) break;
    whole[index]++;
  }
  return whole;
}

export function layoutRing<K extends string, O extends string>(inputs: RingSegmentInput<K, O>[]) {
  const counts = allocate(inputs.map((input) => input.span));
  const ticks: RingTick<K, O>[] = [];
  const segments: RingSegment<K>[] = [];

  inputs.forEach((input, index) => {
    const count = counts[index];
    const fill = Math.min(Math.max(input.fill, 0), 1) * count;
    const losses = (input.losses ?? []).filter((loss) => loss.weight > 0);
    const lossTotal = losses.reduce((sum, loss) => sum + loss.weight, 0);
    let end = fill;
    const bounds = losses.map((loss) => ({ key: loss.key, end: (end += ((count - fill) * loss.weight) / lossTotal) }));

    segments.push({ key: input.key, start: ticks.length, ticks: count });
    for (let i = 0; i < count; i++) {
      const lit = Math.min(Math.max(fill - i, 0), 1);
      const center = i + 0.5;
      const owner = lit === 1 ? null : (bounds.find((bound) => center <= bound.end) ?? bounds.at(-1))?.key ?? null;
      ticks.push({ segment: input.key, lit, owner });
    }
  });

  return { ticks, segments };
}

export type CategoryKey = "performance" | "seo" | "accessibility" | "security";
const CATEGORIES: CategoryKey[] = ["performance", "seo", "accessibility", "security"];

/**
 * The overall score drawn as ticks: the measured categories share the ring
 * equally and each lights in proportion to its score, so the lit ticks add up
 * to the overall score (the average of the measured categories). The dark
 * ticks are split among the measurements that lost points.
 */
export function scoreRing(score: AggregatedScore) {
  const inputs: RingSegmentInput<CategoryKey, ScoreComponentKey>[] = [];
  for (const key of CATEGORIES) {
    const result = score[key];
    if (result.score === null) continue;
    inputs.push({
      key,
      span: 1,
      fill: result.score / 100,
      losses: result.components.filter((component) => component.lost > 0).map((component) => ({ key: component.key, weight: component.lost })),
    });
  }
  return layoutRing(inputs);
}

// Relative duration of each check: PageSpeed is most of the wait. Adds up to 100.
export const STEP_WEIGHT: Record<StepKey, number> = {
  https: 7,
  securityHeaders: 3,
  metaTags: 8,
  altImages: 4,
  sitemapRobots: 8,
  brokenLinks: 10,
  pagespeed: 60,
};

/** The scan plan drawn as ticks, each check's share sized by how long it usually takes. */
export function scanRing(completed: ReadonlySet<StepKey>) {
  return layoutRing<StepKey, never>(SCAN_STEPS.map((key) => ({ key, span: STEP_WEIGHT[key], fill: completed.has(key) ? 1 : 0 })));
}

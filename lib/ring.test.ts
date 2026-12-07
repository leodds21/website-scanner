import { describe, expect, it } from "vitest";
import { RING_TICKS, layoutRing, scanRing, scoreRing } from "./ring";
import type { AggregatedScore } from "./score";

const litSum = (ticks: { lit: number }[]) => ticks.reduce((sum, tick) => sum + tick.lit, 0);

// info.cern.ch, as the live scanner reported it.
const CERN: AggregatedScore = {
  overall: 56,
  overallSeverity: "atencao",
  performance: { score: 100, severity: "ok", partial: false, components: [{ key: "google-performance", value: 100, lost: 0 }] },
  seo: {
    score: 66,
    severity: "atencao",
    partial: false,
    components: [
      { key: "google-seo", value: 90, lost: 3 },
      { key: "title", value: 100, lost: 0 },
      { key: "description", value: 0, lost: 25 },
      { key: "links", value: 75, lost: 6, count: 4 },
    ],
  },
  accessibility: {
    score: 58,
    severity: "atencao",
    partial: false,
    components: [
      { key: "google-accessibility", value: 74, lost: 9 },
      { key: "viewport", value: 0, lost: 33 },
    ],
  },
  security: { score: 0, severity: "critico", partial: false, components: [{ key: "https", value: 0, lost: 100 }] },
};

describe("scoreRing", () => {
  it("lights as many ticks as the overall score", () => {
    const { ticks, segments } = scoreRing(CERN);
    expect(ticks).toHaveLength(RING_TICKS);
    expect(segments.map((segment) => segment.ticks)).toEqual([25, 25, 25, 25]);
    expect(litSum(ticks)).toBeCloseTo(56);
  });

  it("splits the dark ticks among the measurements that lost points", () => {
    const seo = scoreRing(CERN).ticks.filter((tick) => tick.segment === "seo" && tick.lit < 1);
    const owners = seo.map((tick) => tick.owner);
    // 8.5 dark ticks: description took 25 of the 34 points lost (the half-lit tick
    // included), links 6, Google 3.
    expect(owners.filter((owner) => owner === "description")).toHaveLength(7);
    expect(owners.filter((owner) => owner === "links")).toHaveLength(1);
    expect(owners.filter((owner) => owner === "google-seo")).toHaveLength(1);
    expect(owners).not.toContain("title");
  });

  it("leaves unmeasured categories out, so the lit ticks still add up to the overall score", () => {
    const blocked: AggregatedScore = {
      ...CERN,
      overall: 0,
      performance: { score: null, severity: "indisponivel", reason: "timeout" },
      seo: { score: null, severity: "indisponivel", reason: "timeout" },
      accessibility: { score: null, severity: "indisponivel", reason: "timeout" },
    };
    const { ticks, segments } = scoreRing(blocked);
    expect(segments).toEqual([{ key: "security", start: 0, ticks: 100 }]);
    expect(litSum(ticks)).toBe(0);
    expect(new Set(ticks.map((tick) => tick.owner))).toEqual(new Set(["https"]));
  });

  it("gives three measured categories 100 ticks between them", () => {
    const three: AggregatedScore = { ...CERN, overall: 75, security: { score: null, severity: "indisponivel", reason: "timeout" } };
    const { ticks, segments } = scoreRing(three);
    expect(segments.reduce((sum, segment) => sum + segment.ticks, 0)).toBe(100);
    expect(litSum(ticks)).toBeCloseTo((100 / 3) * 1 + 34 * 0.66 + 33 * 0.58, 0);
  });
});

describe("layoutRing", () => {
  it("marks a fully lit segment as owned by nothing", () => {
    const { ticks } = layoutRing([{ key: "a", span: 1, fill: 1, losses: [{ key: "x", weight: 5 }] }]);
    expect(ticks.every((tick) => tick.lit === 1 && tick.owner === null)).toBe(true);
  });

  it("gives an empty ring no ticks instead of dividing by zero", () => {
    expect(layoutRing([]).ticks).toEqual([]);
  });
});

describe("scanRing", () => {
  it("sizes each check by its usual share of the wait", () => {
    const { segments } = scanRing(new Set());
    expect(segments.find((segment) => segment.key === "pagespeed")?.ticks).toBe(60);
    expect(segments.reduce((sum, segment) => sum + segment.ticks, 0)).toBe(100);
  });

  it("lights only the checks that finished", () => {
    const { ticks } = scanRing(new Set(["https", "metaTags"]));
    expect(litSum(ticks)).toBe(15);
  });
});

import { ImageResponse } from "next/og";

import type { Locale } from "../i18n/locale";
import type { StepKey } from "@/lib/scanSteps";
import { OG_FONT, ogFonts } from "./ogFonts";
import { OgMark } from "./ogMark";
import { RING_INNER, RING_OUTER, SCAN_GAP_DEG, polar, scanRing, tickAngles } from "@/lib/ring";

export const OG_SIZE = { width: 1200, height: 630 };

const COPY: Record<Locale, { alt: string; headline: string; subline: string }> = {
  "pt-BR": {
    alt: "lsdias.dev scanner: veja o que um site faz bem e o que falha",
    headline: "Veja o que um site faz bem e o que falha.",
    subline: "Performance, SEO, acessibilidade e segurança em menos de um minuto.",
  },
  en: {
    alt: "lsdias.dev scanner: see what a site gets right and what it doesn't",
    headline: "See what a site gets right and what it doesn't.",
    subline: "Performance, SEO, accessibility and security in under a minute.",
  },
};

export const homeOgAlt = (locale: Locale) => COPY[locale].alt;

// The home page's dial in mid-scan: the checks that usually land first are lit,
// PageSpeed, the longest, still out. Same ring as the app, so the preview and the page match.
const RING = { lit: "#cfe3ff", dim: "#3d5380" };
const LANDED = new Set<StepKey>(["https", "securityHeaders", "metaTags", "altImages", "sitemapRobots", "brokenLinks"]);

function Dial({ size }: { size: number }) {
  const { ticks, segments } = scanRing(LANDED);
  const angles = tickAngles(segments, ticks.length, SCAN_GAP_DEG);
  return (
    <div style={{ display: "flex", position: "relative", width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <svg width={size} height={size} viewBox="-210 -210 420 420" style={{ position: "absolute", top: 0, left: 0 }}>
        {ticks.map((tick, index) => {
          const inner = polar(angles[index], RING_INNER);
          const outer = polar(angles[index], RING_OUTER);
          return (
            <line key={index} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke={tick.lit > 0 ? RING.lit : RING.dim} strokeWidth={3.6} strokeLinecap="round" />
          );
        })}
      </svg>
      <OgMark height={size * 0.26} gap={0} />
    </div>
  );
}

// Generated, so it can't drift from the app's palette.
export async function homeOgImage(locale: Locale) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", padding: "72px", background: "#06080d", fontFamily: OG_FONT.body }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: 24 }}>
          <div style={{ display: "flex", alignItems: "center", fontFamily: OG_FONT.heading, fontSize: 34, fontWeight: 600, marginBottom: 36 }}>
            <OgMark height={36} />
            <span style={{ color: "#edf4ff" }}>lsdias</span>
            <span style={{ color: "#7fc4ff" }}>.dev</span>
            <span style={{ color: "#8193ae", fontFamily: OG_FONT.mono, fontSize: 22, fontWeight: 500, marginLeft: 14 }}>/ scanner</span>
          </div>
          <div style={{ display: "flex", fontFamily: OG_FONT.heading, fontSize: 60, fontWeight: 600, lineHeight: 1.08, letterSpacing: -2, color: "#edf4ff" }}>
            {COPY[locale].headline}
          </div>
          <div style={{ display: "flex", fontSize: 27, fontWeight: 500, marginTop: 28, color: "#aab8ca" }}>{COPY[locale].subline}</div>
        </div>
        <Dial size={400} />
      </div>
    ),
    { ...OG_SIZE, fonts: await ogFonts() },
  );
}

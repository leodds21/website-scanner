import { ImageResponse } from "next/og";
import { DICTIONARIES } from "../i18n/dictionaries";
import { INTL_LOCALE, type Locale } from "../i18n/locale";
import { OG_SIZE, homeOgImage } from "./homeOgImage";
import { OG_FONT, ogFonts } from "./ogFonts";
import { OgMark } from "./ogMark";
import { getStoredReport } from "@/lib/reportStore";
import { RING_INNER, RING_OUTER, polar, scoreRing, tickAngles } from "@/lib/ring";
import type { Severity } from "@/lib/score";

// Same tokens as app/globals.css.
const COLOR = { bg: "#0b0d12", surface: "#0f1626", line: "#1c2536", text: "#edf4ff", muted: "#aab8ca", subtle: "#8193ae", link: "#7fc4ff" };
const SEVERITY_COLOR: Record<Severity, string> = {
  ok: "#6fd3a8",
  atencao: "#f2b84b",
  critico: "#ff8a7a",
  indisponivel: "#8193ae",
  pendente: "#8193ae",
};

const CATEGORIES = ["performance", "seo", "accessibility", "security"] as const;
const RING = { lit: "#8ccbff", dim: "#4a6590" };

// Only what the report page itself shows: domain, scores and date.
export async function reportOgImage(locale: Locale, id: string) {
  const stored = await getStoredReport(id);
  if (!stored) return homeOgImage(locale);

  const t = DICTIONARIES[locale];
  const { report } = stored;
  const date = new Intl.DateTimeFormat(INTL_LOCALE[locale], { dateStyle: "medium" }).format(new Date(report.checkedAt));
  const measured = report.score.overallSeverity !== "indisponivel";
  const ring = scoreRing(report.score);
  const angles = tickAngles(ring.segments, ring.ticks.length || 1);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: "64px 72px", background: COLOR.bg, fontFamily: OG_FONT.body }}>
        <div style={{ display: "flex", alignItems: "center", fontFamily: OG_FONT.heading, fontSize: 30, fontWeight: 600 }}>
          <OgMark height={32} />
          <span style={{ color: COLOR.text }}>lsdias</span>
          <span style={{ color: COLOR.link }}>.dev</span>
          <span style={{ color: COLOR.subtle, fontFamily: OG_FONT.mono, fontSize: 20, fontWeight: 500, marginLeft: 12 }}>/ scanner</span>
          <span style={{ color: COLOR.subtle, fontFamily: OG_FONT.mono, fontSize: 20, fontWeight: 500, marginLeft: "auto" }}>{date}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 56, marginTop: 28 }}>
          {/* The page's ring: lit ticks are the score. */}
          <div style={{ display: "flex", position: "relative", width: 300, height: 300, alignItems: "center", justifyContent: "center" }}>
            <svg width="300" height="300" viewBox="-210 -210 420 420" style={{ position: "absolute", top: 0, left: 0 }}>
              {ring.ticks.map((tick, index) => {
                const inner = polar(angles[index], RING_INNER);
                const outer = polar(angles[index], RING_OUTER);
                return (
                  <line
                    key={index}
                    x1={inner.x}
                    y1={inner.y}
                    x2={outer.x}
                    y2={outer.y}
                    stroke={tick.lit > 0 ? RING.lit : RING.dim}
                    strokeOpacity={tick.lit > 0 && tick.lit < 1 ? 0.6 : 1}
                    strokeWidth={3.6}
                    strokeLinecap="round"
                  />
                );
              })}
            </svg>
            <span style={{ color: SEVERITY_COLOR[report.score.overallSeverity], fontFamily: OG_FONT.heading, fontSize: 112, fontWeight: 600, lineHeight: 1, letterSpacing: -4 }}>
              {measured ? report.score.overall : "–"}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 640 }}>
            <span style={{ color: COLOR.text, fontFamily: OG_FONT.heading, fontSize: 60, fontWeight: 600, lineHeight: 1.05, wordBreak: "break-all" }}>
              {report.domain}
            </span>
            <span style={{ color: COLOR.muted, fontSize: 28, fontWeight: 500, marginTop: 14 }}>
              {measured ? `${t.overallScore} · ${report.score.overall}/100` : t.overallScore}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", gap: 20, marginTop: "auto" }}>
          {CATEGORIES.map((key) => {
            const category = report.score[key];
            return (
              <div
                key={key}
                style={{ display: "flex", flex: 1, flexDirection: "column", padding: "20px 24px", border: `2px solid ${COLOR.line}`, borderRadius: 14, background: COLOR.surface }}
              >
                <span style={{ color: COLOR.muted, fontSize: 24, fontWeight: 500 }}>{t.categories[key]}</span>
                <span style={{ color: SEVERITY_COLOR[category.severity], fontFamily: OG_FONT.heading, fontSize: 48, fontWeight: 600, marginTop: 6 }}>
                  {category.score === null ? "–" : category.score}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await ogFonts() },
  );
}

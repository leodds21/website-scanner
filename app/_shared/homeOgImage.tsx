import { ImageResponse } from "next/og";

import type { Locale } from "../i18n/locale";
import { OG_FONT, ogFonts } from "./ogFonts";
import { OgMark } from "./ogMark";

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

// Generated, so it can't drift from the app's palette.
export async function homeOgImage(locale: Locale) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#0b0d12",
          fontFamily: OG_FONT.body,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontFamily: OG_FONT.heading, fontSize: 36, fontWeight: 600, marginBottom: 28 }}>
          <OgMark height={38} />
          <span style={{ color: "#edf4ff" }}>lsdias</span>
          <span style={{ color: "#7fc4ff" }}>.dev</span>
          <span style={{ color: "#8193ae", fontFamily: OG_FONT.mono, fontSize: 24, fontWeight: 500, marginLeft: 14 }}>/ scanner</span>
        </div>
        <div
          style={{
            display: "flex",
            fontFamily: OG_FONT.heading,
            fontSize: 68,
            fontWeight: 600,
            lineHeight: 1.08,
            letterSpacing: -2,
            color: "#edf4ff",
            maxWidth: 980,
          }}
        >
          {COPY[locale].headline}
        </div>
        <div style={{ display: "flex", fontSize: 30, fontWeight: 500, marginTop: 32, color: "#aab8ca", maxWidth: 860 }}>{COPY[locale].subline}</div>
      </div>
    ),
    { ...OG_SIZE, fonts: await ogFonts() },
  );
}

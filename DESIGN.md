# Design

The scanner shares lsdias.dev's night blue and LD mark, and has one idea of its own: **the ring of 100 ticks**. Everything else stays quiet so the ring and the findings carry the page.

## The ring

`lib/ring.ts` lays it out, `app/components/TickRing.tsx` draws it as SVG lines (sharp at any size; only color animates).

- **Report:** the measured categories share the 100 ticks equally and each lights in proportion to its score, so the lit ticks add up to the overall score (the average of the measured categories). Dark ticks are the points lost, split among the measurements that lost them. Pointing at a category, on the ring or in the list, brings its lost ticks forward, and a tap or click pins it (touch has no hover); a pinned row also says how many points it lost, since on a phone the ring is far above the rows. Pointing at a line of "Understand this score" singles out that measurement's ticks: that one stays hover-and-focus only, on purpose, since the category pin already shows every point that category lost.
- **Home page:** one framed panel on its own darker palette (`.home-stage`, deeper blue-black and a pale lit tick), with the command bar, the LD dial and the seven checks as a rail underneath. No number before a run: the dial waits with one point of light circling it. While running, the ticks light one by one with the percentage, which is an estimate that never rises faster than `MAX_SPEED` and never reaches 100 until every check is done (the final sweep takes `FINISH_MS`).
- Unmeasured categories are left off the ring and explained in the list, never drawn as zero.
- The PDF cover and the report's link preview draw the same ring.

## Tokens

All colors are CSS variables in `app/globals.css`; print swaps in light ones.

| Role | Token | Value |
|---|---|---|
| Ground | `--color-bg` / `--color-surface` / `--color-surface-raised` | `#0b0d12` / `#0f1626` / `#142038` |
| Text | `--color-text` / `--color-body` / `--color-muted` / `--color-subtle` | `#edf4ff` / `#dbe7f5` / `#aab8ca` / `#8193ae` |
| Action | `--color-accent` / `--color-accent-hover` / `--color-link` | `#2b6fe8` / `#2360d0` / `#7fc4ff` |
| Ring | `--ring-lit` / `--ring-lit-muted` / `--ring-lost` / `--ring-dim` | `#8ccbff` / `#6f9acb` / `#b4c3da` / `#4a6590` |
| Severity only | `--color-severity-*` | red, amber, green, gray; each with a lighter text tone |

Text tones keep 4.5:1 on every ground; white on the accent keeps it on hover too. The unlit ticks (`--ring-dim`) are the points lost, so they keep 3:1 against the card and the page.

## Type

- **Familjen Grotesk** (600–700) for headings, the domain and the score.
- **Onest** (400–700) for everything read.
- **JetBrains Mono** for numbers and addresses (domains, URLs, code) only; words, even short status words, are Onest.

## Rules

- Severity is shape and color together (`SeverityMark`), and color is reserved for it.
- No labels above headings, no section numbers (the 1–3 in "Fix these first" stay: they are the order), no grid or texture backgrounds, no colored bar down one side of a box.
- One motion per moment: the ring's ticks lighting, the screen fade. `prefers-reduced-motion` shows the end state.
- Categories sit under a finding's title as plain text, in the same place every time.

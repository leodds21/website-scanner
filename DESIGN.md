# Design

The scanner shares lsdias.dev's night blue and LD mark, and has one idea of its own: **the ring of 100 ticks**. Everything else stays quiet so the ring and the findings carry the page.

## The ring

`lib/ring.ts` lays it out, `app/components/TickRing.tsx` draws it as SVG lines (sharp at any size; only color animates).

- **Report:** the measured categories share the 100 ticks equally and each lights in proportion to its score, so the lit ticks add up to the overall score (the average of the measured categories). Dark ticks are the points lost, split among the measurements that lost them. Pointing at a category, on the ring or in the list, brings its lost ticks forward; pointing at a line of "Understand this score" singles out that measurement's ticks.
- **Home page:** the LD mark sits inside the ring, as on lsdias.dev's opening. One arc per check, sized by its usual share of the wait (`STEP_WEIGHT`); arcs breathe while their check runs and light when it lands. Before a run, one point of light circles it.
- Unmeasured categories are left off the ring and explained in the list, never drawn as zero.
- The PDF cover and the report's link preview draw the same ring.

## Tokens

All colors are CSS variables in `app/globals.css`; print swaps in light ones.

| Role | Token | Value |
|---|---|---|
| Ground | `--color-bg` / `--color-surface` / `--color-surface-raised` | `#0b0d12` / `#0f1626` / `#142038` |
| Text | `--color-text` / `--color-body` / `--color-muted` / `--color-subtle` | `#edf4ff` / `#dbe7f5` / `#aab8ca` / `#8193ae` |
| Action | `--color-accent` / `--color-accent-hover` / `--color-link` | `#2b6fe8` / `#2360d0` / `#7fc4ff` |
| Ring | `--ring-lit` / `--ring-lit-muted` / `--ring-lost` / `--ring-dim` | `#8ccbff` / `#3d5d87` / `#5b7499` / `#22355a` |
| Severity only | `--color-severity-*` | red, amber, green, gray; each with a lighter text tone |

Text tones keep 4.5:1 on every ground; white on the accent keeps it on hover too.

## Type

- **Familjen Grotesk** (600–700) for headings, the domain and the score.
- **Onest** (400–700) for everything read.
- **JetBrains Mono** for numbers and measurements only, never as a label costume.

## Rules

- Severity is shape and color together (`SeverityMark`), and color is reserved for it.
- No labels above headings, no section numbers (the 1–3 in "Fix these first" stay: they are the order), no grid or texture backgrounds, no colored bar down one side of a box.
- One motion per moment: the ring's ticks lighting, the screen fade. `prefers-reduced-motion` shows the end state.
- Categories sit under a finding's title as plain text, in the same place every time.

English | [Português (Brasil)](README.pt-BR.md)

# Website Scanner

Checks a website's home page for security, SEO, accessibility and performance problems, and turns the results into an explainable score and a short list of what to fix first.

### [Live demo → scan.lsdias.dev](https://scan.lsdias.dev)

Paste any public URL; no account needed.

[![CI](https://github.com/leodds21/website-scanner/actions/workflows/ci.yml/badge.svg)](https://github.com/leodds21/website-scanner/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Architecture](docs/ARCHITECTURE.md) · [Development](docs/DEVELOPMENT.md) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md)

![The home page: a framed panel with the address field, the LD mark inside a ring of 100 ticks, and the seven checks in a row underneath](docs/assets/home.png)

![A completed report: the overall score as a ring of 100 ticks with a per-category breakdown on the left, "Fix these first" and findings grouped by severity on the right](docs/assets/report.png)

<img src="docs/assets/pdf-cover.png" alt="The PDF cover: the domain, the date, the score ring and the four category scores on a dark page" width="320">

I used to check sites by hand across several tools and then translate the results for people who aren't technical. This app runs the same checks every time and explains every point it takes off, in terms the site's owner can follow.

## Highlights

- **Own checks plus Google's.** HTTPS, security headers, metadata, indexing (`noindex`, robots.txt rules), social preview, structured data, page language, mixed content, favicon, alt text, sitemap and broken links are implemented here; PageSpeed Insights adds Lighthouse scores and audits.
- **A report that fills in as it runs.** Five tasks run in parallel with their own timeouts. The report opens as soon as the scanner's own checks finish (about 3 s), streamed over Server-Sent Events, and Google's measurement completes it later.
- **A progress that doesn't jump.** Nothing is shown before a run. While it runs, the percentage is an estimate that rises steadily and never reaches 100 until every check is done, then sweeps to the end.
- **Partial failure is normal.** A timeout or a firewall only affects its own category, which says why it is incomplete.
- **Explainable, deterministic scoring.** Each category is a plain average of named measurements, and the report shows what each one cost. No AI involved.
- **Shareable reports.** Every report gets its own link (`/en/report/<id>`) with a preview image, kept for 30 days, and prints to a PDF with a cover and a one-page score card.
- **Batch mode.** With an access code, a list of up to 25 sites runs two at a time and exports to CSV.
- **One run per URL.** Identical analyses at the same time share one PageSpeed run through a Redis lock.
- **URLs treated as untrusted input.** Private networks blocked, every redirect rechecked, the address checked again at connection time (DNS rebinding), response size capped.

## What it checks

| Area | Own checks | Google PageSpeed Insights (mobile) |
|---|---|---|
| Security | HTTPS, `http://` redirect, certificate; HSTS, CSP, clickjacking protection; resources loaded over `http://` | Best-practices score |
| SEO | Title, meta description, `noindex` (meta tag or header), robots.txt rules for Googlebot, Open Graph preview, structured data, favicon, `sitemap.xml`, broken links (up to 10) | SEO score |
| Accessibility | Viewport, page language, image alt text (up to 20 images) | Accessibility score, contrast, heading order, form labels |
| Performance | | Performance score, LCP, CLS, TTFB |
| Context | Site platform (WordPress, Wix, Squarespace, Shopify) | |

When a site blocks the scanner but not Google, Lighthouse's audits stand in for the title, description, viewport, alt-text, indexing, language and mixed-content checks.

## How it works

```mermaid
flowchart LR
    U[URL] --> V[Validate URL<br/>block private hosts]
    V --> C{Cached?}
    C -- yes --> R
    C -- no --> I{Same URL<br/>running?}
    I -- yes --> W[Follow its progress]
    W --> R
    I -- no --> L[Per-IP rate limit<br/>+ lock]
    L --> H[HTTPS + headers]
    L --> P[Page HTML<br/>meta · alt · indexing · preview]
    P --> K[Broken links]
    L --> S[sitemap · robots · favicon]
    L --> G[PageSpeed]
    H & P & K & S --> PR[Partial report]
    PR & G --> SC[Score<br/>averages of measurements]
    SC --> F[Findings<br/>ranked]
    F --> R[Report + share link]
```

The page is fetched once and shared by the HTML parsers and the link check, so a scan takes about as long as its slowest check (usually PageSpeed). Once the scanner's own checks are in, a partial report is streamed, with the categories that wait on Google marked as such. Each failure is classified (blocked, timeout, unreachable, quota…) and attached to the categories that depend on it. Scoring, findings and passes are pure functions over one typed result object.

## Scoring

Each category is the plain average of its 0–100 measurements: a Google score, a yes/no check (100 or 0) or a share such as working links. The overall score averages the categories that could be measured. Each measurement costs `(100 − value) ÷ N` points, rounded so the costs add up to the score. Findings are critical, attention or suggestion, and suggestions never cost points. A page blocked from Google adds a 0 to SEO; an indexable one adds nothing, so it never raises a score. "Fix these first" ranks by severity, then points lost. Details in [Architecture](docs/ARCHITECTURE.md#scoring-and-findings).

## Stack

Next.js 16 (App Router, one route per language), React 19 (`<Activity>`, `<ViewTransition>`), TypeScript, Tailwind CSS 4, undici, Upstash Redis, Google PageSpeed Insights API, Formspree, Vercel Speed Insights, Vitest, Playwright, GitHub Actions, Vercel.

## Technical challenges

**Fetching URLs chosen by strangers.** A scanner is an SSRF vector by design. Protocol, port and host are validated, redirects are followed manually and rechecked, and an undici dispatcher checks the resolved address at connection time. That needs undici's own `fetch`, since Node's built-in one rejects the newer dispatcher, so Node 22.19+ is required.

**Sites that refuse bots.** A 403 page parsed as HTML would invent findings like "no title". A refusal means "couldn't see it", never "missing". Partial reports say what's missing and are cached for 5 minutes instead of 6 hours.

**A progress bar for a wait nobody knows.** The server only says when a check finished, and PageSpeed alone can take most of the run. The percentage follows a clock curve that slows toward 95, moves up when real checks land, never faster than a fixed speed, and ends in a sweep of fixed length. It can be wrong about how long is left, but it never goes backwards and never jumps. The curve is a pure function with tests.

**One score from different sources.** Google scores, yes/no checks and ratios all become 0–100 measurements in a plain average. The weights are equal, not tuned: a missing description weighs as much as Google's whole SEO score.

## Limitations

- One page per scan, not a crawl.
- HTML is read as text, not rendered; JavaScript-only content is covered only through Lighthouse.
- Sites that block bots are only partly measured.
- Google's numbers vary between runs, and the PageSpeed quota is daily.
- No database, so no scan history.

## Security and privacy

Errors reach the browser only as codes, content from analyzed sites is never rendered as HTML, and the page runs under a CSP with a per-request nonce. The analyzed URL goes to Google PageSpeed; reports and the analyzed URL are kept in Upstash for 30 days so report links work, and IPs for up to 1 hour; contact messages go through Formspree. No analytics or tracking cookies; the only cookie stores the language. Vercel Speed Insights measures page speed, without cookies and with report ids and analyzed URLs stripped. Batch mode needs an access code (`BATCH_TOKEN`), which only lifts the per-IP limit. See [SECURITY.md](SECURITY.md) to report a vulnerability.

## Getting started

Requires Node.js 22.19+.

```bash
git clone https://github.com/leodds21/website-scanner.git
cd website-scanner
npm install
cp .env.example .env.local   # every variable is optional
npm run dev                  # http://localhost:3000
```

`npm run analyze` opens the bundle analyzer, and `npm run check:bundle` checks the JS budget after a build. Tests, scripts and debugging are in [DEVELOPMENT.md](docs/DEVELOPMENT.md).

## License

[MIT](LICENSE). Built by **Leonardo Dias**: [lsdias.dev](https://www.lsdias.dev) · [GitHub](https://github.com/leodds21).

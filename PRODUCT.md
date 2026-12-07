# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences, weighed equally:

- **People evaluating Leonardo's work** (recruiters, tech leads) who reach the scanner from the lsdias.dev portfolio. They judge craft in a few seconds and may run one analysis to see it work.
- **Site owners who receive a report**, often not developers. They need to understand what is wrong with their site, in what order to fix it, and how, without jargon.

The home page speaks mostly to the first group; the report speaks to the second.

## Product Purpose

Takes a public URL and returns a health report on the site's home page: performance, SEO, accessibility and security. It formalizes a real process (checking sites by hand across several tools and translating the results for non-technical owners). Success: the owner knows what to fix first; the evaluator sees a finished, carefully built tool.

## Positioning

Seven checks run in parallel and appear as each one finishes: one is Google PageSpeed, the other six were written by Leonardo (HTTPS and headers, meta tags, images, sitemap/robots/favicon, broken links, indexing). Every point taken off the score is explained, and findings are ranked into "fix these first". It is an open-source portfolio piece, not a lead funnel.

## Operating Context

- Reached from the scanner section of lsdias.dev, or directly at scan.lsdias.dev.
- Reports have their own address for 30 days, are shared by link, and print to PDF.
- Portuguese and English, each with its own route.

## Capabilities and Constraints

- Next.js App Router on Vercel; Upstash Redis for cache, rate limit and shared reports.
- Live progress over Server-Sent Events: one step per finished check, then a partial report, then the final one.
- Partial and blocked analyses are first-class states (categories "not measured", explained).
- Batch analysis behind an access code; contact form through Formspree.

## Brand Commitments

- The LD mark and the lsdias.dev name stay. Colors, type and the rest of the visual system are open.
- Copy: direct and honest, no agency clichés, no sales tone; the author speaks as "I". In Portuguese, few em dashes.
- Severity is never conveyed by color alone.

## Evidence on Hand

- Live product at scan.lsdias.dev, with real reports (e.g. info.cern.ch scores 56 with 8 findings).
- No testimonials, client logos or usage numbers exist; none may be invented.

## Product Principles

1. Live progress stays: the seven checks finishing one by one is the product's signature moment.
2. Explain every point: a number is never shown without the reason behind it.
3. Order over volume: what to fix first leads; the rest waits behind it.
4. Honest about limits: unmeasured or blocked parts are said plainly, never hidden or scored as failures.

## Accessibility & Inclusion

WCAG AA. Readable by non-developers. Works on phones, with keyboard and screen readers, and on paper.

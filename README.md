# marcushq.buzz — self-instrumented brand HQ

Personal portfolio + consulting site that practices what it sells: it runs its
own edge analytics, consent-gated GA4, a first-party CRM with double opt-in,
and syncs its Work index straight from GitHub. Live at
**[marcushq.buzz](https://marcushq.buzz)**.

## Architecture

Server-rendered JSX on Cloudflare Workers — no client framework.

```
Hono + TypeScript (Workers)
├── D1            leads CRM · tokens · email log · daily page-view aggregates
│                 · GitHub-synced projects · reviews/offers (scaffolded)
├── Durable Object (VisitorRoom)  real-time active visitors + persisted counters
├── Analytics Engine              raw page-view events
├── KV                            sessions · A/B variants (scaffolded)
├── Cron Trigger                  hourly GitHub repo sync (topic `portfolio` = published)
├── Resend                        double opt-in + magic-link email
└── Static assets (public/)       case-study screenshots · repo thumbnails · favicons
```

## Notable features

- **Self-instrumented analytics** — the public [/analytics](https://marcushq.buzz/analytics)
  dashboard (30-day trend, top pages, live visitor count) renders entirely from
  the site's own D1/Durable Object data. Hand-rolled SVG charts, no external
  chart library, no third-party analytics required for any public number.
  Bot-filtered by user-agent; labeled honestly as page views.
- **Consent mode v2, default denied** — consent defaults execute in `<head>`
  before GTM loads; every GA4 tag additionally requires `analytics_storage`.
  First-party banner, choice persisted, verified in both states. See
  [TRACKING_PLAN.md](TRACKING_PLAN.md).
- **Engagement conversion path** — with the contact form behind a feature flag,
  the primary conversion is `portfolio_engagement` (outbound click to a repo or
  live demo, with `link_url` parameter), plus `case_study_read` at 90% scroll.
- **GitHub as CMS** — an hourly cron syncs repos tagged `portfolio` into the
  Work index (`portfolio-featured` pins to the homepage). Publishing a project
  = adding a topic on GitHub. Serves last-good data on sync failure.
- **First-party lead flow** (feature-flagged off pending relaunch) — form → D1
  lead with UTM/gclid first-touch capture → double opt-in via Resend →
  append-only stage history. Single-use, time-limited tokens shared between
  email confirmation and magic-link login.
- **Design system** — "Instrument Panel": dark-first control-room aesthetic,
  per-page generative backgrounds (CSS orbs + inline-SVG motifs), hand-drawn
  service iconography, dark/light theme toggle applied before first paint.
- The GTM snippet is injected via `dangerouslySetInnerHTML` — Hono JSX
  HTML-escapes string children, which silently breaks inline scripts.

## Development

```bash
npm install
npx wrangler d1 migrations apply marcus_hq --local
npm run dev
```

Secrets (never in this repo): `RESEND_API_KEY`, `ADMIN_TOKEN`, optional
`GITHUB_TOKEN` — set via `wrangler secret put`.

## Case studies

The tracking work on this site is written up as
[Case Study 04](https://marcushq.buzz/work/marcushq-consent-tracking) in my
[conversion-tracking series](https://github.com/marcushernandezbness27-glitch/gtm-conversion-tracking) —
it closes the consent-mode gap the first three studies disclosed.

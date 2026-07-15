# Tracking Plan — marcushq.buzz

Single source of truth for every event, trigger, and destination on this site.
Consent-gated: **nothing fires until the visitor grants consent** (consent mode v2,
default denied, banner choice stored in localStorage).

## Consent architecture

1. `CONSENT_BOOT_JS` runs in `<head>` **before** the GTM snippet:
   `gtag("consent","default", { all: denied, wait_for_update: 500 })`
2. Stored choice (`localStorage.consent === "granted"`) re-applied immediately on
   every page load — returning visitors never see the banner again.
3. Banner (bottom bar, every page until a choice is made):
   - **Allow tracking** → `consent update` all granted + `consent_choice` dataLayer event
   - **Decline** → choice stored, consent stays denied, banner dismissed
4. All GA4/ad tags in GTM must carry **additional consent checks**
   (`analytics_storage` for GA4; `ad_storage` for any future ad tags).

## Conversion path (current — contact/CTA hidden behind CONTACT_ENABLED=false)

While the contact form is offline, the site's job is to get visitors deep into
the evidence. The funnel:

```
visit → engage (scroll 50/90 anywhere)
      → case_study_read   (90% scroll on a /work/* case-study page)
      → portfolio_engagement (outbound click to GitHub repo / live demo)  ← PRIMARY
```

`portfolio_engagement` is the primary conversion: an outbound click to a repo
or live demo is the strongest intent signal a portfolio site produces. Both
new events are captured natively in GTM (link-click + scroll triggers) — no
site code required.

## dataLayer events (pushed by the site)

| Event | Where it fires | Meaning | Status |
|---|---|---|---|
| `consent_choice` | Banner button click (`consent_state: granted \| denied`) | Consent decision | active |
| `lead_submit` | `/contact?sent=1` page view (server-decided) | Form submitted — unverified intent | **dormant** (CONTACT_ENABLED=false) |
| `lead_confirmed` | `/confirm/:token` first confirmation only | Verified conversion | **dormant** (reactivates with contact relaunch) |

## GTM container (GTM-TTFVC893)

| Tag | Type | Trigger | Consent check | Status |
|---|---|---|---|---|
| GA4 Configuration | Google Tag `G-L5S4F1PE8V` | Initialization — All Pages | analytics_storage | build now |
| GA4 - portfolio_engagement | GA4 Event `portfolio_engagement` (params: `link_url`, `link_text`) | Just Links; Click URL does **not** contain `marcushq.buzz` | analytics_storage | build now — PRIMARY conversion (mark as key event in GA4) |
| GA4 - case_study_read | GA4 Event `case_study_read` | Scroll Depth 90%, only on Page Path starts with `/work/` | analytics_storage | build now |
| GA4 - scroll | GA4 Event `scroll_depth` | Scroll Depth 50/90%, all pages | analytics_storage | build now |
| GA4 - generate_lead | GA4 Event `generate_lead` | Custom Event `lead_submit` | analytics_storage | defer until contact relaunch |
| GA4 - sign_up | GA4 Event `sign_up` | Custom Event `lead_confirmed` | analytics_storage | defer until contact relaunch |
| Google Ads Conversion Linker | Conversion Linker | All Pages | ad_storage | future (PPC phase) |

## Self-instrumented metrics (independent of consent)

Page-view counts and the live visitor counter use the site's own Durable Object +
Analytics Engine with an anonymous random ID — no cross-site identifiers, no
cookies beyond the first-party `vid` UUID, documented on `/colophon`. These power
the public metrics strip and stay on regardless of the banner choice.

## Destinations

- **GA4** — property "Marcus HQ" (measurement ID G-L5S4F1PE8V, via GTM only — no direct gtag install)
- **Cloudflare Analytics Engine** — dataset `marcus_hq_events` (self-hosted counts)
- **D1** — leads, email_log, stage log (first-party CRM, server-side)

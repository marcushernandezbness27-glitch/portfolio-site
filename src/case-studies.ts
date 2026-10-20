// Case studies — ported verbatim-in-substance from the repo CASE_STUDY files.
// HARD RULE: every claim here is real and already published in the source
// markdown. Structure follows the documentation-style portfolio page format:
// TOC → stack → problem → what was built (+ diagram) → decisions → result → gaps.

export type Figure = {
  kind: "image" | "video" | "youtube";
  src: string; // asset path (/case-studies/<slug>/x.jpg), video path, or YouTube ID
  caption: string;
  poster?: string; // poster frame for video
};

export type CaseStudy = {
  slug: string;
  title: string;
  service: string; // service_areas slug
  icon?: string; // distinct ServiceIcon key; falls back to service icon
  role: string;
  stack: string[];
  problem: string[];
  built: string[]; // bullet list
  diagram?: string; // monospace architecture/flow diagram
  figures?: Figure[]; // real screenshots/recordings — evidence section
  decisions: { heading: string; body: string }[];
  result: string;
  gaps: string[];
  footnote: string;
  links: { label: string; url: string }[];
};

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: "stellapura-payroll",
    title: "Commission Payroll Engine on Cloudflare Workers — Real-Money Payroll Automation",
    service: "data-engineering",
    role: "Sole engineer (architecture, backend, frontend, integrations) — contracted",
    stack: ["TypeScript", "Cloudflare Workers", "Hono", "D1", "Durable Objects", "BigQuery", "ADP WorkMarket"],
    problem: [
      "A sales organization paid weekly commissions to agents based on sales data pulled from a third-party CRM, run through a multi-tier rate table (category × item × role, with holdback percentages and leadership-chain overrides), then disbursed through a payments processor. The process existed as a fragile manual workflow: spreadsheets, one person's institutional knowledge of the rate rules, and no audit trail when a number looked wrong three weeks later.",
      "The brief: replace it with a system that runs the same calculation automatically every week, lets non-engineers safely change the rate rules, and produces a record of exactly why every agent was paid what they were paid.",
    ],
    built: [
      "Full payroll pipeline as a single Cloudflare Workers app (Hono): admin dashboard, agent self-service portal, public onboarding flow, and the weekly calculate → submit engine",
      "Declarative JSON rate-table engine — Workers disable eval/new Function, so rate logic is data interpreted by one fixed, reviewed engine, not uploaded code",
      "Compare-and-swap payment claims that close the double-disbursement window before any call to the real payments processor",
      "Change-detection sync against stored sales history that synthesizes cancellation/clawback events automatically, without teaching the rate engine what \"history\" is",
      "Idempotent handling of Cloudflare's at-least-once cron delivery, keyed on the computed payroll period window",
      "Live run console: a Durable Object streams each payroll run's logs over WebSocket to the admin dashboard while it executes",
      "BigQuery analytics sync via Workload Identity Federation — no long-lived service-account key, since the org disables key creation by policy",
    ],
    diagram: `Cron (Thu 16:00 UTC) ──► scheduled.ts (idempotent period check)
                              │
                              ▼
                    syncSalesForPeriod ──► SaraPlus CRM (SOAP)
                    diff vs sales_history      new / changed / cancelled
                              │
                              ▼
                    Rate Engine (declarative JSON, no eval)
                              │
                              ▼
                    submitPayroll (CAS claim) ──► ADP WorkMarket (real-money)
                              │
                              ▼
                    LogRoom (Durable Object) ──► live WebSocket ──► Admin Dashboard`,
    figures: [
      { kind: "image", src: "/case-studies/stellapura-payroll/architecture.png", caption: "System architecture — entry points, Worker pipeline, D1/KV/Durable Object data layer, and external integrations" },
    ],
    decisions: [
      {
        heading: "Rate rules without running untrusted code",
        body: "The ask was \"let admins change commission rates without a deploy.\" On Workers, a scripting sandbox isn't on the table — and it's the wrong tool anyway, since you don't want admins debugging JavaScript. Rate logic is instead a declarative JSON config (rate per category/item/role, holdback percentage, override splits) read by one fixed, code-reviewed interpreter. A new config must be replayed against the most recent real payroll run and reviewed before it can be promoted from validated to active.",
      },
      {
        heading: "CAS-based double-disbursement prevention",
        body: "Workers are stateless — a retried run or two concurrent admin requests could both read status = \"created\" for the same payment and call the payment processor independently, causing a double real-money payout with no clawback. A compare-and-swap write against payments.status happens before any call to ADP; a caller that loses the claim returns without ever touching the payment processor.",
      },
      {
        heading: "Tracking cancellations without teaching the engine history",
        body: "The CRM source filters by last_updated, not order_date, so a sale that keeps reappearing would be re-commissioned on every run it shows up in. A sync service diffs each fetch against stored sales history and synthesizes a cancellation event for anything that disappeared or changed state — the rate engine just sees a flat list of sales and never needs its own clawback logic.",
      },
      {
        heading: "Integrations that fail safe, not silent",
        body: "Every external dependency — CRM, payments processor, email — sits behind an interface with a deterministic stub and a real implementation, each gated by its own environment flag so enabling one can never accidentally activate another. The payments integration additionally has a sandbox/real toggle independent of that flag. The entire flow could be built and demoed end-to-end with zero external credentials, long before real CRM or payments sandbox access was in hand.",
      },
    ],
    result:
      "A weekly payroll run that used to take a person most of a day now runs unattended on a cron trigger, with a live log stream for anyone who wants to watch it happen. Rate changes are reviewable, replayable, and reversible — no deploy, no code risk. Every commission, holdback, and clawback traces back to a stored sales-history diff, auditable months later.",
    gaps: [
      "SaraPlus CRM integration is a best-effort SOAP client — written but unverified against a live production response.",
      "ADP WorkMarket integration is sandbox-verified; flipping to real production payments is a deliberate admin action, gated separately from the \"is this integration real\" flag.",
      "Client name and account-identifying details are omitted from all public materials — figures and examples are illustrative of the architecture, not exact production values.",
    ],
    footnote: "Built as the contracted engineer for a real commission-based sales organization. Client name and account-identifying details omitted.",
    links: [
      { label: "Case study source (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/stellapura-payroll-public" },
      { label: "Live demo", url: "https://stellapura-edge.alexneborachkoupwork.workers.dev" },
      { label: "Analytics dashboard", url: "https://datastudio.google.com/reporting/cfc1fd44-2fdf-43f2-8835-16e3c758b88d/page/L101F" },
    ],
  },
  {
    slug: "stellapura-gtm-ga4",
    title: "GTM + GA4 Conversion Tracking — Stellapura Agent Portal",
    service: "tracking-revops",
    icon: "cs-ga4",
    role: "Sole implementer (GTM setup, GA4 configuration, conversion event design, Worker code integration)",
    stack: ["Google Tag Manager", "Google Analytics 4", "Hono JSX", "Cloudflare Workers", "TypeScript"],
    problem: [
      "The Stellapura payroll platform had no visibility into how agents were finding and completing the registration funnel. The site was live with real users, but there was no data on page views, drop-off points, or conversion rates — no way to know if the registration flow was working or where it was breaking.",
    ],
    built: [
      "GTM container (GTM-56QMHVF2) installed across all pages via shared layout components",
      "GA4 property connected via GTM — no direct script install, all managed through the container",
      "Custom conversion event (agent_registration) firing on registration form submission",
      "Verified live in GA4 Realtime reports",
    ],
    diagram: `page load ──► GTM container (GTM-56QMHVF2)
                 ├─► GA4 configuration tag        (all pages)
                 └─► agent_registration event tag (form submit on /register only)
                          └─► GA4 Realtime ✓ verified`,
    figures: [
      { kind: "image", src: "/case-studies/stellapura-gtm-ga4/gtm_overview.jpg", caption: "GTM workspace overview — container GTM-56QMHVF2 on the live Stellapura site" },
      { kind: "image", src: "/case-studies/stellapura-gtm-ga4/tags_list.jpg", caption: "Tag list: GA4 configuration + scoped conversion event tags" },
      { kind: "image", src: "/case-studies/stellapura-gtm-ga4/triggers_list.jpg", caption: "Triggers — the registration conversion fires on the /register form only" },
      { kind: "image", src: "/case-studies/stellapura-gtm-ga4/tag_assist.jpg", caption: "Tag Assistant preview session connected to the live site" },
      { kind: "image", src: "/case-studies/stellapura-gtm-ga4/tag_debug.jpg", caption: "Debug view: tags fired on the registration submit event" },
      { kind: "image", src: "/case-studies/stellapura-gtm-ga4/ga4_realtime.jpg", caption: "GA4 Realtime confirming the agent_registration event arriving from production" },
    ],
    decisions: [
      {
        heading: "GTM installed via server-rendered JSX layout",
        body: "The site runs on Cloudflare Workers using Hono's JSX renderer. Inline scripts in JSX are HTML-escaped by default — which silently breaks the GTM snippet. The fix: dangerouslySetInnerHTML on the script element, which bypasses JSX escaping and outputs the raw JavaScript GTM requires. Applied to both the admin layout and public layout so all pages are covered.",
      },
      {
        heading: "GA4 managed through GTM — not direct install",
        body: "GA4 was added as a tag inside GTM rather than pasting the gtag snippet into the codebase. All tag management stays in one place — adding or modifying analytics tags requires no code changes or redeployment.",
      },
      {
        heading: "Conversion event scoped to the registration route",
        body: "The agent_registration trigger fires on form submissions on /register only, not all forms sitewide. This prevents false positives from other form interactions (login, search) polluting conversion data.",
      },
    ],
    result:
      "Live conversion tracking on a production Cloudflare Workers site with verified GA4 data flow — page views and agent registration completions tracked in real time. Adding new conversion events requires no code changes — new tags are added in GTM and published.",
    gaps: [
      "No consent mode: tags fire without a consent banner. A production EU-facing deployment would require CMP integration and GTM consent mode configuration.",
      "Google Ads conversion import and Meta Pixel were later added in the follow-up case studies below.",
    ],
    footnote: "Implemented on a live production site (stellapura.maillab.live) as portfolio evidence for conversion tracking and tag management work.",
    links: [
      { label: "Case study source (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/gtm-conversion-tracking" },
    ],
  },
  {
    slug: "stylestack-meta-capi",
    title: "Meta Pixel + Server-Side Conversions API — StyleStack Platform",
    service: "tracking-revops",
    icon: "cs-capi",
    role: "Sole implementer (platform architecture, GTM setup, Meta Pixel + Conversions API, GA4, double opt-in email flow, Worker code)",
    stack: ["Hono + TypeScript", "Cloudflare KV", "Google Tag Manager", "Meta Pixel", "Meta Conversions API", "GA4", "Resend"],
    problem: [
      "A single conversion event on a single-purpose site leaves open the questions a real platform raises: what happens when there's more than one product to track? When a signup isn't confirmed until the person proves they own the email address? And when the browser Pixel alone misses conversions blocked by ad blockers or Safari's tracking protection?",
      "StyleStack is a multi-service membership platform (one brand, multiple independently-launchable products) — a deliberately harder tracking problem than a single form on a single page.",
    ],
    built: [
      "A dedicated GTM container (GTM-W76Z9K4K) installed via a shared Hono JSX layout",
      "A single Meta Pixel shared across every service — services distinguished by an event parameter (content_name), not separate pixels",
      "A real double opt-in signup flow: Lead (unverified intent) and CompleteRegistration (verified) as two distinct conversion events",
      "Server-side Meta Conversions API in parallel with the browser Pixel, deduplicated via a shared event_id",
      "Custom domain (www.stylists.space) with Cloudflare DNS",
      "Duplicate-submission handling with 3 distinct states (new / resend / already-confirmed) so repeat submissions don't inflate Lead counts",
      "GA4 wired in alongside Meta, reusing the same dataLayer contract — no new code, just two additional GTM tags",
    ],
    diagram: `form submit ──► Worker: pending signup + event_id (UUID)
     ├─► browser: dataLayer push ──► GTM ──► Meta Pixel  (eventID)
     └─► server:  Conversions API ──► Meta               (event_id)
                        Meta dedups browser+server pair within 48h
confirm click ──► Worker: confirmed ──► Lead → CompleteRegistration`,
    figures: [
      { kind: "image", src: "/case-studies/stylestack-meta-capi/gtm_tags_overview.jpg", caption: "GTM container GTM-W76Z9K4K — Meta Pixel, GA4, and event tags sharing one dataLayer contract" },
      { kind: "image", src: "/case-studies/stylestack-meta-capi/gtm_triggers.jpg", caption: "Regex triggers (.*_signup / .*_confirmed) — new services need zero new tags" },
      { kind: "image", src: "/case-studies/stylestack-meta-capi/get_variables.jpg", caption: "Data Layer Variables including DLV - event_id, the browser/server deduplication key" },
      { kind: "image", src: "/case-studies/stylestack-meta-capi/meta_events.jpg", caption: "Meta Events Manager receiving both browser Pixel and server Conversions API events" },
      { kind: "image", src: "/case-studies/stylestack-meta-capi/tag_assist.jpg", caption: "Tag Assistant verifying tag firing on the live custom domain" },
      { kind: "image", src: "/case-studies/stylestack-meta-capi/ga4_realtime.jpg", caption: "GA4 Realtime — the same events flowing to Analytics in parallel" },
    ],
    decisions: [
      {
        heading: "One Meta Pixel for N services, not N pixels",
        body: "A separate Pixel per product doesn't scale — every new service would mean a new pixel, new tags, and no unified view. Every service's dataLayer event carries a service key, mapped in GTM to a Data Layer Variable and passed as the Pixel's content_name parameter. Adding a second service to tracking requires zero new GTM tags.",
      },
      {
        heading: "Double opt-in as two Meta events, not one",
        body: "Firing Lead on submission and CompleteRegistration only on email confirmation means Meta's ad optimization can be pointed at the verified signal instead of raw, unverified form-fills.",
      },
      {
        heading: "Server-side CAPI, deduplicated against the browser Pixel",
        body: "Browser-only tracking misses conversions blocked by ad blockers or Safari's ITP. Server-side CAPI closes that gap, but running both channels risks double-counting. The server generates a UUID event_id per conversion; the browser includes the same ID via GTM's eventID field; Meta merges any pair sharing event_name and event_id within 48 hours.",
      },
      {
        heading: "Skipped Meta's Conversions API Gateway product",
        body: "Meta's UI defaults to a third-party-hosted gateway requiring a separate account and API key — a vendor dependency with no benefit here. Used the plain access-token setup instead, calling graph.facebook.com directly from the Worker.",
      },
    ],
    result:
      "Two real, working Meta conversion signals (Lead and CompleteRegistration), deduplicated between browser Pixel and server-side CAPI, plus equivalent GA4 events — all driven by one dataLayer contract, verified end-to-end against a live custom domain. A second service can be added to tracking with zero new GTM configuration.",
    gaps: [
      "No consent mode — a production EU-facing deployment needs CMP integration.",
      "CAPI dedup requires manual GTM tag configuration — not enforced by code; worth a periodic Test Events check.",
      "A narrow KV-consistency race can undo a confirmation (up-to-60s edge cache) — found and verified live; closing it fully needs a strongly-consistent store (Durable Object), accepted as a rare edge case.",
    ],
    footnote: "Implemented on a live, custom-domain Cloudflare Workers site (www.stylists.space) as portfolio evidence for conversion tracking and multi-service tagging architecture.",
    links: [
      { label: "Live site", url: "https://www.stylists.space" },
      { label: "Case study source (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/gtm-conversion-tracking" },
    ],
  },
  {
    slug: "google-ads-conversion-tracking",
    title: "Google Ads Conversion Tracking — Conversion Linker + Tag Architecture",
    service: "tracking-revops",
    icon: "cs-gads",
    role: "Sole implementer (GTM tag architecture, Conversion Linker, Google Ads conversion tag, trigger debugging)",
    stack: ["Google Tag Manager", "Google Ads", "Conversion Linker", "Cloudflare Workers"],
    problem: [
      "GA4 and Meta were tracking conversions, but nothing fed those conversions into Google Ads for ROAS reporting and smart bidding — the missing half of a real paid-search tracking setup. Google's own ad platform can't optimize toward a conversion it never receives.",
    ],
    built: [
      "Conversion Linker tag firing on All Pages — captures gclid into first-party _gcl_* cookies so later conversions attribute back to the ad click",
      "Google Ads Conversion Tracking tag wired to the same form-submit trigger the working GA4 tag uses, so both destinations stay in lockstep off one signal",
      "Verified end-to-end in GTM Preview / Tag Assistant: Linker on page load, conversion tag on registration submit, alongside the GA4 tag",
    ],
    diagram: `ad click (gclid) ──► landing page
     └─► Conversion Linker ──► _gcl_* first-party cookies
form submit ──► trigger: Form Submit - Register
     ├─► GA4 event tag            ✓ fired
     └─► Google Ads conversion tag ✓ fired (verified in Tag Assistant)`,
    decisions: [
      {
        heading: "Reuse the GA4 trigger, don't invent a parallel one",
        body: "The first attempt created a fresh Custom Event trigger for an assumed dataLayer event — and never fired. Debugging in Preview showed the registration is captured by GTM's built-in Form Submit listener, which the existing GA4 tag triggers on. The fix: point the Google Ads tag at that same trigger. Find the trigger that already works and reuse it — two conversion destinations firing off one trigger definition can't drift apart later.",
      },
      {
        heading: "Conversion Linker first, always",
        body: "The Linker is the piece people skip — and skipping it is the most common reason Google Ads conversion tracking silently under-reports. It was built and published as its own always-on tag before the conversion tag itself.",
      },
    ],
    result:
      "Conversion Linker live on all pages of the production site. The Google Ads conversion tag is fully configured against the real registration trigger, verified firing in Preview, then paused pending a real Conversion ID — one field away from live. Exactly what a client with a billed Google Ads account would hand off to.",
    gaps: [
      "Conversion ID is a placeholder — a verified end-to-end conversion requires a billed Google Ads account, which now demands a payment method even for account-only setup. Rather than fabricate a screenshot, the tag is Preview-verified and paused.",
      "No Enhanced Conversions and no offline conversion import — natural next steps on a real account.",
      "No consent mode — same standing gap as the other tracking projects.",
    ],
    footnote: "Implemented on the live Stellapura site (GTM-56QMHVF2) as portfolio evidence for Google Ads conversion tracking and GTM tag architecture.",
    links: [
      { label: "Case study source (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/gtm-conversion-tracking" },
    ],
  },
  {
    slug: "marcushq-consent-tracking",
    title: "Consent-Gated Analytics — This Site",
    service: "tracking-revops",
    icon: "cs-consent",
    role: "Sole implementer (site code, consent mode v2, GTM container, GA4 configuration, conversion design)",
    stack: ["Google Tag Manager", "GA4", "Consent Mode v2", "Hono + TypeScript", "Cloudflare Workers"],
    problem: [
      "My first three tracking case studies all closed with the same disclosed gap: no consent mode — tags fired unconditionally. Fine for a demo, not acceptable for an EU-facing production deployment. This build closes that gap on the site you're reading right now.",
      "A second problem: with the contact form temporarily offline, the classic form-submit conversion doesn't exist. What is a portfolio site's conversion when there's nothing to submit?",
    ],
    built: [
      "Consent mode v2 with default denied for all four consent types, executed in <head> before the GTM snippet loads",
      "First-party consent banner (Allow / Decline) — choice persists and is re-applied before first paint on return visits",
      "Per-tag consent checks (require analytics_storage) on every GA4 tag — a second gate beyond consent mode's behavioral signals",
      "Engagement conversion path: scroll_depth (50/90%), case_study_read (90% on case-study pages), and portfolio_engagement (outbound click to a repo/demo, with link_url parameter) as the primary conversion",
      "Dormant lead events (lead_submit / lead_confirmed) behind the contact feature flag, documented for relaunch",
      "Public tracking plan + this site's colophon page documenting exactly what fires and when",
    ],
    diagram: `page render (server-side ordering guaranteed)
  1. consent default ── all denied (ad_storage, analytics_storage, …)
  2. stored choice   ── re-applied if returning visitor
  3. GTM container   ── GTM-TTFVC893 loads
       tags: require analytics_storage ──► blocked until granted
banner choice ──► consent update ──► tags fire
  scroll 50/90 ─► scroll_depth
  90% on /work/* ─► case_study_read
  outbound click ─► portfolio_engagement (link_url)  ← primary conversion`,
    decisions: [
      {
        heading: "Consent defaults before GTM, not inside it",
        body: "The default-denied call must execute before gtm.js loads, or there's a window where tags can fire pre-consent. Here the ordering is guaranteed server-side: the layout renders the consent script physically before the GTM element — not left to template discipline.",
      },
      {
        heading: "Two gates: consent mode signals + per-tag consent checks",
        body: "Consent mode alone modifies tag behavior; the per-tag 'require additional consent' setting prevents firing entirely until analytics_storage is granted. Using both means a misconfigured future tag fails closed, not open.",
      },
      {
        heading: "Conversion redesigned around what the site actually asks visitors to do",
        body: "With the form offline, the strongest intent signal is an outbound click to the evidence — a repo or live demo. portfolio_engagement carries the clicked URL as a parameter, so GA4 answers 'which project pulls interest,' not just 'someone left.'",
      },
      {
        heading: "Self-instrumented metrics stay independent of consent",
        body: "The public visitor counters run on Durable Objects + Analytics Engine with an anonymous first-party ID — no cross-site identifiers — and are documented as such on the colophon. An honest separation between measurement the site owns and third-party analytics the visitor controls.",
      },
    ],
    result:
      "Verified in GTM Preview in both states on this live site: consent declined → all GA4 tags blocked across page views, deep scrolls, and outbound clicks; consent granted → configuration, scroll, case_study_read, and portfolio_engagement (with populated link_url) all fire and arrive in GA4. The choice persists across sessions in both directions.",
    gaps: [
      "The banner is a first-party build, not a certified IAB TCF CMP — strict TCF-enforcement contexts (AdSense/Ad Manager publishers) would require a registered CMP.",
      "ad_storage consent is collected but nothing consumes it yet — the Google Ads Conversion Linker arrives with the planned paid-traffic phase.",
      "Binary Allow/Decline only — granular per-category toggles are a straightforward extension not yet built.",
    ],
    footnote: "Implemented on this site (marcushq.buzz, GTM-TTFVC893) — the fourth build in the conversion-tracking series, closing the consent-mode gap the first three disclosed.",
    links: [
      { label: "Case study source (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/gtm-conversion-tracking" },
      { label: "How this site works", url: "/colophon" },
    ],
  },
  {
    slug: "ghl-webinar-funnel",
    title: "Webinar Registration Funnel — GoHighLevel",
    service: "automation",
    role: "Sole builder (funnel design, automation workflow, custom variables, branch logic)",
    stack: ["GoHighLevel", "Email Automation", "SMS", "Custom Values", "Workflow Builder"],
    problem: [
      "Service businesses running webinars typically manage registration, reminders, and follow-ups manually or with disconnected tools. Registrants fall through the cracks, no-shows never get a replay link, and attendees never get a timely follow-up offer. Every webinar cycle requires the same manual work.",
      "The ask: a fully automated funnel from registration to post-webinar follow-up, reusable for any future webinar without rebuilding.",
    ],
    built: [
      "3-step funnel: landing page (value proposition + 3 CTAs) → registration form → thank-you page",
      "Automation workflow: confirmation email + SMS → 24-hour reminder → 1-hour reminder → post-webinar attended/no-show split",
      "Custom Values for all webinar-specific content — date, time, join link — updated once, propagated everywhere",
    ],
    diagram: `Contact Created (form submit)
  ─► confirmation email + SMS
  ─► wait ─► 24hr reminder ─► wait ─► 1hr reminder ─► wait
  ─► If/Else: tag "attended-webinar"
        ├── YES ─► follow-up offer email
        └── NO  ─► replay link email`,
    figures: [
      { kind: "image", src: "/case-studies/ghl-webinar-funnel/funnel-pages.jpg", caption: "The 3-step funnel in GHL's builder: landing → registration → thank-you" },
      { kind: "image", src: "/case-studies/ghl-webinar-funnel/home-page-preview.jpg", caption: "Landing page — value proposition with three save-my-seat CTAs" },
      { kind: "image", src: "/case-studies/ghl-webinar-funnel/regiration-page-preview.jpg", caption: "Registration step with the capture form" },
      { kind: "image", src: "/case-studies/ghl-webinar-funnel/thank-you-page.jpg", caption: "Thank-you confirmation step" },
      { kind: "image", src: "/case-studies/ghl-webinar-funnel/full-workflow.jpg", caption: "The full automation workflow: confirmation → reminders → post-webinar split" },
      { kind: "image", src: "/case-studies/ghl-webinar-funnel/email-action.jpg", caption: "Reminder email step using custom-value placeholders for date/time/link" },
      { kind: "image", src: "/case-studies/ghl-webinar-funnel/custom-values.jpg", caption: "Custom Values — update once, every email in the workflow updates" },
      { kind: "image", src: "/case-studies/ghl-webinar-funnel/branch-split.jpg", caption: "If/Else branch on the attended-webinar tag: offer vs. replay path" },
      { kind: "image", src: "/case-studies/ghl-webinar-funnel/test-contact.jpg", caption: "Test contact's workflow history verifying the end-to-end run" },
    ],
    decisions: [
      {
        heading: "Relative waits over fixed dates",
        body: "Duration-based waits instead of hardcoded dates make the funnel reusable — launch it for any webinar date and the timing chain adjusts automatically. Fixed dates would require editing the workflow for every new webinar.",
      },
      {
        heading: "Custom Values for all dynamic content",
        body: "All webinar-specific content is managed through GHL's Custom Values rather than hardcoded in each email. One update propagates across the entire workflow.",
      },
      {
        heading: "Tag-based attended/no-show split",
        body: "The post-webinar branch checks for the attended-webinar tag, applied via GHL's Zoom integration — or via a Zapier/Make.com webhook for other platforms. The automation logic is platform-agnostic; only the tag source changes.",
      },
      {
        heading: "Contact Created as the workflow trigger",
        body: "GHL's Form Submitted trigger does not surface funnel-embedded forms. Contact Created achieves the same result — every new registrant enters the workflow — while remaining reliable across GHL's funnel builder versions.",
      },
    ],
    result:
      "A fully automated webinar funnel: registration → confirmation → reminders → attended/no-show split → follow-up. Zero manual steps. Reusable for any future webinar by updating 3 custom values.",
    gaps: [
      "No live Zoom integration — the attended split requires a webinar platform to tag attendees; documented as a design note.",
      "No payment step — the offer link is a placeholder; production would connect a GHL order form or Stripe link.",
      "No A/B testing on subject lines or CTA copy.",
    ],
    footnote: "Built as a portfolio demonstration of GoHighLevel funnel and automation capabilities.",
    links: [
      { label: "Repo + walkthrough video (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/ghl-webinar-funnel" },
    ],
  },
  {
    slug: "excel-sales-dashboard",
    title: "Excel Sales Performance Workbook — Power Query + Pivot Dashboard",
    service: "bi-dashboards",
    icon: "cs-excel",
    role: "Sole builder (data model, pivot design, dashboard, KPI formulas)",
    stack: ["Microsoft Excel", "Power Query", "Pivot Tables", "Conditional Formatting"],
    problem: [
      "A stainless steel fabrication company tracks 150+ orders per year across 5 regions and 8 product lines, exported as CSV from their order system. The owner wants a self-refreshing Excel workbook showing revenue by region, product margin, monthly trends, and rep performance — without a BI tool.",
    ],
    built: [
      "Power Query data layer: CSV import, enforced data types, calculated columns (Revenue, Gross Profit, Margin %) that recalculate on refresh",
      "4 pivot tables: revenue by region, by product (with gross profit), by month (date-grouped), by sales rep (with average margin)",
      "Dashboard sheet: 4 charts in a 2×2 grid with a KPI summary row — total revenue, order count, average margin, top region",
      "Conditional formatting matched to intent: data bars, color scales, top-performer highlight",
    ],
    decisions: [
      {
        heading: "Power Query instead of worksheet formulas for calculated columns",
        body: "Revenue and margin are calculated in the query, not as formulas — they recalculate automatically when the source CSV is refreshed. No dragging formulas down a new column each month.",
      },
      {
        heading: "Line chart for monthly revenue, bar for everything else",
        body: "Monthly trend is a time series — line makes direction readable. Region, product, and rep comparisons are categorical — clustered bars let you rank at a glance.",
      },
      {
        heading: "INDEX/MATCH for the Top Region KPI",
        body: "The top-revenue region is surfaced dynamically — if the data changes, the KPI updates without touching the formula. Reading from the pivot instead would break if the pivot sort order changed.",
      },
    ],
    result:
      "A single workbook a non-technical owner can refresh in one click (Data → Refresh All) and read in ten seconds — data model, analysis, and dashboard in one file, no BI tool required.",
    gaps: [
      "Refresh is manual — automated refresh would require VBA or a scheduled task.",
      "Dataset is synthetic — real data would need Power Query steps for nulls, duplicates, and inconsistent naming.",
      "No slicers — a Region slicer connected to all 4 charts is the natural next step.",
    ],
    footnote: "Built as a portfolio demonstration of spreadsheet-native BI: Power Query data modeling, pivot analysis, and dashboard design in Excel.",
    links: [
      { label: "Workbook + writeup (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/excel-sheets-demo" },
    ],
  },
  {
    slug: "sheets-crm",
    title: "Google Sheets CRM — Apps Script Pipeline + Dashboard",
    service: "bi-dashboards",
    icon: "cs-sheets",
    role: "Sole builder (sheet architecture, Apps Script automation, dashboard)",
    stack: ["Google Sheets", "Apps Script", "Data Validation", "Conditional Formatting"],
    problem: [
      "A small B2B sales operation tracks deals in a shared spreadsheet — a flat list with no stage enforcement, no timestamps, and no way to see pipeline value at a glance. The ask: turn it into a functioning CRM without leaving Google Sheets or paying for a tool.",
    ],
    built: [
      "CRM sheet: enforced stage dropdown (Lead → Qualified → Proposal Sent → Negotiation → Closed Won/Lost), formula columns (days in pipeline, status label), color-coded stages",
      "Apps Script onEdit trigger: auto-set Created Date on first edit, auto-update Last Updated on stage change",
      "Custom menu: Mark as Closed Won / Closed Lost in one click (stage + timestamp updated atomically)",
      "Dashboard: pipeline summary by stage, win rate, active pipeline value, average deal size, bar chart — refreshed via the menu",
    ],
    decisions: [
      {
        heading: "Apps Script onEdit for timestamps instead of NOW()",
        body: "NOW() recalculates on every sheet recalculation — the timestamp would change every time anyone edits anything. onEdit writes the value once and it stays. The correct pattern for audit-style timestamps.",
      },
      {
        heading: "Simple trigger instead of installable trigger",
        body: "Simple triggers require no setup and run for any user who opens the sheet. An installable trigger would need re-registration per user. For a shared CRM, simple triggers are the right default.",
      },
      {
        heading: "Script-refreshed dashboard instead of live QUERY formulas",
        body: "A QUERY formula would update live but breaks if column order changes and is harder for a non-technical owner to audit. The Apps Script writes plain values — visible, debuggable, easy to hand off.",
      },
    ],
    result:
      "A shared-spreadsheet CRM with enforced stages, honest audit timestamps, one-click deal closing, and a refreshable dashboard — no SaaS subscription, no new tool to learn.",
    gaps: [
      "Dashboard refresh is manual via the menu — an onChange installable trigger could automate it but needs per-user authorization.",
      "No email notifications on Closed Won — a ~5-line addition, out of scope here.",
      "A real deployment would add input validation on Deal Value and a Google Forms entry path.",
    ],
    footnote: "Built as a portfolio demonstration of Google Sheets + Apps Script CRM automation.",
    links: [
      { label: "Script source + writeup (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/sheets-crm-demo" },
    ],
  },
  {
    slug: "retell-ghl-voice-agent",
    title: "Voice AI ↔ CRM Calendar Integration — Retell + GoHighLevel",
    service: "voice-ai",
    role: "Sole builder (Worker architecture, GHL API client, Retell function schema, test suite)",
    stack: ["Retell AI", "Cloudflare Workers", "Hono", "TypeScript", "GoHighLevel Calendar API", "Vitest"],
    problem: [
      "Voice AI agents are easy to demo in isolation — a scripted conversation with no real backend. The harder, more valuable problem is wiring a voice agent to a business's actual CRM so it can check real availability and create real appointments, not just talk about doing so.",
    ],
    built: [
      "A Cloudflare Worker exposing check-availability and book-appointment as Retell custom functions",
      "check-availability parses GHL's day-bucketed free-slots response and caps what's spoken back to 5 slots — an agent reading 40 options aloud is unusable",
      "book-appointment creates the contact and books the appointment in one GHL call, failing loud (not silently) on conflicts",
      "A full Retell agent prompt + custom-function JSON schema, written as a copy-paste setup",
      "A unit test suite (6/6 passing) mocking GHL's HTTP responses to verify request construction, slot-capping, validation, and error handling",
    ],
    diagram: `Caller ─► Retell voice agent (web-call widget)
   ├─ check_availability ─► Worker ─► GHL GET /free-slots   (verified LIVE — public endpoint, no auth)
   └─ book_appointment    ─► Worker ─► GHL POST /appointments (unit-tested; live write pending a token)`,
    decisions: [
      {
        heading: "Retell calls the Worker, not the other way around",
        body: "GHL credentials stay entirely server-side, never exposed to Retell or the client. Retell's custom-function mechanism is built for exactly this: the agent calls a URL with structured parameters and gets structured JSON back.",
      },
      {
        heading: "An unplanned live-verification finding",
        body: "The assumption going in was that both GHL endpoints needed a valid Private Integration token, and an expired trial would block all live verification. That was wrong for the read side: GHL's free-slots endpoint requires no authentication at all — it's intentionally public, since booking widgets embedded on client websites need to show availability to anonymous visitors. A direct request against the real Calendar ID returned real, current slot data with zero credentials, while a garbage calendar ID correctly 404'd — confirming the result wasn't cached or generic.",
      },
      {
        heading: "Booking failures fail loud, not silent",
        body: "The book-appointment endpoint returns { booked: false, error } rather than throwing on a GHL error (e.g. a slot taken between the availability check and the booking call — a real race condition in any scheduling system). The agent prompt explicitly instructs it not to claim success if the function call errored.",
      },
    ],
    result:
      "check-availability is verified against the real, live GHL API — not mocked. book-appointment is unit-tested (6/6 passing) against the documented API shape but not yet exercised live, since it's a write operation that correctly requires a valid token the expired trial no longer provides.",
    gaps: [
      "book-appointment not yet verified against a live account — the one piece of this integration still genuinely unverified, and disclosed as such rather than assumed to work.",
      "No live Retell test call yet — the agent prompt and function schema are written to spec but haven't been exercised in an actual voice call.",
      "30-minute slot duration is hardcoded to the specific calendar this was built against; no transcript-to-CRM-notes pipeline; timezone defaults to a hardcoded value rather than the caller's actual timezone.",
    ],
    footnote: "Built as portfolio evidence for voice AI + CRM integration work. The honest scope here — one endpoint live-verified, one pending a token — reflects a real constraint, not corner-cutting.",
    links: [
      { label: "Repo (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/retell-ghl-integration" },
    ],
  },
  {
    slug: "airtable-freelance-ops",
    title: "Airtable Operational Database — Freelance Ops",
    service: "automation",
    icon: "cs-airtable",
    role: "Sole builder (schema design, rollup/lookup chains, automations, Interface, scoring logic)",
    stack: ["Airtable", "Airtable Automations", "Interface Designer", "Airtable Scripting (JS)"],
    problem: [
      "Airtable is one of the highest-volume tool categories on Upwork, but showing real fluency requires more than a flat table — linked-record architecture, computed fields chaining across tables, native automation logic, and a client-facing view a non-Airtable-user could actually operate.",
    ],
    built: [
      "A 4-table linked base — Clients → Projects → Tasks / Invoices — modeling a real freelance operation's pipeline",
      "A rollup two hops deep: Clients.Total Invoiced rolls up Projects.Total Invoiced, which itself rolls up Invoices.Amount",
      "A chained lookup: Tasks.Client surfaces the client a task belongs to, reaching through the Project link even though Tasks never links to Clients directly",
      "3 native Automations: Billing status auto-creates a linked invoice; 100% task completion auto-updates project status; an overdue invoice sends an email notification",
      "An Interface dashboard across 4 table-scoped groups: KPI numbers, an Overdue Tasks list, and two Kanban boards (Tasks by status, Projects by pipeline stage)",
      "A composite Priority Score per task, live-updating via a formula/rollup/lookup chain",
    ],
    diagram: `Clients ──< Projects ──< Tasks
                  │
                  └──< Invoices

Tasks.Priority Score = SWITCH(Priority,"Low",1,"Medium",2,"High",3)
                      + MIN(Project's max Invoice.Days Overdue / 7, 3)`,
    figures: [
      { kind: "image", src: "/case-studies/airtable-freelance-ops/base.png", caption: "Tasks table: Priority Score field live-updating via the formula/rollup/lookup chain — 3.1 on tasks under the overdue-billing project vs. 2.0/3.0 elsewhere" },
      { kind: "image", src: "/case-studies/airtable-freelance-ops/automations.png", caption: "The 3 native Automations — Billing → auto-create invoice, shown with its Create Record action configured against the triggering Project's Budget field" },
      { kind: "image", src: "/case-studies/airtable-freelance-ops/dashboard1.png", caption: "Interface dashboard, Invoices + Clients groups — the corrected 'Overdue Invoice Value' label after catching that it wasn't actually measuring all open (non-Paid) value" },
      { kind: "image", src: "/case-studies/airtable-freelance-ops/dashboard2.png", caption: "Overdue Tasks list and the Tasks Kanban board, grouped by status" },
      { kind: "image", src: "/case-studies/airtable-freelance-ops/dashboard3.png", caption: "Projects group: KPI numbers, table, and the Projects Kanban — all 4 pipeline stages including Complete" },
    ],
    decisions: [
      {
        heading: "The Scripting pivot: a live plan-gate, handled honestly",
        body: "The original plan was a JavaScript script computing each task's priority score by pulling all invoices, grouping max overdue-days per project, and combining that with the task's own priority weight. Partway through building, Airtable gated both scripting surfaces — the standalone Scripting extension and the Automation 'Run script' action — behind a Team-plan upgrade, which wasn't the case when this build was planned. Rather than pay for a plan to run one script, the same logic was rebuilt as a formula/rollup/lookup chain: a Projects rollup (MAX) over linked Invoices' Days Overdue, a Tasks lookup surfacing that value, and a Tasks formula combining it with the priority weight. This updates instantly with no schedule or run quota, and works on the Free plan — arguably the better production choice. The JS version is kept in the repo as evidence of the scripting approach.",
      },
      {
        heading: "Interface groups are table-scoped, not free-form",
        body: "Airtable's Interface Designer binds each group to a single table — there's no free-form canvas mixing fields from every table. A dashboard spanning Invoices, Clients, Tasks, and Projects required four separate groups stacked on one page, each configured against its own table.",
      },
      {
        heading: "KPIs matched to what they're named, not just what's easy to compute",
        body: "An early 'Open Invoice Value' KPI turned out to equal the Overdue total exactly — the filter was Status = Overdue, not Status is not Paid as the label implied. Caught by checking the number against the underlying data, not by trusting it rendered without error. Fixed by relabeling to Overdue Invoice Value to match what the filter actually measures, rather than loosening the filter to chase the original label.",
      },
    ],
    result:
      "A live Airtable base with real linked-record architecture, automations verified by triggering them and watching the expected record appear, a working Interface dashboard, and a composite scoring field that visibly differentiates two same-priority tasks based on real billing status (3.0 vs. 3.1 in testing — a deliberately small nudge, not an override, capping at +3 only after roughly three weeks overdue).",
    gaps: [
      "No click-through live link to the base or Interface — both Airtable's 'publish to web' for Interfaces and shared base views are gated behind a paid plan, discovered the same session as the Scripting gate. Evidence above is direct screenshots of the real base and dashboard, not a live demo a visitor can click into themselves.",
      "The JavaScript script was written but not executed live, for the same plan-gate reason — the formula-chain equivalent running in the base is functionally identical for this use case.",
      "Sample data is synthetic, consistent with the other spreadsheet/CRM demos in this portfolio. No API or external-system integration — this base is self-contained.",
    ],
    footnote: "Built as portfolio evidence for Airtable database architecture, automation, and interface design work.",
    links: [
      { label: "Repo (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/airtable-freelance-ops" },
    ],
  },
  {
    slug: "dbt-stellapura-warehouse",
    title: "dbt Warehouse Layer on Real Production BigQuery Data",
    service: "data-engineering",
    icon: "cs-dbt",
    role: "Sole builder (source declaration, staging/mart modeling, tests, keyless CI)",
    stack: ["dbt Core", "dbt-bigquery", "BigQuery", "GitHub Actions", "Workload Identity Federation"],
    problem: [
      "dbt is close to a mandatory skill for any BigQuery/Snowflake/Redshift warehouse job — nearly every modern analytics-engineering posting lists it, and without it, real pipeline experience can't be converted into an analytics-engineering proposal. The Stellapura payroll Worker already writes real payroll data into BigQuery on every run; what was missing was the modeling layer on top — the difference between 'data lands in BigQuery' and 'the data is modeled, tested, and documented.'",
    ],
    built: [
      "Source declarations for the two real production tables (payroll_runs, agent_commissions) with column-level documentation of exactly what the Worker's own code writes",
      "Staging models — type/unit cleanup only (cents to currency units)",
      "Mart models: fct_payroll_runs (recomputes each run's total from its own commission lines as a real cross-check), fct_agent_commissions (denormalized for analyst queries), dim_agents (a degenerate dimension, disclosed as such)",
      "Tests on primary keys and required columns, run as part of dbt build",
      "Keyless CI — a scheduled GitHub Actions workflow authenticating via Workload Identity Federation (no key file, ever), publishing generated docs to GitHub Pages",
    ],
    diagram: `stellapura_analytics (raw, written by the Worker on every payroll run)
  ├── payroll_runs        ← event log: one row per lifecycle stage
  └── agent_commissions   ← event log: one row per (run, agent) per stage
            │
            ▼  dbt staging — dedupe to latest row per natural key
  stg_payroll_runs, stg_agent_commissions
            │
            ▼  dbt marts
  fct_payroll_runs   (recomputed total vs. recorded total — cross-check)
  fct_agent_commissions
  dim_agents`,
    decisions: [
      {
        heading: "A real duplicate-write bug, found by the first live run — not a synthetic demo",
        body: "The first dbt build against the real dataset failed a uniqueness test: 13 of 32 raw payroll_runs rows were duplicates. Investigating with a direct BigQuery query (not just re-running and hoping) found two layered causes: the Worker intentionally writes a row at each lifecycle stage (calculated, then submitted) — so payroll_id was never meant to be unique in the raw table — plus at least one genuine best-effort-write duplicate consistent with the Worker's own code comments about retry behavior. The same event-log pattern in agent_commissions was more dramatic: one run had 15 rows per agent from retry activity, and naively summing amounts without deduplicating produced recomputed totals roughly double the recorded totals for most runs.",
      },
      {
        heading: "Deduplicate in staging, not in every mart that needs it",
        body: "Fixed with row_number() ... qualify rn = 1 window functions, placed in the staging models rather than repeated in each mart — both fct_payroll_runs and its own cross-check against agent_commissions need clean data, and any future mart built on these sources inherits it automatically instead of needing to remember the same fix.",
      },
      {
        heading: "Reusing the Worker's own keyless-auth posture, not inventing a new one",
        body: "The GCP project disables service-account key creation by policy — the same reason the Stellapura Worker itself uses Workload Identity Federation for its BigQuery sync. The CI workflow here follows the same posture: a dedicated, least-privilege service account (not the Worker's own SA), federated via a GitHub-Actions-specific WIF provider restricted to this one repo by attribute condition. No JSON key exists anywhere in this project.",
      },
    ],
    result:
      "After the dedup fix: 18/18 tests pass. 32 raw payroll_runs rows correctly collapse to 16 real payroll runs; 485 raw agent_commissions rows collapse to 57 real commission lines across 9 agents. Every one of the 16 runs' recomputed total matches the Worker's recorded total exactly — a genuine confirmation the rate engine's math is internally consistent down to the individual commission line, which the raw duplicate data had been masking. CI is verified live end-to-end: BigQuery table timestamps confirm the GitHub Actions run actually executed dbt via Workload Identity Federation, and the docs site publishes automatically.",
    gaps: [
      "dim_agents is a degenerate dimension, not sourced from a real agents master table — Stellapura's actual agent records live in the Worker's D1 database, not exported to BigQuery.",
      "Weekly schedule, not incremental models — all models are full-refresh tables; a larger dataset would warrant incremental materialization.",
      "No Looker Studio layer built on the new mart tables yet — Stellapura's existing Looker Studio dashboard wasn't rebuilt against them as part of this project.",
    ],
    footnote: "Built as portfolio evidence for analytics-engineering / dbt work, on real Stellapura payroll infrastructure — not a synthetic dataset.",
    links: [
      { label: "Repo (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/dbt-stellapura-warehouse" },
      { label: "Live docs site", url: "https://marcushernandezbness27-glitch.github.io/dbt-stellapura-warehouse/" },
    ],
  },
  {
    slug: "spa-tracking-history-change",
    title: "SPA-Aware Tracking — History Change Triggers + HIPAA-Conscious Analytics",
    service: "tracking-revops",
    icon: "cs-consent",
    role: "Sole builder (SPA, GTM configuration, verification)",
    stack: ["Vanilla JS", "Cloudflare Workers", "Google Tag Manager", "GA4", "History API"],
    problem: [
      "GTM's default All Pages trigger is a page-load listener — it fires once, on the initial load, and never again for the rest of the session on any client-side-routed site (React Router, Vue Router, or a hand-rolled router). A GTM setup built without accounting for this silently under-reports every session to one pageview, no matter how many routes the visitor actually saw. This is a broad gap affecting any modern JS-framework site, surfaced here via a healthcare-adjacent job posting that named it explicitly alongside a request for HIPAA-conscious analytics practices.",
    ],
    built: [
      "A minimal client-side-routed site — 4 routes navigated entirely via history.pushState(), zero full page reloads after the first visit",
      "A GTM History Change trigger — the built-in listener that patches pushState/replaceState/popstate specifically to catch this navigation",
      "A virtual pageview GA4 event tag bound to that trigger, using GTM's built-in Page Path/Page URL variables — these read window.location directly, already correct on every history change with no custom dataLayer code needed for the pageview itself",
      "A real SPA-aware conversion: submitting the demo's contact form pushes a genuine contact_form_submit dataLayer event before navigating to a /thank-you route",
      "A HIPAA-conscious analytics reference framework — explicit that GA4 is not BAA-covered, and that 'HIPAA-conscious' means engineering PHI out of events entirely, not claiming compliance",
    ],
    diagram: `pushState navigation (no full page load after first visit)
  ├─ gtm.historyChange fires ─► History Change trigger
  │     └─► GA4 virtual pageview (page_path from built-in Page Path var)
  └─ form submit ─► dataLayer.push('contact_form_submit')
        └─► GA4 conversion event — the one action that DOES need custom code`,
    decisions: [
      {
        heading: "The built-in variables update automatically — most of the fix needs no custom code",
        body: "The instinct is to write custom JavaScript pushing a dataLayer event with the new path on every route change. Unnecessary for the pageview half: GTM's Page Path/Page URL variables already read live window.location, and History Change already fires on every pushState call. The only custom dataLayer.push in this demo is for the form-submit conversion — an action that isn't a URL change and has no built-in trigger to catch it.",
      },
      {
        heading: "Conversions still need a real dataLayer event; pageviews don't",
        body: "Navigation tracking on an SPA is largely a GTM-configuration problem (History Change trigger + built-in variables). Action tracking (form submits, clicks, in-page state changes) still requires the site to push a custom event, exactly as on a traditional multi-page site. Conflating the two leads to under-instrumented conversions or unnecessary code duplicating what History Change already provides for free.",
      },
      {
        heading: "HIPAA-conscious means engineering PHI out, not claiming GA4 is compliant",
        body: "GA4 is not covered by a HIPAA BAA in the general case, and no tag configuration changes that. The companion document is honestly scoped to structural PHI exclusion (no user-entered content in event parameters, no identifiers in URL paths, query-parameter exclusion, Restricted Data Processing, Google Signals off) — not a compliance claim. Overclaiming this specific point would be actively misleading to a healthcare client.",
      },
    ],
    result:
      "Verified live in both GTM Preview and GA4 DebugView: navigating Home → Services → Pricing → Contact fires a distinct page_view event on each route change with the correct page_path/page_location parameters, confirmed by inspecting each event's parameters directly. Submitting the contact form fires contact_form_submit before the /thank-you route's own virtual pageview. A plain All Pages trigger would have captured exactly one pageview across this entire session.",
    gaps: [
      "No consent mode implemented on this specific demo — the pattern is documented and already live on marcushq.buzz; not duplicated here since this demo's sole purpose is isolating the History Change mechanism.",
      "The HIPAA-conscious document is a reference framework, not an implemented example on a real healthcare site — no real healthcare client's data flows have been reviewed under it.",
      "Single SPA router pattern tested — a hand-rolled pushState router. Framework routers (React/Vue) ultimately call the same History API, so the GTM-side fix transfers directly, but framework-specific quirks aren't tested here.",
    ],
    footnote: "Built as portfolio evidence for GTM/GA4 tracking on client-side-routed sites, surfaced via a healthcare-adjacent job posting that named SPA tracking and HIPAA-conscious analytics together.",
    links: [
      { label: "Live demo", url: "https://spa-tracking-demo.marcushernandezbness27.workers.dev" },
      { label: "Repo (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/spa-tracking-demo" },
    ],
  },
  {
    slug: "looker-studio-marketing-roi",
    title: "Multi-Source Marketing ROI Reporting in Looker Studio: Live HubSpot CRM to Revenue, Plus a Reusable GA4 Client Template",
    service: "bi-dashboards",
    role: "Sole builder (data model, mock data generator, calculated fields, report design, verification)",
    stack: ["Looker Studio", "GA4", "Google Search Console", "HubSpot API", "Google Sheets + Apps Script", "Node.js"],
    problem: [
      "Marketing reporting usually fails in one of two ways. First, platform numbers stand in for business numbers: Google Ads reports conversions and a ROAS built on an assumed lead value, while the CRM knows how many of those were real, deduplicated leads and what revenue they closed. The two disagree, and nobody sees it because they live in different tools.",
      "Second, agencies rebuild the same GA4 report for every client, and the channel breakdown changes each time because everyone tags links differently. These two reports address one failure each, plus the tagging convention that keeps the second honest.",
    ],
    built: [
      "Dashboard 1: a 3-page multi-source ROI report (Website & Search, Paid Advertising, Summary/ROI) over 6 data sources and 2 blends. GA4 + Search Console are real marcushq.buzz data; the Google Ads, CRM and targets layers are simulated and labelled on every page",
      "A consent-gap panel: the site's own cookieless server-side page-view counts (published as CSV, pulled into Sheets with IMPORTDATA) blended with consented GA4 views by date, as a GA4 Capture Rate",
      "CRM-verified metrics: CPL = spend ÷ deduplicated CRM leads, CRM ROAS = closed revenue ÷ spend, and a Tracking Gap metric for Ads conversions with no matching CRM lead",
      "Dashboard 2: a GA4 agency template on the native connector with a data control, defaulting to Google's public GA4 demo property, so any viewer can point every chart at their own GA4 property, plus a Linking API URL that creates a client's own pre-connected copy",
      "A platform grouping layer: two calculated fields mapping source/medium into Meta / Threads / Google / YouTube / Xiaohongshu / LinkedIn / Email / Direct / Other × Paid / Organic, identical in both reports",
      "A UTM cheat sheet with one row per platform and traffic type, each row matched to the bucket the grouping formula produces",
      "A seeded Node.js mock data generator that makes every simulated number reproducible",
      "Dashboard 3: a CRM-to-revenue ROI report on live HubSpot data (305 contacts, 63 deals), synced daily into Google Sheets by Apps Script with no paid connector. Each deal is credited to its company's first-touch lead source, and a validation tab checks every sync against HubSpot's own counts",
      "In Dashboard 3, Google Ads and Meta spend (simulated, anchored to the real monthly paid-lead counts in HubSpot) is blended with CRM leads and closed revenue: CPL, cost per won deal, CRM ROAS, lead-to-won rate, and platform-reported vs CRM leads",
      "One date, channel and currency control on every Dashboard 3 page: USD or EUR at monthly ECB reference rates, built so switching currency never double-counts",
    ],
    diagram: `REAL                              SIMULATED (labelled on every page)
GA4 (marcushq.buzz) ─┐            Google Ads proxy ─┬─ Blend A: Ads × CRM  (date + campaign)
Search Console ──────┤            CRM leads ────────┤
                     │            Spend targets ────┴─ Blend B: Plan vs Actual (month + platform)
                     └── Platform Group (Field ID platform_group_cf) ──┘
                         one filter control drives every source

Dashboard 2:  GA4 native connector ── Data control ── viewer's own property

Dashboard 3:  HubSpot API ─(Apps Script, daily)─► Sheets: contacts · deals (first touch) · validation
              Google + Meta spend (simulated) · ECB FX ─► blends: spend × CRM leads × won revenue
              Lead channel (channel_cf) + Report currency (currency_cf) filter every page`,
    figures: [
      { kind: "image", src: "/case-studies/looker-studio-marketing-roi/d3_page2_paid_channels.png", caption: "Dashboard 3, Paid Channels: live HubSpot leads and revenue joined to Google and Meta spend (simulated, labelled). The platforms report 120 leads, the CRM 98; Meta returns 7.84× its spend in CRM revenue, Google 1.82×" },
      { kind: "image", src: "/case-studies/looker-studio-marketing-roi/d3_page1_leads_pipeline.png", caption: "Dashboard 3, Leads & Pipeline on live HubSpot data: 305 leads, 58 MQLs, $291,636 open pipeline, $171,516 won, each matching HubSpot exactly" },
      { kind: "image", src: "/case-studies/looker-studio-marketing-roi/d3_page3_revenue_quality_eur.png", caption: "Dashboard 3 in EUR: revenue vs target, first-touch attribution (including 3 unattributed deals), and the validation table proving each figure matches HubSpot. The daily sync runs unattended" },
      { kind: "image", src: "/case-studies/looker-studio-marketing-roi/d1_page2_paid.png", caption: "Dashboard 1, Paid Advertising: CRM-verified CPL and CRM ROAS next to platform ROAS, by campaign, with a Tracking Gap column (simulated data, labelled)" },
      { kind: "image", src: "/case-studies/looker-studio-marketing-roi/d1_page3_summary.png", caption: "Dashboard 1, Summary / ROI: plan vs actual bullets, weekly paid vs organic lead mix, pipeline by stage, won revenue by platform" },
      { kind: "image", src: "/case-studies/looker-studio-marketing-roi/d1_page1_website_search.png", caption: "Dashboard 1, Website & Search: the real consent gap (9,180 server-side page views vs 91 consented GA4 views), with GA4 landing pages and the Search Console block (connected; reads zero because the indexed site hasn't yet been shown for any search)" },
      { kind: "image", src: "/case-studies/looker-studio-marketing-roi/d2_page1_traffic.png", caption: "Dashboard 2, GA4 agency template: Traffic Overview on Google's public demo property, with the data control (top left) that swaps in a client's own property" },
      { kind: "image", src: "/case-studies/looker-studio-marketing-roi/d2_page2_acquisition.png", caption: "Dashboard 2, Acquisition: Platform Group × Traffic Type on the demo store, with the raw source / medium table alongside so a client can audit why each session landed in its bucket. Grouped tables use key events per session, not GA4's pre-computed rate" },
      { kind: "image", src: "/case-studies/looker-studio-marketing-roi/d2_page3_events.png", caption: "Dashboard 2, Events & Conversions: driven by GA4 Key events, so each client's own conversions appear after the swap. No property-specific event names" },
    ],
    decisions: [
      {
        heading: "An empty GA4 report became the headline finding",
        body: "This site runs consent mode v2 with the default set to denied. Over 28 days GA4 reported 0 sessions, while the site's own cookieless server-side counter recorded 2,434 page views (8,969 vs 88 views across Jul 15 – Oct 12: a 0.98% capture rate). Tracking wasn't broken: a consented test visit appeared in Realtime with both key events. Non-consenting visitors and crawlers simply don't exist in GA4's standard reports. Rather than hide a blank page, the server counts are blended with GA4 by date into a GA4 Capture Rate chart. The server count is an upper bound, since its user-agent bot filter misses some crawlers.",
      },
      {
        heading: "Two ROAS numbers, side by side, on purpose",
        body: "Ads reports ROAS from a fixed value-per-lead rule; the CRM reports revenue from closed deals. Showing both isn't about picking a winner. The gap tells you whether the Ads value rule needs recalibrating. A Tracking Gap metric (Ads conversions with no CRM lead) sits alongside, because some share of spam and duplicate form fills is normal, and invisible unless the two systems are joined.",
      },
      {
        heading: "One filter, many sources: matching Field IDs",
        body: "A Looker Studio filter control only reaches charts on other data sources when the field shares both a name and a Field ID. Every source gets a Platform Group field with the ID platform_group_cf: the grouping formula in GA4, a plain column copy in the Sheets. That's why one dropdown filters GA4, paid and CRM charts together.",
      },
      {
        heading: "Rates don't survive custom grouping",
        body: "The first Acquisition table showed a 1,504% session key event rate. Platform Group is a calculated dimension over source/medium, so Data Studio re-aggregates one row per source/medium pair. Counts add up correctly, but GA4's pre-computed rates were summed across dozens of referral sites. GA4 exposes no sessions-with-key-event count to rebuild the rate, so grouped tables use count ratios (key events per session), and native rates appear only where GA4 computes them directly.",
      },
      {
        heading: "A CRM connection you can verify",
        body: "Dashboard 3 pulls HubSpot through an Apps Script sync instead of a paid connector. The sync applies the business's own join: deals hang off companies, so each deal is credited to the lead source of its company's earliest contact. After every run it compares the Sheet with HubSpot's own totals (contacts, deals, won deals, won amount); all four matched on the first run. The dashboard shows that check on its last page, together with the last sync time, so a client can see the figures are complete.",
      },
      {
        heading: "Currency as a row, not a parameter",
        body: "Every money row exists once per currency (EUR at the month's ECB rate), and one single-select Currency filter with a shared Field ID switches spend and revenue together across all sources and blends. Deals are counted distinctly, so the second currency row never inflates a count. ROAS differs slightly between USD (1.82) and EUR (1.84) because spend and revenue convert at different months' rates, which is the correct result, not a rounding error.",
      },
      {
        heading: "Target CPL is derived, not averaged",
        body: "Targets store monthly budget and target leads; target CPL is SUM(budget) ÷ SUM(target leads), not an average of a stored CPL column. An average of ratios goes wrong as soon as a date filter spans months with different budgets.",
      },
      {
        heading: "The template uses only fields every GA4 property has",
        body: "Dashboard 2 never hard-codes this site's own event names. The Events page runs on GA4's Key events, so a client's conversions appear automatically after they swap properties. The template defaults to Google's public demo property. Swapping the data control to this site's own property re-pointed every chart, and the grouping fields kept working with no per-client rebuild.",
      },
    ],
    result:
      "Both reports are live and public, verified in a signed-out incognito window, and Dashboard 1 exports to 3 clean landscape PDF pages. The simulated paid numbers match the seeded generator to the cent ($8,805.97 spend, 154 Ads conversions, $67.22 CRM-verified CPL, 6.45 CRM ROAS), which proves both blend joins. Selecting Threads in the one platform dropdown returned exactly the matching CRM rows (9 leads, 1 won, $2,500, cross-checked against the CSV), while the paid charts went empty and the unfiltered traffic panel stayed put. On the real data, the consent gap measured 8,969 server-side page views against 88 consented GA4 views (Jul 15 – Oct 12, 2026): a 0.98% capture rate. Dashboard 2's data control re-pointed every chart from Google's demo store to this site's own property, with the grouping fields intact. Dashboard 3 matched HubSpot on every check: 305 leads, 58 MQLs, $291,636 open pipeline, and 20 won deals worth $171,516. The paid table reproduced the precomputed expectations to the cent ($6,608.09 and $5,170.45 spend; CPL $143.65 and $99.43; CRM ROAS 1.82 and 7.84), in EUR too (€149,930 won). The channel filter returned exactly Paid Social's 52 leads and $40,512. The empty June revenue bar is real: the one deal won in June has no amount in HubSpot, a data-quality issue the CRM audit had flagged, and the page says so.",
    gaps: [
      "In Dashboards 1 and 3, ad spend and targets are simulated: no ad account is spending yet. Dashboard 3's CRM side is live HubSpot data, but from a demo account (FieldFlow, a fictional SaaS) whose developer test access expires around mid-January 2027; the Sheet then keeps the last synced data.",
      "Dashboard 3 syncs daily, not live. Meta Ads and HubSpot marketing-email stats aren't connected (the key lacks the email scope); a client build would use a partner connector or the platforms' APIs for those.",
      "marcushq.buzz traffic is small and GA4 runs under consent mode v2 (default denied), so the real GA4 pages undercount true traffic. The consent-gap panel quantifies this rather than fixing it.",
      "The Search Console block is connected and working but reads zero. The homepage is indexed (confirmed in URL Inspection), but this new property's search data only begins Oct 11, 2026, and since then the site hasn't been shown for a single search. An impression needs someone's query to surface the page. No SEO work has been done yet; that is a separate, planned technical-SEO build, and the block fills as soon as real impressions exist.",
      "The YouTube Paid bucket is unverified with real ads. With Google Ads auto-tagging, GA4 may attribute YouTube ads to google / cpc regardless of UTMs.",
      "Plan vs Actual compares totals with no days-elapsed pacing, so a partial current month reads as under target.",
    ],
    footnote: "Built as portfolio evidence for multi-source marketing reporting and agency GA4 templates. Real GA4 + Search Console data from this site; paid and CRM layers simulated and labelled.",
    links: [
      { label: "Dashboard 1: Marketing ROI (live)", url: "https://datastudio.google.com/reporting/b157e938-fa59-4e4f-aa4b-75ab32d4b072" },
      { label: "Dashboard 2: GA4 template (live)", url: "https://datastudio.google.com/reporting/465f0039-1f41-49ca-8691-1aa97f6430f7" },
      { label: "Dashboard 3: CRM to Revenue, live HubSpot (live)", url: "https://datastudio.google.com/reporting/8f5c4c0c-efb8-47e3-af58-514e80fd7603" },
      { label: "UTM cheat sheet (Google Sheet)", url: "https://docs.google.com/spreadsheets/d/1GeKICA4HdEn43QLDG_q4p_tNUeij35aKZGXg92G_-Ls/edit?usp=sharing" },
    ],
  },
  {
    slug: "hubspot-crm-audit-demand-gen",
    title: "HubSpot CRM Audit to Revenue Engine: Audit, Remediation, Lead Scoring, Workflows and Nurture",
    service: "tracking-revops",
    role: "Sole builder (data design, API audit, remediation, scoring model, workflows, nurture, reporting)",
    stack: ["HubSpot", "HubSpot CRM API", "Workflows", "Lead Scoring", "Marketing Email", "Node.js"],
    problem: [
      "Most HubSpot portals don't fail all at once. They drift. Duplicates creep in, lifecycle stages stop matching the deals, the forecast keeps deals that closed months ago, and \"MQL\" quietly comes to mean \"anyone who signed up\". By the time someone builds a nurture or dashboard on top, it's sitting on a CRM the data can't support.",
      "This build takes one portal (a fictional SaaS, all data simulated, in a real HubSpot developer test account) through the sequence a RevOps engagement follows: audit what's wrong, fix what data can fix, stop it recurring, then build demand generation on the cleaned base. Every step is verified against HubSpot's own records instead of trusted from the UI.",
    ],
    built: [
      "A seeded dataset of 63 companies, 318 contacts and 63 deals with 17 types of planted problems, logged in an answer key so the audit can be scored, not just presented",
      "A 21-check API audit that reads only from HubSpot: 133 of 136 seeded problems found (97.8%); 8 extra flags, all explained (7 knock-on, 1 genuine)",
      "Remediation with a dry run first: 34 API actions (merges, junk deletion, lifecycle corrections, phone normalisation, vertical mapping), taking flagged records from 141 to 69",
      "A fit + engagement lead score (9 criteria groups), with all 304 of 304 live scores verified against the model",
      "Three live-tested workflows: MQL by score, Customer when company wins (closing the gap HubSpot's deal sync leaves), and a past-due deal review task",
      "A 6-email trial-to-paid nurture with an A/B subject test, a branch on product activation and a goal exit, all proven by the action log and send counts",
      "A revenue dashboard: lifecycle distribution, a corrected funnel, score bands, stage × score band, open pipeline, a past-due KPI and nurture email performance",
    ],
    diagram: `Seeded CSVs ──► Node loader (HubSpot API) ──► HubSpot blocks 3 invalid emails + 4 dupes
      │
      ▼
21-check API audit ──► scored vs answer key (133/136) ──► remediation (dry run → 34 actions)
      │                                                      141 → 69 flagged
      ▼
Lead score (fit+engagement) ──► WF1 MQL ≥60 · WF2 company won → Customer · WF3 past-due task
      │
      ▼
Trial nurture: E1 (A/B) → E2 → branch(activated?) → 3A | 3B → E4 → E5   goal: demo | Customer
      │
      ▼
Revenue dashboard (verified against API counts)`,
    figures: [
      { kind: "image", src: "/case-studies/hubspot-crm-audit-demand-gen/dashboard_top.png", caption: "Revenue dashboard: lifecycle distribution, computed funnel card, lead score distribution" },
      { kind: "image", src: "/case-studies/hubspot-crm-audit-demand-gen/dashboard_bottom.png", caption: "Score bands, stage × score band (28 MQLs below the threshold), open pipeline, past-due KPI ($54,984), nurture email performance" },
      { kind: "image", src: "/case-studies/hubspot-crm-audit-demand-gen/funnel_ai_misread.png", caption: "HubSpot's in-order funnel collapsed to 305 → 59 → 1 → 0 → 0 on imported data, and its AI summary called it a drop-off. Replaced on the dashboard with a computed funnel" },
      { kind: "image", src: "/case-studies/hubspot-crm-audit-demand-gen/manage_duplicates.png", caption: "HubSpot's duplicate tool: the 4 real pairs sit among 106 suggestions, most of them same-name strangers at different companies" },
      { kind: "image", src: "/case-studies/hubspot-crm-audit-demand-gen/view_lifecycle_behind.png", caption: "Saved view returns exactly the 5 contacts the API audit flagged: Lead at a company with a closed-won deal" },
      { kind: "image", src: "/case-studies/hubspot-crm-audit-demand-gen/nurture_email_performance.png", caption: "Nurture evidence: one send of each A/B variant, 3A never sent (branch), Email 2 sent once across 2 enrolments (goal exit)" },
    ],
    decisions: [
      {
        heading: "Score the audit against a seeded answer key",
        body: "An audit that finds problems on data the author planted proves little. Here the problems were seeded and logged first, the audit read only HubSpot, and a separate script scored it record by record: 133/136. The 3 misses are industry synonyms (\"Janitorial\" for \"Cleaning Services\") that spelling normalisation can't catch, so the findings send them for human review.",
      },
      {
        heading: "Merges need more evidence than detection",
        body: "Name plus mailbox pattern was enough to flag a duplicate. Merging, which can't be undone, also required a matching phone. Four pairs merged, and one same-name pair with different phones went to human review. HubSpot's duplicate tool suggested 106 pairs, and the data holds 88 same-name pairs at different companies. A confident auto-merge would merge strangers.",
      },
      {
        heading: "The expensive problems aren't in the data-quality tools",
        body: "HubSpot's native tools caught every junk record, placeholder and duplicate company. They didn't report lifecycle stages contradicting deals, missing amounts or the past-due forecast: 5 open deals worth $54,984, 18.9% of the $291,636 open pipeline, already had past close dates. That needs business-logic checks, saved views and workflows.",
      },
      {
        heading: "Close the gap HubSpot's lifecycle sync leaves",
        body: "HubSpot promotes only the contact linked to a won deal to Customer. In a live test, a deal at a 7-contact company was closed-won: the sync updated the 1 linked contact, and a company-level workflow updated the other 6 within about 34 seconds.",
      },
      {
        heading: "Don't change the MQL definition silently",
        body: "Under the score, only 13 of 41 trial-based MQLs (32%) qualify. Switching would cut MQL volume by about two thirds, which is a sales–marketing decision. The workflow only promotes contacts at 60 or above, and the 28 below the line go to a saved view for review.",
      },
      {
        heading: "Verify on records, not previews",
        body: "Three HubSpot screens disagreed with the data. The draft scoring preview showed 299 of 304 contacts at 81–100. The threshold label property never recalculated after the bands were edited. Email-history properties update in batches. Each was checked against record-level tests, a full API comparison of all scores, and the workflow action log.",
      },
    ],
    result: "Audit: 133/136 seeded problems found (97.8%), 0 unexplained flags. Remediation: 34/34 actions, 141 → 69 flagged records (High 28 → 12, Low 49 → 0); HubSpot's own saved views return exactly the records the audit flagged. Lead score: 304/304 scores match the model. Workflows: Lead → MQL in 28 s; 6 non-deal contacts → Customer in about 34 s; 5 past-due tasks created. Nurture: all 5 emails sent in order with 0 errors, the branch chose 3B, the goal exit removed the contact before Email 2 (1 send across 2 enrolments), and each A/B variant sent once.",
    gaps: [
      "All data is simulated, and deal outcomes were generated independently of the scoring signals, so the score's predictive power isn't demonstrated. The production tuning method (conversion by score band over 1–2 quarters) is documented instead.",
      "Engagement signals are contact properties rather than tracked events, so the score uses HubSpot's fit score type. With live tracking it would be a combined score.",
      "The nurture ran on one test inbox with 2-minute delays, enrolment restricted to that contact (developer test accounts only email account users). The A/B test was exercised, not statistically read.",
      "The demo email footer uses an obviously non-deliverable placeholder address. Production requires the sender's real postal address (CAN-SPAM).",
      "About half the remaining flags are deliberately unfixed: they need a rep decision or a source system.",
      "HubSpot certifications (Marketing Software, Email Marketing, Demand Generation): in progress.",
    ],
    footnote: "Built in a HubSpot developer test account (Enterprise trial features) with simulated data, as portfolio evidence for HubSpot audits, RevOps automation and demand generation.",
    links: [
      { label: "Repo (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/hubspot-crm-audit" },
    ],
  },
  {
    slug: "offline-conversion-import",
    title: "Offline Conversion Tracking for Google Ads: Click-ID Capture to Upload Files, iOS and Consent Included",
    service: "tracking-revops",
    role: "Sole builder (capture script, Worker endpoint, Sheet CRM and Apps Script, GTM, attribution and bidding docs)",
    stack: ["Google Ads offline conversions", "Enhanced conversions for leads", "GTM", "Consent mode v2", "Google Sheets + Apps Script", "Cloudflare Workers"],
    problem: [
      "When the sale happens offline (an in-home quote, an appointment, a signed contract), Google Ads only knows about the form fill, so it optimises toward cheap leads instead of revenue. The standard fix is to capture the ad's click ID with the lead and upload the later sale back to Google.",
      "In practice that breaks in predictable places: forms drop the click ID, iOS traffic arrives without a GCLID, consent rules limit what can be stored, sales get logged without amounts, and the same conversion gets uploaded twice. This build implements the whole loop on a live site and tests each failure point on purpose. All leads are test data.",
    ],
    built: [
      "Consent-aware click-ID capture on a live, noindexed lab page: gclid, gbraid and wbraid plus UTMs, stored first-party for 90 days only with ad consent; without consent they live in page memory and travel only with a same-page submit",
      "A Cloudflare Worker endpoint that validates the lead, drops bots via a honeypot, and forwards to the CRM, so the CRM's URL and shared secret never reach the browser",
      "A Google Sheet CRM in Apps Script: token-checked intake, a Lead → Appointment → Sale pipeline with automatic timestamps, and one menu action that builds two mutually exclusive upload files plus a validation log, with idempotent rebuilds",
      "Upload files: GCLID conversions in Google's documented legacy import format (TimeZone row, Ad User Data / Ad Personalization consent columns), and everything without a GCLID (iOS gbraid/wbraid and no-ID leads) as SHA-256 hashed email/phone for enhanced conversions for leads, using Google's normalisation rules",
      "GTM (Preview only, never published to the production container): a consent-gated Google Ads conversion tag and a Conversion Linker scoped to the lab page",
      "An attribution gap analysis (10 leak points) and a bidding framework (conversion ladder, starved-campaign check, honest proxy values, conversion lag)",
    ],
    diagram: `Ad click (?gclid | gbraid | wbraid)
  └─► lab page: consent-aware capture (90-day storage only with ad consent)
        └─► POST /api/lab/lead (Worker: validate, honeypot, secret)
              └─► Apps Script ─► Sheet CRM   Lead → Appointment → Sale
                    Build upload files:
                      upload_clicks_*    GCLID rows (Google legacy format)
                      upload_ec_leads_*  SHA-256 email/phone (iOS + no-ID)
                      validation_*       every decision, with a reason
                    Mark uploaded → idempotent rebuilds`,
    figures: [
      { kind: "image", src: "/case-studies/offline-conversion-import/capture_persisted.png", caption: "With consent: the gclid persists across navigation from first-party storage, with the original click time kept" },
      { kind: "image", src: "/case-studies/offline-conversion-import/declined_nothing_stored.png", caption: "Consent declined: the click ID travelled only with a same-page submit; after navigating away, nothing was stored" },
      { kind: "image", src: "/case-studies/offline-conversion-import/upload_clicks.png", caption: "Click file in Google's import format: TimeZone row, GCLID conversions, $18,500 sale, consent columns" },
      { kind: "image", src: "/case-studies/offline-conversion-import/upload_ec_leads.png", caption: "Hashed file for conversions without a GCLID: an iOS gbraid lead (consent Denied) and a no-click-ID sale, SHA-256 email and phone" },
      { kind: "image", src: "/case-studies/offline-conversion-import/validation_log.png", caption: "Validation log: every routing decision explained, and a sale with no value skipped instead of uploaded as $0" },
      { kind: "image", src: "/case-studies/offline-conversion-import/network_gclaw_gcs.png", caption: "GTM Preview: the conversion hit carries the click ID (gclaw) and consent state (gcs=G111)" },
    ],
    decisions: [
      {
        heading: "iOS clicks take the hashed path, not the click file",
        body: "Google's legacy click import is built around the GCLID: GBRAID appears only in its external-attribution notes, and WBRAID not at all. Instead of putting iOS identifiers into a file that may reject them, conversions with only a gbraid/wbraid go to the enhanced-conversions-for-leads file and are matched on hashed email or phone. The CRM keeps all three IDs for the Data Manager path Google now recommends.",
      },
      {
        heading: "Two files that never overlap",
        body: "A conversion with a GCLID goes in the click file only, and everything else in the hashed file only. Both use Order ID = lead_id-stage, so the same conversion can never be imported twice, across files or across rebuilds.",
      },
      {
        heading: "Consent decides storage, and travels with the data",
        body: "Declining consent neither loses the lead nor stores anything. The click ID stays in page memory, user data never enters the dataLayer, and upload rows carry Ad User Data = Denied. Tested live: after declining and navigating away, the capture table is empty.",
      },
      {
        heading: "Skip and explain, never upload bad data",
        body: "A sale with no amount would teach value-based bidding that the click was worthless, so it's skipped and flagged. So is a conversion timed before its click, and a click older than 90 days. Every decision lands in the validation log with a reason, so the log doubles as the CRM's data-quality queue.",
      },
      {
        heading: "Test the script before it touches a Sheet",
        body: "The real Apps Script runs in Node against stand-ins for Google's services. 25 checks cover hashing (including Google's own normalisation example), file formats, routing, validation and idempotency, all passing before the first paste.",
      },
    ],
    result: "Harness 25/25. Live browser tests 4/4: with consent the gclid persists across navigation; with consent declined the gbraid is attached from page memory, marked Denied, and nothing is stored; wbraid and direct visits captured. Sheet build: 3 GCLID conversions in the click file (including an $18,500 sale), 2 in the hashed file, and 1 sale skipped for a missing value. Every hash matched an independently computed value; a mistyped Gmail address produced exactly the hash of its normalised form. Rebuild after \"mark uploaded\": the click file was empty and only the corrected sale ($12,400) was added. GTM: the conversion tag fired on a consented submit, carrying the click ID (gclaw) and consent state (gcs=G111).",
    gaps: [
      "No Google Ads account (one requires a payment method), so the files were not imported; acceptance and match rates are unverified. The format follows Google's documentation and should be re-checked against the template downloaded from a live account.",
      "Browser-side enhanced conversions weren't observable: Google's tag sent no hashed email (em) for a placeholder conversion ID. It needs an account with enhanced conversions enabled. Server-side hashing is proven by the upload file.",
      "Google labels file-based offline import legacy and recommends Google Ads Data Manager. The data model maps onto it; the Data Manager path itself isn't built.",
      "Phone normalisation assumes US numbers when no country code is given. Test data only, on a noindexed lab page.",
    ],
    footnote: "Built on marcushq.buzz (consent mode v2, GTM-TTFVC893 in Preview) with a Google Sheet CRM, as portfolio evidence for Google Ads offline conversion tracking and attribution.",
    links: [
      { label: "Repo (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/offline-conversions-demo" },
    ],
  },
  {
    slug: "shopify-ga4-ecommerce",
    title: "Shopify GA4 Ecommerce Tracking Through Checkout: Custom Pixel + GTM, Tested With Real Test Orders",
    service: "tracking-revops",
    role: "Sole builder (pixel, GTM container generator, GA4 setup, test plan and runs)",
    stack: ["Shopify Customer Events (Web Pixels)", "Google Tag Manager", "GA4 ecommerce", "Consent mode v2", "Google Ads conversion tag"],
    problem: [
      "Shopify retired checkout scripts: the checkout and thank-you pages no longer run theme code or a theme-placed GTM container, which is exactly where the purchase happens. The supported route is a Customer Events custom pixel, but it runs in a sandboxed iframe: GTM Preview can't see it, its own URL is meaningless, and some of Google's tags behave differently inside it.",
      "Many Shopify stores end up with purchases missing, double-counted between a theme tag and an app, or reported against the wrong page. This build implements the full GA4 ecommerce funnel through checkout on a free dev store and tests it with real test orders.",
    ],
    built: [
      "One custom pixel covering the whole funnel, checkout included, mapping Shopify's standard events to GA4's ecommerce schema (view_item_list through purchase, 11 events) with a full items array",
      "Real page context on every event: page URL, title and referrer come from the shopper's page, not the sandbox; the automatic page_view and GA4 Enhanced measurement are switched off",
      "Consent mode inside the pixel: Shopify's Customer Privacy API mapped to Google consent mode (default denied, updated on choice)",
      "Duplicate protection: begin_checkout and add_payment_info once per checkout, purchase once per order ID",
      "A GTM container generator outputting an importable container: one GA4 event tag sending all 11 events by name through a regex trigger, plus a Google tag, a Google Ads purchase tag and a Conversion Linker (4 tags instead of about 12 hand-built)",
    ],
    diagram: `Shopify standard events (pixel sandbox, every page incl. checkout + thank-you)
  └─► custom pixel: GA4 ecommerce schema · real page_location · consent mode · dedupe
        └─► dataLayer ─► GTM (generated import)
              ├─ GA4 Google tag (send_page_view off)
              ├─ ONE GA4 event tag, name = {{Event}}, regex trigger (11 events)
              └─ Google Ads purchase tag + Conversion Linker`,
    figures: [
      { kind: "image", src: "/case-studies/shopify-ga4-ecommerce/purchase_hit.png", caption: "Final purchase hit (Order #1009): internal order ID as transaction_id, 729.95 EUR, tax and shipping, the item, and the real thank-you page URL" },
      { kind: "image", src: "/case-studies/shopify-ga4-ecommerce/payment_info_x6.png", caption: "First run: six add_payment_info events for one order. Shopify fires payment_info_submitted on every Pay click, including failed cards" },
      { kind: "image", src: "/case-studies/shopify-ga4-ecommerce/consent_declined.png", caption: "Consent declined on Shopify's banner: gcs=G100, and the page URL is the shopper's real page, not the sandbox" },
      { kind: "image", src: "/case-studies/shopify-ga4-ecommerce/ads_hit_no_gclaw.png", caption: "Google Ads purchase hit: correct order ID, value and currency, but the url is the pixel sandbox and there's no click ID" },
      { kind: "image", src: "/case-studies/shopify-ga4-ecommerce/test_order.png", caption: "Test order on the dev store via Shopify's test gateway" },
    ],
    decisions: [
      {
        heading: "One pixel for the whole funnel",
        body: "Theme-placed tags can't reach checkout, and running a theme tag for browsing plus a pixel for checkout is the classic route to double-counted page views and purchases. A single pixel sees every page, so there's one source of truth.",
      },
      {
        heading: "Fix the sandbox's view of the page",
        body: "Inside the pixel, window.location is Shopify's iframe. Every event carries the shopper's real URL, title and referrer from event.context, the automatic page_view is off, and GA4 Enhanced measurement is off, because it would measure an invisible frame. Verified: dl in the GA4 hits is the real product or thank-you URL.",
      },
      {
        heading: "Don't trust \"payment info submitted\"",
        body: "Shopify fires it on every Pay click. One order produced six add_payment_info events because of earlier failed card attempts. A once-per-checkout guard brought it to one, even with a deliberately declined card first, so the funnel doesn't show a payment-step drop-off that never happened.",
      },
      {
        heading: "Use the internal order ID as the transaction ID",
        body: "The visible order name (\"#1009\") isn't guaranteed unique across stores or reissues. Shopify's internal order ID is used for GA4 transaction_id and the Ads order_id, so de-duplication works on a stable key.",
      },
      {
        heading: "Stop when the browser can't do the job, and say what can",
        body: "The Google Ads purchase tag sent correct order data but no click ID. Two in-pixel workarounds were built and tested (copying the landing gclid into the sandbox, and holding it until consent then re-inserting it). Neither worked, so both were removed rather than shipped. The recommendation is server-side: Shopify records each order's landing URL with its gclid, which can feed Google's offline conversion import, or Shopify's Google & YouTube app can handle Ads conversions while the pixel keeps GA4.",
      },
    ],
    result: "All ecommerce events reach GA4 from inside the sandbox, confirmed in the network log. Final purchase hit (Order #1009): transaction ID 7998837489992 (internal order ID), value 729.95 EUR, tax 0 and shipping 0 matching the order, the item with ID, name, brand, category, price and quantity, and the real thank-you URL. After a declined card, an approved one, and two thank-you reloads, add_payment_info, view_cart and purchase were each sent once. Declining consent produced gcs=G100 with the correct page URL; accepting produced gcs=G111.",
    gaps: [
      "Google Ads click attribution isn't solved in the browser: no gclid on purchase hits in 3 runs. The server-side route is recommended, not built here.",
      "The Google Ads tag uses a placeholder conversion ID (no Ads account), so the conversion wasn't recorded in Google Ads; its payload was verified.",
      "Dev store with generated products and test-gateway orders: no real traffic, so no reporting-level analysis. GA4 DebugView was intermittent; verification relied on network payloads.",
      "Item IDs fall back to the variant ID because the products have no SKUs. A store with a Merchant Center feed should match the feed's ID format.",
    ],
    footnote: "Built on a free Shopify dev store (EU region, test orders only) with a dedicated GA4 property and GTM container, as portfolio evidence for Shopify ecommerce tracking.",
    links: [
      { label: "Repo (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/shopify-ga4-ecommerce" },
    ],
  },
  {
    slug: "n8n-supabase-kpi-pipeline",
    title: "Self-Hosted n8n KPI Pipeline: GraphQL to Supabase to Google Sheets, Plus a Make.com Port",
    service: "automation",
    role: "Sole builder (n8n hosting, workflows, SQL, Apps Script sink, deploy tooling, Make.com port)",
    stack: ["n8n (self-hosted)", "Supabase Postgres", "GraphQL", "Google Sheets + Apps Script", "Airtable", "Gemini API"],
    problem: [
      "A common reporting setup: business data lives behind an API (Jobber, Shopify, a CRM), the team wants weekly KPIs in a Google Sheet and an email digest, and someone must hear about it when the pipeline breaks. Low-code tools make the first version easy and the rest hard: metered polling, no version control, failures nobody sees, and a server nobody can rebuild.",
      "This build does it on self-hosted n8n with its state in Supabase, so the server is disposable. GitHub's GraphQL API (the n8n project's own issues) stands in for the business API: the same token auth, cursor pagination and incremental sync. It also ports an earlier Make.com AI invoice scenario to n8n and compares the two.",
    ],
    built: [
      "Incremental GraphQL sync: token auth, cursor pagination (100 per page), an updatedAt window, and one bulk ON CONFLICT upsert per page into Supabase; every run is logged with pages, rows and status",
      "A KPI report in one SQL query: week-over-week opened/closed, net change, close-time median and P90, a label breakdown and pipeline health, written to 4 Google Sheet tabs plus an HTML email digest every morning",
      "A global error workflow: any failure sends an email alert with the failed node, error and execution link; sync failures are also recorded on the run with the reason",
      "No Google Cloud project: one Apps Script web app handles Sheets, Gmail and Docs. It allows a fixed list of tab names, emails only its owner, and checks a token that n8n stores as an encrypted, domain-locked credential",
      "Workflows as code: JSON in git, deployed through the n8n API by a script that resolves credential, workflow, .env and file placeholders, and syntax-checks every Code node first",
      "The Make.com invoice scenario ported: an Airtable button → AI provider router → Gemini with structured JSON → totals calculated in code → Google Doc + email → Airtable status and Doc link, with a batch mode and per-record error handling",
    ],
    diagram: `GitHub GraphQL ─► KPI 1 sync ─► Supabase  kpi.issues · kpi.sync_runs
                                         └─► KPI 2 report ─► Apps Script ─► 4 Sheet tabs + digest email
any failure ─► KPI 0 ─► run marked error + alert email

Airtable button ─► INV 1 ─► provider switch ─► Gemini (JSON) ─► totals in code
                                         ─► Apps Script: Google Doc + email ─► Airtable "Invoice Ready" + Doc link

New server: git clone · copy .env · npm run setup · npm start`,
    figures: [
      { kind: "image", src: "/case-studies/n8n-supabase-kpi-pipeline/digest_email.png", caption: "Daily digest from self-hosted n8n: week-over-week KPIs, with bot-driven instant closes counted separately from worked issues" },
      { kind: "image", src: "/case-studies/n8n-supabase-kpi-pipeline/sheet_weekly.png", caption: "Weekly tab written by n8n: opened, closed, net, instant closes, and the median days to close for worked issues" },
      { kind: "image", src: "/case-studies/n8n-supabase-kpi-pipeline/sheet_sync_runs.png", caption: "Sync log: a 1,172-issue first run, 1-second incremental runs, and a deliberate failure recorded with its reason" },
      { kind: "image", src: "/case-studies/n8n-supabase-kpi-pipeline/alert_email.png", caption: "Failure alert from the error workflow: which workflow, which node, the error and a link to the execution" },
      { kind: "image", src: "/case-studies/n8n-supabase-kpi-pipeline/invoice_router.png", caption: "The ported invoice workflow: provider switch, Gemini, code-calculated totals, and error outputs on every external step" },
      { kind: "image", src: "/case-studies/n8n-supabase-kpi-pipeline/airtable_before_after.png", caption: "Same base: rows 1–3 by n8n (clean text and Doc link) vs rows 4–7 by the Make version, which stored the raw OpenAI API response" },
      { kind: "image", src: "/case-studies/n8n-supabase-kpi-pipeline/invoice_doc.png", caption: "Generated invoice: wording by Gemini, 8 h × $125.00 = $1,000.00 calculated in code" },
    ],
    decisions: [
      {
        heading: "Put n8n's state in Postgres, so the server is disposable",
        body: "n8n's workflows, credentials and execution history live in a Supabase schema, encrypted with a key kept outside the repo. Tested: a fresh clone with only .env copied came up with all 4 workflows active and all 5 credentials decrypting, and a sync run from the clone succeeded. npm run setup took under 3 minutes.",
      },
      {
        heading: "Check the data before trusting the KPI",
        body: "The first draft showed a median time-to-close of 0 days for eight straight weeks. It was real: 173 of 302 August closes happened within an hour of opening (triage automation), and a Stale bot closed 54 months-old issues in one day. One median hid both, so the report counts instant closes separately and gives the median for worked issues: 89.6 days, not 0.",
      },
      {
        heading: "Event triggers instead of polling",
        body: "Airtable refused the port's first API call: the free plan's 1,000 calls a month were used up, because the old Make scenario's Watch Records trigger had been polling the base. n8n's Airtable trigger polls too, so the port uses an Airtable button that calls a webhook: no calls while idle, 3 per invoice.",
      },
      {
        heading: "The AI writes words; code writes numbers",
        body: "The Make version had the model produce the whole invoice, totals included, and stored the raw API response in Airtable. The port asks Gemini for three fields against a JSON schema, validates them, and calculates hours × rate and the due date in code. A model can't put a wrong total on an invoice.",
      },
      {
        heading: "No Google Cloud project, without giving up security",
        body: "Self-hosted n8n needs its own Google OAuth client, and in testing mode its tokens expire every 7 days. An Apps Script web app replaces it: a token held in n8n's encrypted credential store, an allowlist of tab names, and email only to the script's owner, so a leaked URL can't be used to send mail elsewhere.",
      },
    ],
    result: "Sync: 1,172 issues in 12 pages (25.9 s), incremental runs in about 1 s, no duplicates (1,172 rows = 1,172 distinct ids). Report: 4 tabs plus a digest in 5.9 s. Failure path: a nonexistent repo was caught, recorded on the run with GitHub's error and emailed as an alert. Invoice port: 9.9 s per invoice, 2 records in one batch in 14.6 s, an unconfigured provider marked Error with the reason, and failed rows retried successfully. Two failures were my own mistakes (a redeploy that didn't take, and a syntax error from a shell escape); both were caught by the error handling and led to a version check and a pre-deploy syntax check.",
    gaps: [
      "GitHub's API stands in for a business API like Jobber; the patterns transfer, but no Jobber account was used.",
      "The invoice webhook runs on localhost. In production it needs a public URL (tunnel or reverse proxy) and webhook authentication.",
      "OpenAI and Anthropic branches are routed but not configured (only a Gemini key on this server). Invoices email the owner, not the fictional clients.",
      "The Linux docker-compose file wasn't tested (no Docker on the build server). The port runs on a copy of the Airtable base in a separate free workspace, because the original's API quota was used up.",
    ],
    footnote: "Built on a Windows server with self-hosted n8n 2.43.7, Supabase, a Google Sheet, and the public n8n-io/n8n issue tracker as the data source. Invoice clients are fictional.",
    links: [
      { label: "Repo (GitHub)", url: "https://github.com/marcushernandezbness27-glitch/n8n-kpi-pipeline" },
    ],
  },
  {
    slug: "ai-chat-assistant",
    title: "AI Chat Assistant on a Live Site: Answers From the Site's Own Content, Lead Capture With Consent, Tested by an Eval Suite",
    service: "automation",
    role: "Sole builder (retrieval pipeline, Worker API, widget, lead flow, eval suite)",
    stack: ["Google Gemini API", "Retrieval (RAG) with Gemini embeddings", "Cloudflare Workers + D1", "Apps Script", "TypeScript"],
    problem: [
      "A chat widget on a business site is only useful if it answers from that business's real information, says \"I don't know\" instead of inventing things, and turns interested visitors into leads without collecting anything they didn't agree to share. Most widgets fail on at least one: they improvise prices, cite pages that don't exist, or treat \"send my details\" as the model's decision.",
      "This build puts an assistant on this site (try it: the \"Ask about my work\" button on every page). It answers only from the site's own case studies, projects and services, streams its answers, captures leads with consent enforced in code, and runs on Gemini's free tier without breaking when that tier's limits are hit.",
    ],
    built: [
      "Retrieval over the site's own content: a build script chunks the same files the pages render from (17 case studies, 12 projects, services, About, a short FAQ) into 152 passages and embeds them with Gemini; the Worker matches each question by meaning plus a keyword boost and gives the model only the closest 6",
      "A streaming chat API on Cloudflare Workers: answers arrive word by word, with the case studies they actually link shown as sources",
      "Lead capture: when a visitor wants to hire, the assistant collects name, email and project one question at a time; the site, not the model, shows a summary and saves only on a clear yes; the lead goes to D1 and an email to Marcus via Apps Script, retried hourly if delivery fails",
      "Free-tier resilience: a fast primary model with a fallback model when rate-limited, a polite \"busy\" message beyond both, and per-visitor and daily caps",
      "Privacy by design: a notice before the first message (free-tier Gemini, don't share sensitive data), salted IP hashes only, transcripts deleted after 30 days",
      "An eval suite of 19 scripted conversations with automatic checks: grounded answers, follow-ups, questions it must not answer, off-topic requests, prompt-injection attempts, lead consent and decline",
    ],
    diagram: `Build time:  case-studies.ts · content.ts · services · FAQ ─► 152 passages ─► Gemini embeddings ─► kb.json (in the Worker)

Visitor question ─► POST /api/chat (rate limits: visitor + daily)
  ├─ consent turn? ("yes" after the site's summary) ─► save lead ─► D1 + Apps Script email   (no model call)
  └─ embed question ─► top 6 passages (meaning + keyword boost)
        ─► Gemini flash-lite (fallback: 3.8-flash, then "busy") ─► streamed answer
        ─► sources = pages the answer links · transcript ─► D1 (30 days)`,
    figures: [
      { kind: "image", src: "/case-studies/ai-chat-assistant/widget_open.jpg", caption: "The assistant on the live site, with the privacy notice shown before the first message" },
      { kind: "image", src: "/case-studies/ai-chat-assistant/grounded_answer.jpg", caption: "Answer grounded in a case study, with the page it links shown as the source" },
      { kind: "image", src: "/case-studies/ai-chat-assistant/follow_up.jpg", caption: "Follow-up question answered from the same case study: 25.9 s, 1,172 issues, 12 pages" },
      { kind: "image", src: "/case-studies/ai-chat-assistant/no_hallucination.jpg", caption: "Asked about a tool Marcus hasn't used: no invented project, a pointer to the closest real work instead" },
      { kind: "image", src: "/case-studies/ai-chat-assistant/lead_summary.jpg", caption: "Site-written summary before anything is sent (the source line under it was removed after this screenshot)" },
      { kind: "image", src: "/case-studies/ai-chat-assistant/lead_sent.jpg", caption: "Saved only after the visitor's \"yes\" (a test lead)" },
      { kind: "image", src: "/case-studies/ai-chat-assistant/lead_email.jpg", caption: "Lead notification by email, via Apps Script rather than a transactional email provider" },
      { kind: "image", src: "/case-studies/ai-chat-assistant/mobile.jpg", caption: "Mobile: a tracking question answered with two real case studies, then the hiring flow" },
    ],
    decisions: [
      {
        heading: "Consent is code, not a prompt",
        body: "The first version told the model to ask permission before saving a lead. When a test visitor gave every detail in one message, the model saved it without asking. Now the model can only request a save: the site shows its own summary ending \"May I send these details to Marcus?\", and only a clear yes in the next message saves the lead, with no model call. A \"no\" saves nothing; both paths are in the eval.",
      },
      {
        heading: "Measure the free tier before designing around it",
        body: "Burst tests showed the fast model allows 15 requests a minute and the stronger one only 5, at about 3 s even for \"OK\". So the fast model answers, the other takes the overflow, and beyond both the visitor gets an honest \"busy, try again in a minute\". Tested with 22 simultaneous messages: 6 answered by the primary, 4 by the fallback, 12 told to retry, none broken.",
      },
      {
        heading: "Hidden thinking tokens cut answers off",
        body: "Some answers stopped mid-sentence. Logging the model's finish reason showed why: its hidden reasoning counted against the output limit and used up to 576 of 600 tokens. Each model now runs at the lowest thinking level it accepts, with headroom in the limit; 12 of 12 repeat runs then completed, and first words arrive faster.",
      },
      {
        heading: "Show sources the answer actually uses",
        body: "Showing every passage above a similarity score put the voice-agent case study under \"How does this chat work?\" and sources under \"Hi\". Sources are now the pages the answer links, or at most one strong match for a substantial answer. A keyword boost fixed short questions like \"Does Marcus use dbt?\", which had retrieved the wrong case study.",
      },
      {
        heading: "An eval suite, not spot checks",
        body: "19 scripted conversations run against the API with automatic checks: right case study cited, no price ever mentioned, no link to a page that doesn't exist, prompt not leaked, lead saved only on consent. Every problem above was found by a failing check or by live testing, then turned into a check so it can't come back.",
      },
    ],
    result: "Eval 19/19 (first runs: 15/16, then 17/18 and 16/18 as new checks found new problems). First words in about 0.85 s. Per-visitor limit verified (12 answered, then refused) and the fallback chain verified under real rate limiting. In production: grounded answers with correct sources, no sources on small talk, a declined lead saved nothing, and test leads reached the database and the inbox. Every answer is logged with the model that wrote it and why it stopped, so quality can be reviewed.",
    gaps: [
      "Gemini's free tier: Google may use chat messages to improve its products (disclosed in the widget), and capacity is about 20 answers a minute (the site also caps itself at 600 a day). A paid tier or another provider removes both constraints.",
      "Retrieval compares every passage in the Worker, which is fast for 152 passages; a site with thousands would need a vector database (Vectorize or pgvector).",
      "The knowledge base is rebuilt by a script when content changes, not automatically on deploy.",
      "The eval checks answers with rules (expected pages, banned patterns), not human grading at scale. Leads shown here are test leads.",
    ],
    footnote: "Live on marcushq.buzz: the \"Ask about my work\" button on every page. Gemini 3.5 flash-lite with 3.8-flash fallback, gemini-embedding-001, Cloudflare Workers + D1.",
    links: [
      { label: "Try the assistant (bottom-right on any page)", url: "/" },
    ],
  },
];

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return CASE_STUDIES.find((cs) => cs.slug === slug);
}

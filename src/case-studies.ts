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
];

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return CASE_STUDIES.find((cs) => cs.slug === slug);
}

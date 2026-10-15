// Real portfolio content — sourced from the GitHub profile README and case
// studies. HARD RULE: nothing here may be fabricated. The GitHub topic sync
// (projects_git) supersedes this list once repos are flagged; this is the
// launch fallback so the Work index is never empty.

export const GITHUB_BASE = "https://github.com/marcushernandezbness27-glitch";

// Temporarily hides the contact page, nav link, hero CTA, footer link, and
// bottom CTA banner (Marcus will relaunch with a new version). Flip to true
// to restore everything at once.
export const CONTACT_ENABLED = false;

export type Project = {
  slug: string;
  name: string;
  blurb: string;
  chips: string[];
  repo: string;
  live?: { label: string; url: string }[];
  featured?: boolean;
};

export const PROJECTS: Project[] = [
  {
    slug: "stellapura-payroll",
    name: "stellapura-payroll",
    blurb:
      "Real-money weekly commission payroll running entirely on Cloudflare's edge (Workers + D1 + Durable Objects). CAS-based double-disbursement prevention, automatic cancellation clawbacks via change-detection diff, declarative rate-table engine, BigQuery analytics via Workload Identity Federation.",
    chips: ["TypeScript", "Cloudflare Workers", "D1", "Hono", "Durable Objects", "BigQuery"],
    repo: `${GITHUB_BASE}/stellapura-payroll-public`,
    live: [
      { label: "Live demo", url: "https://stellapura-edge.alexneborachkoupwork.workers.dev" },
      { label: "Analytics dashboard", url: "https://datastudio.google.com/reporting/cfc1fd44-2fdf-43f2-8835-16e3c758b88d/page/L101F" },
    ],
    featured: true,
  },
  {
    slug: "gtm-conversion-tracking",
    name: "gtm-conversion-tracking",
    blurb:
      "Three-project conversion tracking portfolio: GTM + GA4 on a live Workers site; Meta Pixel + server-side Conversions API deduplicated via shared event_id with double opt-in as two distinct Meta events; Google Ads Conversion Linker + conversion tag verified in Tag Assistant. All on real production sites.",
    chips: ["Google Tag Manager", "Meta CAPI", "Google Ads", "GA4", "Cloudflare Workers"],
    repo: `${GITHUB_BASE}/gtm-conversion-tracking`,
    live: [{ label: "Live site", url: "https://www.stylists.space" }],
    featured: true,
  },
  {
    slug: "salon-freedom-pipeline",
    name: "salon-freedom-pipeline",
    blurb:
      "Multi-source social + survey data pipeline feeding a GPT-4.1-mini analysis stage that clusters pain points, scores buying signals, and generates ranked offer concepts as a DOCX report. Includes two production bug writeups.",
    chips: ["Python", "Meta Graph API", "Mailchimp", "OpenAI", "pandas", "pytest"],
    repo: `${GITHUB_BASE}/salon-freedom-pipeline`,
    featured: true,
  },
  {
    slug: "powerbi-dashboards",
    name: "powerbi-dashboards",
    blurb:
      "Three operational BI dashboards: restaurant ops (covers, COGS%, labor%), marketing funnel (CAC, MRR, win rate), and a live BigQuery-connected payroll analytics dashboard.",
    chips: ["Power BI", "DAX", "Power Query", "BigQuery", "Looker Studio"],
    repo: `${GITHUB_BASE}/powerbi-dashboards-public`,
  },
  {
    slug: "make-invoice-automation",
    name: "make-invoice-automation",
    blurb:
      "Airtable-triggered invoice automation: AI-drafted invoice content, formatted Google Doc, emailed to client, status written back — zero manual steps from new record to delivered invoice.",
    chips: ["Make.com", "Airtable", "OpenAI API", "Google Docs API", "Gmail API"],
    repo: `${GITHUB_BASE}/make-invoice-automation`,
    live: [{ label: "View scenario", url: "https://us2.make.com/public/shared-scenario/5F6FR14Ou8m/integration-airtable" }],
  },
  {
    slug: "ghl-webinar-funnel",
    name: "ghl-webinar-funnel",
    blurb:
      "End-to-end webinar funnel in GoHighLevel: 3-step registration flow, automated confirmation + reminder sequence (email + SMS), post-webinar attended/no-show split via tag-based branching, dynamic custom values for zero-edit reuse.",
    chips: ["GoHighLevel", "Workflow Automation", "Email", "SMS", "Funnel Builder"],
    repo: `${GITHUB_BASE}/ghl-webinar-funnel`,
  },
  {
    slug: "excel-sheets-demo",
    name: "excel-sheets-demo",
    blurb:
      "Sales performance workbook: Power Query data model with calculated Revenue/Gross Profit/Margin columns, 4 pivot tables, and an executive dashboard with KPI row and conditional formatting — no BI tool required.",
    chips: ["Microsoft Excel", "Power Query", "Pivot Tables"],
    repo: `${GITHUB_BASE}/excel-sheets-demo`,
  },
  {
    slug: "sheets-crm-demo",
    name: "sheets-crm-demo",
    blurb:
      "Lightweight sales CRM in Google Sheets: enforced stage dropdown, Apps Script auto-timestamps, custom menu for one-click deal close, refreshable dashboard with win rate and pipeline value by stage.",
    chips: ["Google Sheets", "Apps Script", "Data Validation"],
    repo: `${GITHUB_BASE}/sheets-crm-demo`,
  },
  {
    slug: "retell-ghl-integration",
    name: "retell-ghl-integration",
    blurb:
      "Voice AI agent (Retell) wired to a GoHighLevel calendar via a Cloudflare Worker: checks real availability, books appointments. Availability-checking verified live against the real GHL API; booking (a write operation) is unit-tested and pending a valid token.",
    chips: ["Retell AI", "Cloudflare Workers", "GoHighLevel", "Vitest"],
    repo: `${GITHUB_BASE}/retell-ghl-integration`,
  },
  {
    slug: "airtable-freelance-ops",
    name: "airtable-freelance-ops",
    blurb:
      "Linked Airtable base (Clients→Projects→Tasks/Invoices) with a two-hop chained rollup, chained lookup, 3 native automations, a 4-group Interface dashboard, and a live-updating composite task-priority score.",
    chips: ["Airtable", "Automations", "Interface Designer"],
    repo: `${GITHUB_BASE}/airtable-freelance-ops`,
  },
  {
    slug: "dbt-stellapura-warehouse",
    name: "dbt-stellapura-warehouse",
    blurb:
      "dbt warehouse layer on real production BigQuery data from the Stellapura payroll Worker — staging/mart models, a real duplicate-write bug found and fixed on the first live run, and keyless CI via Workload Identity Federation with an auto-published docs site.",
    chips: ["dbt Core", "BigQuery", "GitHub Actions", "Workload Identity Federation"],
    repo: `${GITHUB_BASE}/dbt-stellapura-warehouse`,
    live: [{ label: "Live docs site", url: "https://marcushernandezbness27-glitch.github.io/dbt-stellapura-warehouse/" }],
  },
  {
    slug: "spa-tracking-demo",
    name: "spa-tracking-demo",
    blurb:
      "Client-side-routed demo site showing why GTM's All Pages trigger misses SPA navigation, fixed with a History Change trigger + built-in Page Path/URL variables. Includes a HIPAA-conscious analytics reference framework — explicit that GA4 isn't BAA-covered.",
    chips: ["Vanilla JS", "Google Tag Manager", "GA4", "History API"],
    repo: `${GITHUB_BASE}/spa-tracking-demo`,
    live: [{ label: "Live demo", url: "https://spa-tracking-demo.marcushernandezbness27.workers.dev" }],
  },
];

export const CURRENTLY_BUILDING = [
  {
    name: "This site",
    blurb:
      "Self-instrumented brand HQ: live edge metrics, GitHub-as-CMS, tiered client portal. You're looking at the work in progress.",
  },
];

// Hero A/B variants — decided 2026-07-14. Assignment mechanism lands in the
// CRO phase; until then variant A renders for everyone.
export const HERO_VARIANTS = {
  a: {
    headline: "I build the systems businesses run on.",
    sub: "Data pipelines, BI dashboards, AI-powered automation, and conversion tracking — engineered end to end.",
  },
  b: {
    headline: "From raw data to revenue.",
    sub: "I engineer the full path: ETL pipelines, BI dashboards, workflow automation, and conversion tracking.",
  },
} as const;

export const ABOUT_STORY = [
  "I build automation and data systems — ETL pipelines, commission engines, AI-assisted workflows, and conversion tracking infrastructure — for businesses that have outgrown spreadsheets and manual processes.",
  "My background is in sales operations, which means I understand the problem before the code: what a broken commission run costs at the end of the month, why a CRM sync that silently drops cancellations is worse than one that fails loudly, and what a non-technical stakeholder actually needs from a dashboard. I moved to the engineering side because I kept being the person who knew what to build but had to ask someone else to build it.",
];

export const PLATFORMS = [
  { label: "GitHub", url: GITHUB_BASE },
  // Upwork/Mercor/LinkedIn profile URLs to be added by Marcus — link only,
  // never reproduce platform stats here.
];

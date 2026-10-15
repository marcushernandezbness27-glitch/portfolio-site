import { CURRENTLY_BUILDING, HERO_VARIANTS, ABOUT_STORY, PLATFORMS, CONTACT_ENABLED, type Project } from "../content";

export type Stats = { active: number; today: number; total: number; leads: number };

export type ServiceArea = {
  slug: string;
  title: string;
  blurb: string;
  status: string;
};

// Symbolic figure per service area — same geometric language as the repo
// thumbnails and page motifs. Stroke-based, colored per pillar.
export function ServiceIcon({ slug }: { slug: string }) {
  const icons: Record<string, { color: string; svg: any }> = {
    "data-engineering": {
      color: "var(--accent)",
      svg: (
        <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <ellipse cx="20" cy="14" rx="12" ry="5" />
          <path d="M8 14v12c0 2.8 5.4 5 12 5s12-2.2 12-5V14" />
          <path d="M8 20c0 2.8 5.4 5 12 5s12-2.2 12-5" />
          <path d="M38 32h10M48 32l-4-4M48 32l-4 4" />
          <circle cx="56" cy="32" r="3.5" />
        </g>
      ),
    },
    "bi-dashboards": {
      color: "var(--cyan)",
      svg: (
        <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <rect x="8" y="10" width="48" height="36" rx="4" />
          <path d="M17 38V28M27 38V20M37 38V25M47 38V16" />
          <path d="M17 24l10-6 10 4 10-8" stroke-dasharray="2 3" />
        </g>
      ),
    },
    "automation": {
      color: "var(--warn)",
      svg: (
        <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <circle cx="24" cy="28" r="9" />
          <circle cx="24" cy="28" r="3" />
          <path d="M24 15v-4M24 45v-4M37 28h4M7 28h4M33.2 18.8l2.8-2.8M12 40l2.8-2.8M33.2 37.2l2.8 2.8M12 16l2.8 2.8" />
          <path d="M41 28h8M49 28l-3-3M49 28l-3 3" />
          <rect x="52" y="23" width="10" height="10" rx="2" />
        </g>
      ),
    },
    "tracking-revops": {
      color: "var(--accent)",
      svg: (
        <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <circle cx="30" cy="28" r="18" />
          <circle cx="30" cy="28" r="11" />
          <circle cx="30" cy="28" r="4" fill="currentColor" stroke="none" />
          <path d="M30 4v8M30 44v8M6 28h8M46 28h8" />
        </g>
      ),
    },
    "voice-ai": {
      color: "var(--violet)",
      svg: (
        <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <path d="M10 28v0M18 22v12M26 16v24M34 20v16M42 24v8M50 21v14M58 26v4" />
          <path d="M10 26v4" />
        </g>
      ),
    },
    // --- per-case-study figures (fallback: the service icon) ---
    "cs-ga4": {
      color: "var(--accent)",
      svg: (
        <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <path d="M8 44l12-12 9 7 14-16 11 8" />
          <circle cx="20" cy="32" r="3" /><circle cx="29" cy="39" r="3" /><circle cx="43" cy="23" r="3" />
          <path d="M40 8h14l4 5-4 5H40z" />
        </g>
      ),
    },
    "cs-capi": {
      color: "var(--cyan)",
      svg: (
        <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <circle cx="22" cy="24" r="11" />
          <circle cx="36" cy="24" r="11" />
          <path d="M29 40v6M29 46l-4-4M29 46l4-4" />
          <path d="M29 46h0" />
        </g>
      ),
    },
    "cs-gads": {
      color: "var(--warn)",
      svg: (
        <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <path d="M22 34l-6 6a7 7 0 01-10-10l8-8a7 7 0 0110 0" />
          <path d="M30 22l6-6a7 7 0 0110 10l-8 8a7 7 0 01-10 0" />
          <circle cx="52" cy="44" r="8" />
          <circle cx="52" cy="44" r="2.5" fill="currentColor" stroke="none" />
        </g>
      ),
    },
    "cs-consent": {
      color: "var(--accent)",
      svg: (
        <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M32 6l18 7v13c0 12-8 20-18 24-10-4-18-12-18-24V13z" />
          <path d="M24 28l6 6 11-12" />
        </g>
      ),
    },
    "cs-excel": {
      color: "var(--cyan)",
      svg: (
        <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <rect x="8" y="8" width="48" height="40" rx="3" />
          <path d="M8 20h48M8 32h48M24 8v40M40 8v40" />
          <rect x="40" y="20" width="16" height="12" fill="currentColor" opacity="0.25" stroke="none" />
        </g>
      ),
    },
    "cs-sheets": {
      color: "var(--accent)",
      svg: (
        <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <rect x="6" y="10" width="14" height="36" rx="3" />
          <rect x="25" y="10" width="14" height="36" rx="3" />
          <rect x="44" y="10" width="14" height="36" rx="3" />
          <path d="M9 18h8M9 26h8M28 18h8M47 18h8" />
          <path d="M47 30l3 3 6-7" />
        </g>
      ),
    },
    "cs-airtable": {
      color: "var(--warn)",
      svg: (
        <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M32 8l24 10-24 10L8 18z" />
          <path d="M8 18v20l24 10V28" />
          <path d="M56 18v20L32 48" />
        </g>
      ),
    },
    "cs-dbt": {
      color: "var(--accent)",
      svg: (
        <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <rect x="8" y="8" width="16" height="16" rx="3" />
          <rect x="24" y="32" width="16" height="16" rx="3" />
          <rect x="40" y="8" width="16" height="16" rx="3" />
          <path d="M16 24v8M32 24v8M48 24v8" />
          <path d="M16 32h16M32 16h16" />
        </g>
      ),
    },
  };
  const icon = icons[slug];
  if (!icon) return null;
  return (
    <div class="svc-icon" style={`color:${icon.color}`}>
      <svg viewBox="0 0 64 56" width="56" height="49" aria-hidden="true">{icon.svg}</svg>
    </div>
  );
}

function MetricsStrip({ stats }: { stats: Stats }) {
  return (
    <>
      <div class="metrics-strip">
        <div class="metric">
          <div class="value" id="live-count-strip">{stats.active}</div>
          <div class="label">on site right now</div>
        </div>
        <div class="metric">
          <div class="value">{stats.today.toLocaleString()}</div>
          <div class="label">page views today</div>
        </div>
        <div class="metric">
          <div class="value">{stats.total.toLocaleString()}</div>
          <div class="label">page views all-time</div>
        </div>
        <div class="metric">
          <div class="value">{stats.leads.toLocaleString()}</div>
          <div class="label">confirmed leads</div>
        </div>
      </div>
      <p class="metrics-note">
        ▲ live from this site's own edge instrumentation — no third-party analytics
        needed. <a href="/colophon">How this works →</a>
      </p>
    </>
  );
}

// Branded thumbnails served from our own edge assets (public/thumbs/) —
// GitHub's opengraph endpoint is rate-limited (~100 req/window) and breaks
// under real traffic, so it's only the fallback for repos without a local
// thumbnail (e.g. future repos synced via topic before a thumb is made).
const LOCAL_THUMBS = new Set([
  "stellapura-payroll-public", "gtm-conversion-tracking", "salon-freedom-pipeline",
  "powerbi-dashboards-public", "make-invoice-automation", "ghl-webinar-funnel",
  "excel-sheets-demo", "sheets-crm-demo",
]);

function repoThumb(p: Project): string | null {
  if (LOCAL_THUMBS.has(p.name)) return `/thumbs/${p.name}.png`;
  const m = p.repo.match(/github\.com\/([^/]+)\/([^/]+)/);
  return m ? `https://opengraph.githubassets.com/1/${m[1]}/${m[2]}` : null;
}

function ProjectCard({ p }: { p: Project }) {
  const og = repoThumb(p);
  return (
    <article class="card reveal">
      {og ? (
        <a href={p.repo} class="card-thumb">
          <img src={og} alt={`${p.name} preview`} loading="lazy" />
        </a>
      ) : null}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem">
        <h3><a href={p.repo}>{p.name}</a></h3>
        {p.featured ? <span class="badge-featured">featured</span> : null}
      </div>
      <p>{p.blurb}</p>
      <div class="chips">
        {p.chips.map((c) => <span class="chip">{c}</span>)}
      </div>
      <div class="links">
        <a href={p.repo}>GitHub →</a>
        {(p.live ?? []).map((l) => <a href={l.url}>{l.label} →</a>)}
      </div>
    </article>
  );
}

export function HomePage(props: { stats: Stats; featured: Project[]; areas: ServiceArea[] }) {
  const hero = HERO_VARIANTS.a; // variant B activates with the CRO phase
  return (
    <>
      <section class="hero">
        <div class="wrap">
          <h1>{hero.headline}<span class="cursor"></span></h1>
          <p class="sub">{hero.sub}</p>
          <div class="cta-row">
            {CONTACT_ENABLED ? <a class="btn primary" href="/contact">Book an intro call</a> : null}
            <a class={CONTACT_ENABLED ? "btn" : "btn primary"} href="/work">See the work</a>
          </div>
        </div>
      </section>
      <div class="wrap">
        <MetricsStrip stats={props.stats} />
      </div>
      <section class="section">
        <div class="wrap">
          <h2>What I build</h2>
          <div class="grid cols-2">
            {props.areas.map((a) => (
              <article class="card reveal">
                <ServiceIcon slug={a.slug} />
                <h3><a href={`/services#${a.slug}`}>{a.title}</a></h3>
                <p>{a.blurb}</p>
                {a.status === "building" ? (
                  <div class="chips"><span class="chip building">currently building</span></div>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      </section>
      <section class="section">
        <div class="wrap">
          <h2>How working with me looks</h2>
          <div class="grid cols-3">
            <article class="card reveal">
              <div class="step-num">01</div>
              <h3>Intro call</h3>
              <p>You describe the problem; I ask the operational questions a sales-ops background trains you to ask. If I'm not the right fit, I say so on this call — not after a paid discovery phase.</p>
            </article>
            <article class="card reveal">
              <div class="step-num">02</div>
              <h3>Scoped proposal</h3>
              <p>A written scope with milestones, what's included, what's explicitly not, and honest flags on anything I haven't done before. No padded estimates.</p>
            </article>
            <article class="card reveal">
              <div class="step-num">03</div>
              <h3>Build → documented handoff</h3>
              <p>Progress updates as things ship, not weekly status theater. Delivery includes documentation and a walkthrough — you own the system, not a dependency on me.</p>
            </article>
          </div>
        </div>
      </section>
      <section class="section">
        <div class="wrap">
          <h2>Featured work</h2>
          <div class="grid cols-3">
            {props.featured.map((p) => <ProjectCard p={p} />)}
          </div>
          <p style="margin-top:1.5rem"><a href="/work">All projects →</a></p>
        </div>
      </section>
    </>
  );
}

export type CaseStudyRef = { slug: string; title: string; stack: string[]; service: string; icon?: string };

export function WorkPage(props: { projects: Project[]; caseStudies: CaseStudyRef[] }) {
  return (
    <section class="section" style="border-top:none">
      <div class="wrap">
        <h2 class="section-title">Case studies</h2>
        <p style="max-width:40rem;color:var(--text-dim);margin-bottom:2rem">
          Long-form writeups: the problem, the architecture, the implementation
          decisions — and an "honest gaps" section in every single one.
        </p>
        <div class="grid cols-2" style="margin-bottom:3rem">
          {props.caseStudies.map((cs) => (
            <article class="card reveal">
              <ServiceIcon slug={cs.icon ?? cs.service} />
              <h3 style="font-size:1.125rem"><a href={`/work/${cs.slug}`}>{cs.title}</a></h3>
              <div class="chips">
                {cs.stack.slice(0, 4).map((s) => <span class="chip">{s}</span>)}
              </div>
              <div class="links"><a href={`/work/${cs.slug}`}>Read case study →</a></div>
            </article>
          ))}
        </div>
        <h2 class="section-title">Repositories</h2>
        <p style="max-width:40rem;color:var(--text-dim);margin-bottom:2rem">
          Real projects with real links — repos, live sites, shared scenarios.
          This index syncs automatically from GitHub: repos tagged{" "}
          <code style="font-family:var(--mono)">portfolio</code> appear here on
          their own.
        </p>
        <div class="grid cols-2">
          {props.projects.map((p) => <ProjectCard p={p} />)}
        </div>
        <h2 class="section-title" style="margin-top:3rem">Currently building</h2>
        <div class="grid cols-2">
          {CURRENTLY_BUILDING.map((b) => (
            <article class="card">
              <h3>{b.name}</h3>
              <p>{b.blurb}</p>
              <div class="chips"><span class="chip building">in progress — not yet shipped</span></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ServicesPage(props: { areas: ServiceArea[]; projects: Project[] }) {
  // Map each service area to supporting evidence from real projects.
  const evidence: Record<string, string[]> = {
    "data-engineering": ["stellapura-payroll", "salon-freedom-pipeline", "dbt-stellapura-warehouse"],
    "bi-dashboards": ["powerbi-dashboards", "excel-sheets-demo", "sheets-crm-demo"],
    "automation": ["make-invoice-automation", "ghl-webinar-funnel", "salon-freedom-pipeline", "airtable-freelance-ops"],
    "tracking-revops": ["gtm-conversion-tracking"],
    "voice-ai": ["retell-ghl-integration"],
  };
  const bySlug = new Map(props.projects.map((p) => [p.slug, p]));
  return (
    <section class="section" style="border-top:none">
      <div class="wrap">
        <h2 class="section-title">Services</h2>
        <div class="grid" style="gap:2rem">
          {props.areas.map((a) => {
            const links = (evidence[a.slug] ?? [])
              .map((slug) => bySlug.get(slug))
              .filter((p): p is Project => !!p);
            return (
              <article class="card" id={a.slug}>
                <ServiceIcon slug={a.slug} />
                <h3>{a.title}</h3>
                <p>{a.blurb}</p>
                {links.length > 0 ? (
                  <div class="links">
                    {links.map((p) => <a href={p.repo}>{p.name} →</a>)}
                  </div>
                ) : a.status === "building" ? (
                  <div class="chips"><span class="chip building">currently building — no shipped evidence yet</span></div>
                ) : null}
                {a.status === "building" && links.length > 0 ? (
                  <div class="chips"><span class="chip building">code complete, unit-tested — live verification pending</span></div>
                ) : null}
              </article>
            );
          })}
        </div>
        <div class="callout" style="margin-top:2.5rem">
          <div class="callout-title">Honest scope</div>
          <p style="color:var(--text-dim)">
            I show evidence for everything I claim. Where a tool or platform
            isn't in my portfolio yet, I say so up front — the case studies on
            each project include an "honest gaps" section for exactly that
            reason.
          </p>
        </div>
      </div>
    </section>
  );
}

export function AboutPage() {
  return (
    <section class="section prose" style="border-top:none">
      <div class="wrap">
        <h1>About</h1>
        {ABOUT_STORY.map((p) => <p>{p}</p>)}
        <h2>Where else to find me</h2>
        <p>
          This site is the hub; platform profiles are spokes.{" "}
          {PLATFORMS.map((pl, i) => (
            <>
              <a href={pl.url}>{pl.label}</a>
              {i < PLATFORMS.length - 1 ? " · " : ""}
            </>
          ))}
        </p>
      </div>
    </section>
  );
}

export function ContactPage(props: { sent?: boolean; error?: string }) {
  return (
    <section class="section" style="border-top:none">
      <div class="wrap">
        <h2 class="section-title">Book an intro call</h2>
        {props.sent ? (
          <div class="notice ok">
            <strong>Check your inbox.</strong> I've sent a confirmation link —
            click it to confirm your email and I'll get back to you with next
            steps. (This is a real double opt-in flow; unconfirmed submissions
            aren't counted.)
          </div>
        ) : (
          <>
            {props.error ? <div class="notice" style="margin-bottom:1rem">{props.error}</div> : null}
            <form class="form" method="post" action="/contact">
              <label>Name<input name="name" required maxlength={120} /></label>
              <label>Email<input name="email" type="email" required maxlength={200} /></label>
              <label>Company<input name="company" maxlength={200} /></label>
              <label>What do you need built?
                <textarea name="need" rows={4} maxlength={2000}></textarea>
              </label>
              <label>Budget band
                <select name="budget_band">
                  <option value="">Prefer not to say</option>
                  <option>Under $1k</option>
                  <option>$1k–5k</option>
                  <option>$5k–15k</option>
                  <option>$15k+</option>
                  <option>Retainer / ongoing</option>
                </select>
              </label>
              <button class="btn primary" type="submit">Send</button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}

const FAQ: [string, string][] = [
  ["What do you actually build?",
   "Four things: data pipelines/ETL, BI dashboards (Power BI, Looker Studio, Excel/Sheets), workflow and AI automation (Make.com, GHL, Apps Script), and conversion tracking (GTM, GA4, Meta CAPI, Google Ads). Every claim links to a real project on the Work page."],
  ["How do you price?",
   "Fixed-price milestones for scoped builds; retainer for ongoing ops work. The budget band you pick in the form just helps me propose something realistic — it's not a commitment."],
  ["What if my stack isn't in your portfolio?",
   "I tell you up front. Every case study on this site has an 'honest gaps' section — that's how I work in proposals too. Adjacent tools are usually fast to pick up; brand-new categories I'll flag as learning curve or decline."],
  ["What does handoff look like?",
   "Documentation, credentials transferred, and a walkthrough. The goal is you owning the system — repeat business should come from new problems, not from being locked in."],
  ["How fast do you respond?",
   "Within 1–2 business days for new inquiries. After you submit the form (and confirm your email), you get a portal link where you can see your request's status — the same pipeline I see."],
];

export function FaqSection() {
  return (
    <section class="section">
      <div class="wrap" style="max-width:46rem">
        <h2 class="section-title">Frequently asked</h2>
        {FAQ.map(([q, a]) => (
          <details class="faq-item">
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function ConfirmPage(props: { ok: boolean; already?: boolean }) {
  return (
    <section class="section" style="border-top:none">
      <div class="wrap">
        <div class={`notice ${props.ok ? "ok" : ""}`}>
          {props.ok
            ? props.already
              ? "Already confirmed — you're all set."
              : "Email confirmed. I'll review your request and reply within 1–2 business days."
            : "This confirmation link is invalid or has expired. Submit the form again to get a fresh one."}
        </div>
      </div>
    </section>
  );
}

export function ColophonPage(props: { stats: Stats }) {
  return (
    <section class="section prose" style="border-top:none">
      <div class="wrap">
        <h1>How this site works</h1>
        <p>
          This site practices what it sells. Everything on this page is running
          in production, right now, on the page you're reading.
        </p>
        <h2>Self-instrumented metrics</h2>
        <p>
          The live counters (currently <strong>{props.stats.active}</strong> active,{" "}
          <strong>{props.stats.total.toLocaleString()}</strong> visits all-time) come from
          this site's own edge infrastructure — a Cloudflare Durable Object
          counts heartbeats for the real-time number and persists visit
          totals; Workers Analytics Engine records every page view for
          historical analysis. No third-party analytics script is required for
          any number you see here.
        </p>
        <h2>Stack</h2>
        <ul>
          <li>Hono + TypeScript, server-rendered JSX on Cloudflare Workers</li>
          <li>D1 (SQLite at the edge) for the CRM, projects index, and email log</li>
          <li>Durable Objects + Analytics Engine for self-instrumented metrics</li>
          <li>Resend for double opt-in and magic-link email</li>
          <li>GitHub as CMS — repos tagged <code>portfolio</code> sync into the Work index hourly</li>
        </ul>
        <h2>The lead flow is a real funnel</h2>
        {CONTACT_ENABLED ? (
          <p>
            The contact form writes to a D1-backed CRM with UTM and click-ID
            first-touch capture, sends a real double opt-in confirmation, and
            tracks stage history append-only. Applicants get a portal view of
            their own pipeline stage — the same instrumentation discipline I
            build for clients, applied to myself.
          </p>
        ) : (
          <p>
            A full lead-capture flow is built underneath this site — D1-backed
            CRM with UTM/click-ID first-touch capture, double opt-in email, and
            append-only stage history — but the contact form is currently
            offline while its next version is being designed. In the meantime,
            the measured conversion is engagement: reading case studies to the
            end and clicking through to the live repos and demos.
          </p>
        )}
        <h2>Consent-gated analytics</h2>
        <p>
          GA4 runs through GTM behind consent mode v2: every consent type
          defaults to denied before the container loads, every tag carries an
          additional analytics_storage consent check, and nothing fires until
          you click "Allow tracking" on the banner. Verified in both states —
          the full writeup is{" "}
          <a href="/work/marcushq-consent-tracking">its own case study</a>.
        </p>
        <div class="callout gaps">
          <div class="callout-title">Honest gaps</div>
          <p>
            The consent banner is a first-party build, not a certified IAB TCF
            CMP. The A/B testing mechanism and client portal are scaffolded but
            not yet live, and the contact form is offline pending its next
            version. This section updates as the site does; nothing here is
            aspirational copy.
          </p>
        </div>
      </div>
    </section>
  );
}

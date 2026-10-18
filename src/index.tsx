import { Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { Layout } from "./views/layout";
import { STYLES } from "./views/styles";
import { CHAT_CSS } from "./views/chat-widget";
import {
  HomePage, WorkPage, ServicesPage, AboutPage,
  ContactPage, ConfirmPage, ColophonPage, FaqSection,
  type Stats, type ServiceArea,
} from "./views/pages";
import { AnalyticsPage } from "./views/analytics";
import { PROJECTS, GITHUB_BASE, CONTACT_ENABLED, type Project } from "./content";
import { CASE_STUDIES, getCaseStudy } from "./case-studies";
import { CaseStudyPage } from "./views/casestudy";
import { LabOfflineConversionsPage } from "./views/lab";
import { sendEmail } from "./email";
import chat, { purgeChat, retryLeadNotifications } from "./chat";

export { VisitorRoom } from "./visitors";

export type Env = {
  DB: D1Database;
  KV: KVNamespace;
  METRICS: AnalyticsEngineDataset;
  VISITORS: DurableObjectNamespace;
  BASE_URL: string;
  SITE_NAME: string;
  SENDER_EMAIL: string;
  GITHUB_USER: string;
  APP_ENV: string;
  GTM_CONTAINER_ID: string;
  RESEND_API_KEY?: string;
  ADMIN_TOKEN?: string;
  GITHUB_TOKEN?: string;
  LAB_SHEET_WEBHOOK?: string; // Apps Script web app URL (offline-conversions lab)
  LAB_SHEET_TOKEN?: string; // shared secret checked by the Apps Script
  // Chat assistant (src/chat.ts)
  CHAT_ENABLED: string; // "true" shows the widget and enables /api/chat
  CHAT_LEADS_ENABLED: string; // "true" lets the assistant collect contact details (save_lead)
  GEMINI_CHAT_MODEL: string;
  GEMINI_FALLBACK_MODEL: string; // used when the primary model is rate-limited
  GEMINI_API_KEY?: string; // secret
  LEAD_NOTIFY_WEBHOOK?: string; // secret: Apps Script web app that emails chat leads to Marcus
  LEAD_NOTIFY_TOKEN?: string; // secret: shared token checked by that script
};

const app = new Hono<{ Bindings: Env }>();
app.route("/", chat);

// ---------- helpers ----------

function room(env: Env) {
  return env.VISITORS.get(env.VISITORS.idFromName("global"));
}

async function roomJson<T>(env: Env, path: string): Promise<T> {
  const res = await room(env).fetch(`https://do${path}`);
  return res.json<T>();
}

function ensureVid(c: any): string {
  let vid = getCookie(c, "vid");
  if (!vid) {
    vid = crypto.randomUUID();
    setCookie(c, "vid", vid, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "Lax" });
  }
  return vid;
}

async function getStats(env: Env): Promise<Stats> {
  const [doStats, leadRow] = await Promise.all([
    roomJson<{ active: number; today: number; total: number }>(env, "/stats"),
    env.DB.prepare("SELECT COUNT(*) AS n FROM leads WHERE confirmed_at IS NOT NULL").first<{ n: number }>(),
  ]);
  return { ...doStats, leads: leadRow?.n ?? 0 };
}

async function getServiceAreas(env: Env): Promise<ServiceArea[]> {
  const { results } = await env.DB
    .prepare("SELECT slug, title, blurb, status FROM service_areas WHERE status != 'planned' ORDER BY sort")
    .all<ServiceArea>();
  return results;
}

// Work index: GitHub-synced repos when available, static fallback otherwise —
// the page must never be empty.
async function getProjects(env: Env): Promise<Project[]> {
  const { results } = await env.DB
    .prepare("SELECT repo_name, description, html_url, homepage, topics, featured, case_study_slug FROM projects_git ORDER BY featured DESC, pushed_at DESC")
    .all<{ repo_name: string; description: string | null; html_url: string; homepage: string | null; topics: string; featured: number; case_study_slug: string | null }>();
  if (results.length === 0) return PROJECTS;
  const bySlug = new Map(PROJECTS.map((p) => [p.slug, p]));
  return results.map((r) => {
    const fallback = bySlug.get(r.repo_name.replace(/-public$/, ""));
    const topics = (JSON.parse(r.topics) as string[]).filter((t) => !t.startsWith("portfolio"));
    return {
      slug: r.repo_name,
      name: r.repo_name,
      blurb: r.description ?? fallback?.blurb ?? "",
      chips: topics.length > 0 ? topics : fallback?.chips ?? [],
      repo: r.html_url,
      live: r.homepage ? [{ label: "Live", url: r.homepage }] : fallback?.live,
      featured: r.featured === 1,
    };
  });
}

// Obvious non-humans (crawlers, curl, GTM/Lighthouse preview agents) don't
// count toward the public page-view numbers.
const BOT_UA = /bot|crawl|spider|curl|wget|headless|lighthouse|gtmetrix|pingdom|preview|python-requests|monitor/i;

function recordPageview(c: any, env: Env, path: string) {
  const ua = c.req.header("user-agent") ?? "";
  if (!ua || BOT_UA.test(ua)) return;
  // Fire-and-forget: metrics must never slow a page render.
  const day = new Date().toISOString().slice(0, 10);
  c.executionCtx.waitUntil(Promise.allSettled([
    room(env).fetch("https://do/pageview", { method: "POST" }),
    env.DB.prepare(
      "INSERT INTO pageview_daily (day, path, n) VALUES (?, ?, 1) ON CONFLICT(day, path) DO UPDATE SET n = n + 1"
    ).bind(day, path).run(),
    Promise.resolve(env.METRICS.writeDataPoint({
      blobs: [path, c.req.header("referer") ?? ""],
      doubles: [1],
      indexes: ["pageview"],
    })),
  ]));
}

async function logEmail(env: Env, leadId: number | null, template: string, to: string, ok: boolean, detail?: string) {
  await env.DB.prepare(
    "INSERT INTO email_log (lead_id, template, to_email, ok, detail) VALUES (?, ?, ?, ?, ?)"
  ).bind(leadId, template, to, ok ? 1 : 0, detail ?? null).run();
}

function page(c: any, env: Env, opts: { title: string; description: string; path: string; jsonLd?: object; dlEvent?: string; noindex?: boolean }, children: any) {
  ensureVid(c);
  recordPageview(c, env, opts.path);
  // Prepend the doctype — Hono JSX renders the element only, and without it
  // browsers fall into quirks mode.
  return c.html(
    "<!DOCTYPE html>" +
    <Layout
      title={opts.title}
      description={opts.description}
      path={opts.path}
      baseUrl={env.BASE_URL}
      gtmId={env.GTM_CONTAINER_ID || undefined}
      jsonLd={opts.jsonLd}
      dlEvent={opts.dlEvent}
      noindex={opts.noindex}
      chat={env.CHAT_ENABLED === "true"}
    >
      {children}
    </Layout>
  );
}

// ---------- assets & APIs ----------

app.get("/styles.css", (c) =>
  c.body(STYLES + CHAT_CSS, 200, { "Content-Type": "text/css", "Cache-Control": "public, max-age=300" })
);

app.get("/api/metrics/live", async (c) => {
  const vid = ensureVid(c);
  const stats = await roomJson<{ active: number; today: number; total: number }>(
    c.env, `/beat?id=${vid}`
  );
  return c.json(stats);
});

// Data for the public /analytics dashboard: 30-day daily trend + top pages.
app.get("/api/metrics/history", async (c) => {
  const env = c.env;
  const [daysRes, pagesRes, stats] = await Promise.all([
    env.DB.prepare(
      "SELECT day, SUM(n) AS n FROM pageview_daily WHERE day >= date('now', '-29 days') GROUP BY day ORDER BY day"
    ).all<{ day: string; n: number }>(),
    env.DB.prepare(
      "SELECT path, SUM(n) AS n FROM pageview_daily GROUP BY path ORDER BY n DESC LIMIT 8"
    ).all<{ path: string; n: number }>(),
    getStats(env),
  ]);
  // Fill missing days with zeros so the line has a continuous 30-day axis.
  const byDay = new Map(daysRes.results.map((r) => [r.day, r.n]));
  const days: { day: string; n: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
    days.push({ day: d, n: byDay.get(d) ?? 0 });
  }
  return c.json({ days, pages: pagesRes.results, stats }, 200, {
    "Cache-Control": "public, max-age=60",
  });
});

// Full per-day, per-path history as CSV, so Google Sheets can pull it with
// =IMPORTDATA() and feed the Looker Studio consent-gap panel (server-side
// page views vs consented GA4 sessions). Same bot-filtered counts as above.
app.get("/api/metrics/daily.csv", async (c) => {
  const rows = await c.env.DB.prepare(
    "SELECT day, path, n FROM pageview_daily ORDER BY day, path"
  ).all<{ day: string; path: string; n: number }>();
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const csv = ["date,path,server_page_views", ...rows.results.map((r) => `${r.day},${esc(r.path)},${r.n}`)].join("\n") + "\n";
  return c.body(csv, 200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Cache-Control": "public, max-age=3600",
  });
});

// ---------- public pages ----------

app.get("/", async (c) => {
  const env = c.env;
  const [stats, areas, projects] = await Promise.all([getStats(env), getServiceAreas(env), getProjects(env)]);
  const featured = projects.filter((p) => p.featured).slice(0, 3);
  return page(c, env, {
    title: "Marcus Hernandez — data, automation & tracking systems",
    description: "Data pipelines, BI dashboards, AI-powered automation, and conversion tracking — engineered end to end.",
    path: "/",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Person",
      name: "Marcus Hernandez",
      url: env.BASE_URL,
      sameAs: [GITHUB_BASE],
      jobTitle: "Data & Automation Engineer",
    },
  }, <HomePage stats={stats} featured={featured} areas={areas} />);
});

app.get("/work", async (c) => {
  const projects = await getProjects(c.env);
  const caseStudies = CASE_STUDIES.map((cs) => ({ slug: cs.slug, title: cs.title, stack: cs.stack, service: cs.service, icon: cs.icon }));
  return page(c, c.env, {
    title: "Work — Marcus Hernandez",
    description: "Real projects with real links: data pipelines, dashboards, automation, and conversion tracking on live production systems.",
    path: "/work",
  }, <WorkPage projects={projects} caseStudies={caseStudies} />);
});

app.get("/work/:slug", (c) => {
  const cs = getCaseStudy(c.req.param("slug"));
  if (!cs) return c.notFound();
  return page(c, c.env, {
    title: `${cs.title} — Marcus Hernandez`,
    description: cs.problem[0]?.slice(0, 155) ?? "",
    path: `/work/${cs.slug}`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: cs.title,
      author: { "@type": "Person", name: "Marcus Hernandez" },
      url: `${c.env.BASE_URL}/work/${cs.slug}`,
    },
  }, <CaseStudyPage cs={cs} />);
});

app.get("/services", async (c) => {
  const [areas, projects] = await Promise.all([getServiceAreas(c.env), getProjects(c.env)]);
  return page(c, c.env, {
    title: "Services — Marcus Hernandez",
    description: "Data engineering, business intelligence, workflow & AI automation, and conversion tracking — with evidence for every claim.",
    path: "/services",
  }, <ServicesPage areas={areas} projects={projects} />);
});

app.get("/about", (c) =>
  page(c, c.env, {
    title: "About — Marcus Hernandez",
    description: "Sales operations background, engineering present: why I build data and automation systems.",
    path: "/about",
  }, <AboutPage />)
);

app.get("/analytics", async (c) => {
  const stats = await getStats(c.env);
  return page(c, c.env, {
    title: "Live site analytics — Marcus Hernandez",
    description: "This site's real traffic, charted from its own edge instrumentation — no third-party analytics required.",
    path: "/analytics",
  }, <AnalyticsPage stats={stats} />);
});

app.get("/colophon", async (c) => {
  const stats = await getStats(c.env);
  return page(c, c.env, {
    title: "How this site works — Marcus Hernandez",
    description: "This site practices what it sells: self-instrumented metrics, a real CRM, GitHub-as-CMS — documented.",
    path: "/colophon",
  }, <ColophonPage stats={stats} />);
});

// ---------- offline-conversions lab (noindexed test bench) ----------

app.get("/lab/offline-conversions", (c) =>
  page(c, c.env, {
    title: "Offline conversion capture lab — Marcus Hernandez",
    description: "Test bench: Google Ads click-ID capture (gclid/gbraid/wbraid) with consent mode, feeding a Sheet CRM and offline conversion uploads.",
    path: "/lab/offline-conversions",
    noindex: true,
  }, <LabOfflineConversionsPage configured={!!(c.env.LAB_SHEET_WEBHOOK && c.env.LAB_SHEET_TOKEN)} />)
);

// Validates a lab lead and forwards it to the Apps Script web app that writes the
// Sheet CRM. The Worker sits in between so the Apps Script URL and its shared
// secret never reach the browser.
app.post("/api/lab/lead", async (c) => {
  const env = c.env;
  if (!env.LAB_SHEET_WEBHOOK || !env.LAB_SHEET_TOKEN) return c.json({ error: "demo backend not configured" }, 503);
  const raw = await c.req.text();
  if (raw.length > 4096) return c.json({ error: "payload too large" }, 413);
  let b: Record<string, unknown>;
  try { b = JSON.parse(raw); } catch { return c.json({ error: "invalid json" }, 400); }
  const s = (k: string, max: number) => (typeof b[k] === "string" ? (b[k] as string).trim().slice(0, max) : "");
  if (s("website", 200)) return c.json({ lead_id: "L-HONEYPOT" }); // bot: pretend success, store nothing
  const email = s("email", 200).toLowerCase();
  if (!s("first_name", 60) || !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) return c.json({ error: "first name and a valid email are required" }, 400);
  const consent = s("consent_ad_user_data", 10) === "Granted" ? "Granted" : "Denied";
  const lead = {
    lead_id: "L-" + Date.now().toString(36).toUpperCase() + "-" + crypto.randomUUID().slice(0, 4).toUpperCase(),
    created_at: new Date().toISOString(),
    first_name: s("first_name", 60), email, phone: s("phone", 30), interest: s("interest", 60),
    gclid: s("gclid", 200), gbraid: s("gbraid", 200), wbraid: s("wbraid", 200), click_ts: s("click_ts", 40),
    utm_source: s("utm_source", 100), utm_medium: s("utm_medium", 100), utm_campaign: s("utm_campaign", 150),
    landing_page: s("landing_page", 200), id_source: s("id_source", 10), consent_ad_user_data: consent,
  };
  const res = await fetch(env.LAB_SHEET_WEBHOOK, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: env.LAB_SHEET_TOKEN, lead }),
    redirect: "follow", // Apps Script web apps answer via a 302 to googleusercontent.com
  });
  const out = await res.json().catch(() => ({})) as { ok?: boolean; error?: string };
  if (!res.ok || !out.ok) return c.json({ error: "sheet write failed" + (out.error ? `: ${out.error}` : "") }, 502);
  return c.json({ lead_id: lead.lead_id });
});

// ---------- lead capture (double opt-in) ----------

app.get("/contact", (c) => {
  if (!CONTACT_ENABLED) return c.redirect("/", 302);
  return page(c, c.env, {
    title: "Book an intro call — Marcus Hernandez",
    description: "Tell me what you need built — data pipelines, dashboards, automation, or tracking.",
    path: "/contact",
    // lead_submit fires on the post-submit confirmation view, not the blank form.
    dlEvent: c.req.query("sent") === "1" ? "lead_submit" : undefined,
  }, <><ContactPage sent={c.req.query("sent") === "1"} /><FaqSection /></>);
});

app.post("/contact", async (c) => {
  if (!CONTACT_ENABLED) return c.redirect("/", 302);
  const env = c.env;
  const form = await c.req.parseBody();
  const name = String(form.name ?? "").trim();
  const email = String(form.email ?? "").trim().toLowerCase();
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return page(c, env, { title: "Book an intro call — Marcus Hernandez", description: "", path: "/contact" },
      <ContactPage error="Please provide a name and a valid email address." />);
  }
  const url = new URL(c.req.url);
  const existing = await env.DB.prepare("SELECT id FROM leads WHERE email = ?").bind(email).first<{ id: number }>();
  let leadId: number;
  if (existing) {
    leadId = existing.id;
  } else {
    const res = await env.DB.prepare(
      `INSERT INTO leads (name, email, company, need, budget_band, source, utm_source, utm_medium, utm_campaign, gclid)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      name, email,
      String(form.company ?? "").slice(0, 200) || null,
      String(form.need ?? "").slice(0, 2000) || null,
      String(form.budget_band ?? "") || null,
      c.req.header("referer") ?? null,
      url.searchParams.get("utm_source"), url.searchParams.get("utm_medium"),
      url.searchParams.get("utm_campaign"), url.searchParams.get("gclid"),
    ).run();
    leadId = Number(res.meta.last_row_id);
    await env.DB.prepare("INSERT INTO lead_stage_log (lead_id, from_stage, to_stage) VALUES (?, NULL, 'new')").bind(leadId).run();
  }

  const token = crypto.randomUUID().replaceAll("-", "");
  await env.DB.prepare(
    "INSERT INTO tokens (token, lead_id, purpose, expires_at) VALUES (?, ?, 'confirm', datetime('now', '+2 days'))"
  ).bind(token, leadId).run();

  const confirmUrl = `${env.BASE_URL}/confirm/${token}`;
  const sent = await sendEmail(env, email,
    "Confirm your email — Marcus Hernandez",
    `<p>Hi ${name},</p><p>Thanks for reaching out. Click to confirm your email so I know it's really you:</p><p><a href="${confirmUrl}">Confirm my email</a></p><p>The link expires in 48 hours. If you didn't submit this, ignore this email.</p>`
  );
  await logEmail(env, leadId, "confirm", email, sent.ok, sent.detail);

  return c.redirect("/contact?sent=1");
});

app.get("/confirm/:token", async (c) => {
  const env = c.env;
  const row = await env.DB.prepare(
    "SELECT t.lead_id, t.used_at, l.confirmed_at FROM tokens t JOIN leads l ON l.id = t.lead_id WHERE t.token = ? AND t.purpose = 'confirm' AND t.expires_at > datetime('now')"
  ).bind(c.req.param("token")).first<{ lead_id: number; used_at: string | null; confirmed_at: string | null }>();

  if (!row) {
    return page(c, env, { title: "Confirmation — Marcus Hernandez", description: "", path: "/confirm" },
      <ConfirmPage ok={false} />);
  }
  const already = row.confirmed_at !== null;
  if (!row.used_at) {
    await env.DB.batch([
      env.DB.prepare("UPDATE tokens SET used_at = datetime('now') WHERE token = ?").bind(c.req.param("token")),
      env.DB.prepare("UPDATE leads SET confirmed_at = COALESCE(confirmed_at, datetime('now')) WHERE id = ?").bind(row.lead_id),
    ]);
  }
  return page(c, env, {
    title: "Confirmed — Marcus Hernandez", description: "", path: "/confirm",
    // Verified conversion — the double-opt-in equivalent of CompleteRegistration.
    dlEvent: already ? undefined : "lead_confirmed",
  }, <ConfirmPage ok={true} already={already} />);
});

// ---------- SEO ----------

app.get("/robots.txt", (c) =>
  c.text(`User-agent: *\nAllow: /\nSitemap: ${c.env.BASE_URL}/sitemap.xml\n`)
);

app.get("/sitemap.xml", (c) => {
  const routes = [
    "/", "/work", "/services", "/about", "/colophon", "/analytics",
    ...(CONTACT_ENABLED ? ["/contact"] : []),
    ...CASE_STUDIES.map((cs) => `/work/${cs.slug}`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes
    .map((r) => `  <url><loc>${c.env.BASE_URL}${r}</loc></url>`)
    .join("\n")}\n</urlset>`;
  return c.body(xml, 200, { "Content-Type": "application/xml" });
});

// ---------- GitHub sync (cron + manual trigger for testing) ----------

async function syncGithub(env: Env): Promise<{ ok: boolean; detail: string }> {
  try {
    const headers: Record<string, string> = {
      "User-Agent": "marcus-hq-sync",
      Accept: "application/vnd.github+json",
    };
    if (env.GITHUB_TOKEN) headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
    const res = await fetch(
      `https://api.github.com/users/${env.GITHUB_USER}/repos?per_page=100&sort=pushed`,
      { headers }
    );
    if (!res.ok) throw new Error(`github ${res.status}`);
    const repos = await res.json<Array<{
      name: string; description: string | null; html_url: string;
      homepage: string | null; topics?: string[]; stargazers_count: number; pushed_at: string;
    }>>();
    const flagged = repos.filter((r) => (r.topics ?? []).includes("portfolio"));
    // Replace-all only on a successful fetch — sync failures serve last-good.
    const stmts = [
      env.DB.prepare("DELETE FROM projects_git"),
      ...flagged.map((r) =>
        env.DB.prepare(
          `INSERT INTO projects_git (repo_name, description, html_url, homepage, topics, featured, stars, pushed_at, synced_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
        ).bind(
          r.name, r.description, r.html_url, r.homepage || null,
          JSON.stringify(r.topics ?? []),
          (r.topics ?? []).includes("portfolio-featured") ? 1 : 0,
          r.stargazers_count, r.pushed_at,
        )
      ),
    ];
    await env.DB.batch(stmts);
    const detail = `synced ${flagged.length} repos`;
    await env.DB.prepare("INSERT INTO sync_log (ok, detail) VALUES (1, ?)").bind(detail).run();
    return { ok: true, detail };
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    await env.DB.prepare("INSERT INTO sync_log (ok, detail) VALUES (0, ?)").bind(detail).run();
    return { ok: false, detail };
  }
}

// One-time counter reset (admin-token gated) — used to zero out smoke-test
// and bot traffic accumulated before the bot filter existed.
app.post("/api/admin/reset-metrics", async (c) => {
  if (!c.env.ADMIN_TOKEN || c.req.header("authorization") !== `Bearer ${c.env.ADMIN_TOKEN}`) {
    return c.json({ error: "unauthorized" }, 401);
  }
  const res = await room(c.env).fetch("https://do/reset", { method: "POST" });
  return c.json(await res.json());
});

// Manual sync trigger, admin-token gated — useful until /admin exists.
app.post("/api/sync-github", async (c) => {
  if (!c.env.ADMIN_TOKEN || c.req.header("authorization") !== `Bearer ${c.env.ADMIN_TOKEN}`) {
    return c.json({ error: "unauthorized" }, 401);
  }
  return c.json(await syncGithub(c.env));
});

export default {
  fetch: app.fetch,
  scheduled: async (_event: ScheduledEvent, env: Env, ctx: ExecutionContext) => {
    ctx.waitUntil(syncGithub(env));
    ctx.waitUntil(purgeChat(env)); // 30-day transcript retention
    ctx.waitUntil(retryLeadNotifications(env));
  },
};

-- Marcus HQ — initial schema.
-- Tiers: lead (applied), client (paying, activated later), admin.

CREATE TABLE leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  company TEXT,
  need TEXT,
  budget_band TEXT,
  source TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  gclid TEXT,
  -- new → reviewing → call_proposed → call_booked → engaged → won | lost
  stage TEXT NOT NULL DEFAULT 'new',
  role TEXT NOT NULL DEFAULT 'lead', -- lead | client | admin
  confirmed_at TEXT
);

-- Append-only stage history: the applied-lead portal shows honest status,
-- so every transition is recorded, never rewritten.
CREATE TABLE lead_stage_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id),
  from_stage TEXT,
  to_stage TEXT NOT NULL,
  changed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Single-use, time-limited tokens: double opt-in confirmation AND magic-link
-- login share this machinery (StyleStack pattern).
CREATE TABLE tokens (
  token TEXT PRIMARY KEY,
  lead_id INTEGER NOT NULL REFERENCES leads(id),
  purpose TEXT NOT NULL, -- confirm | login
  expires_at TEXT NOT NULL,
  used_at TEXT
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  lead_id INTEGER NOT NULL REFERENCES leads(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);

-- GitHub-as-CMS: synced hourly by cron. Topic `portfolio` = shown,
-- `portfolio-featured` = pinned on homepage. Serve last-good on sync failure.
CREATE TABLE projects_git (
  repo_name TEXT PRIMARY KEY,
  description TEXT,
  html_url TEXT NOT NULL,
  homepage TEXT,
  topics TEXT NOT NULL DEFAULT '[]', -- JSON array
  featured INTEGER NOT NULL DEFAULT 0,
  stars INTEGER NOT NULL DEFAULT 0,
  pushed_at TEXT,
  case_study_slug TEXT, -- links repo card to a hand-authored case study page
  synced_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Sync health, surfaced in /admin.
CREATE TABLE sync_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ran_at TEXT NOT NULL DEFAULT (datetime('now')),
  ok INTEGER NOT NULL,
  detail TEXT
);

-- Testimonials: real mechanism, honestly empty at launch. NEVER seeded.
CREATE TABLE reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER REFERENCES leads(id),
  project TEXT,
  service_area TEXT,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  body TEXT,
  published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Tier 2 (paying clients) — schema scaffolded now, activated on first client.
CREATE TABLE client_projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id),
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE client_activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_project_id INTEGER NOT NULL REFERENCES client_projects(id),
  kind TEXT NOT NULL, -- deliverable | meeting | email | note
  detail TEXT,
  occurred_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Admin-curated recommendations shown in the client portal.
CREATE TABLE offers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id),
  title TEXT NOT NULL,
  body TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Every Resend send, for the admin dashboard and honest deliverability stats.
CREATE TABLE email_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER REFERENCES leads(id),
  template TEXT NOT NULL,
  to_email TEXT NOT NULL,
  sent_at TEXT NOT NULL DEFAULT (datetime('now')),
  ok INTEGER NOT NULL DEFAULT 1,
  detail TEXT
);

-- Service/capability areas — D1-driven so future capabilities are rows, not
-- redesigns. Seeded with the four pillars (real evidence only).
CREATE TABLE service_areas (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  blurb TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' -- active | building | planned
);

INSERT INTO service_areas (slug, title, blurb, sort, status) VALUES
  ('data-engineering', 'Data Engineering & ETL',
   'Multi-source pipelines, BigQuery analytics, and edge compute — systems that move data reliably and fail loudly when they should.', 1, 'active'),
  ('bi-dashboards', 'Business Intelligence & Dashboards',
   'Power BI, Looker Studio, and spreadsheet-native builds (Excel Power Query, Google Sheets + Apps Script) that answer the questions owners actually ask.', 2, 'active'),
  ('automation', 'Workflow & AI Automation',
   'Make.com scenarios, GoHighLevel funnels, Apps Script, and LLM pipeline stages — automation that removes manual steps end to end.', 3, 'active'),
  ('tracking-revops', 'Conversion Tracking & RevOps',
   'GTM, GA4, Meta Pixel + server-side Conversions API, Google Ads tagging — instrumentation implemented on live production sites, deduplicated and verified.', 4, 'active'),
  ('voice-ai', 'Voice AI Integration',
   'Retell AI voice agents wired to CRM calendars via webhook middleware.', 5, 'building');

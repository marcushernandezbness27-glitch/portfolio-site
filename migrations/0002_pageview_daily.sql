-- Daily per-path page-view counts (human traffic only — bot-filtered at the
-- Worker). Powers the public /analytics dashboard.
CREATE TABLE pageview_daily (
  day TEXT NOT NULL,
  path TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path)
);

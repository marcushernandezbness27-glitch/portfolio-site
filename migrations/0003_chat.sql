-- Chat assistant (Build 33). Transcripts are kept 30 days for answer-quality review
-- (purged by the hourly cron); leads are kept until handled.

CREATE TABLE chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  role TEXT NOT NULL,               -- user | model
  text TEXT NOT NULL,
  model TEXT,                       -- which Gemini model answered (primary or fallback)
  latency_ms INTEGER,               -- request start → stream end
  sources TEXT,                     -- JSON [{title,url,score}] retrieved for this answer
  page TEXT,                        -- page the chat was opened on
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_chat_messages_session ON chat_messages (session_id, id);
CREATE INDEX idx_chat_messages_created ON chat_messages (created_at);

CREATE TABLE chat_leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  need TEXT NOT NULL,
  budget TEXT,
  timeline TEXT,
  notified INTEGER NOT NULL DEFAULT 0,  -- 1 once the email to Marcus went out
  notify_detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Fixed-window counters (per visitor per 10 min, and per day for the whole site).
-- D1 rather than KV: KV's free tier allows only 1,000 writes a day.
CREATE TABLE chat_rate (
  bucket TEXT PRIMARY KEY,
  n INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

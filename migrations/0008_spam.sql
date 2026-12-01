-- Requests wait here until the client confirms them from their inbox. Unconfirmed ones are
-- removed after 48 hours and never show up in the dashboard.
CREATE TABLE pending_requests (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash     TEXT    NOT NULL UNIQUE,
  contact        TEXT    NOT NULL,
  ip             TEXT    NOT NULL DEFAULT '',
  payload        TEXT    NOT NULL,            -- JSON: the request and its stored reference images
  size           INTEGER NOT NULL DEFAULT 0,  -- bytes of reference images, counted towards the storage allowance
  confirmed_code TEXT,                        -- tracking code once confirmed, so opening the link twice still works
  created_at     TEXT    NOT NULL
);
CREATE INDEX pending_requests_contact ON pending_requests (contact);

-- The address a request was sent from, kept for a few weeks so its sender can be blocked.
ALTER TABLE commissions ADD COLUMN request_ip TEXT;

-- Senders whose requests are dropped without a trace.
CREATE TABLE blocks (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  kind       TEXT    NOT NULL,                -- 'contact' or 'ip'
  value      TEXT    NOT NULL,
  created_at TEXT    NOT NULL,
  UNIQUE (kind, value)
);

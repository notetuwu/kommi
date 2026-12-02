-- Which commission types an extra is for: JSON list of type ids. Empty means all of them.
ALTER TABLE addons ADD COLUMN types TEXT NOT NULL DEFAULT '[]';

-- Extras a client asks for while the commission is running. Nothing changes until the artist accepts.
CREATE TABLE extra_requests (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  commission_id INTEGER NOT NULL REFERENCES commissions (id) ON DELETE CASCADE,
  name          TEXT    NOT NULL,                   -- as it was called when they asked
  qty           INTEGER NOT NULL DEFAULT 1,
  amount        INTEGER NOT NULL,                   -- for all of them together, in cents, as priced when they asked
  status        TEXT    NOT NULL DEFAULT 'pending', -- pending, accepted or declined
  created_at    TEXT    NOT NULL,
  answered_at   TEXT
);
CREATE INDEX idx_extra_requests_commission ON extra_requests (commission_id);

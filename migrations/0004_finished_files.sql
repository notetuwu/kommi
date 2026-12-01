-- Finished files the artist hands over (final images, zips, source files). The client downloads them
-- from their tracking page.
CREATE TABLE deliverables (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  commission_id INTEGER NOT NULL REFERENCES commissions (id) ON DELETE CASCADE,
  file_key      TEXT    NOT NULL UNIQUE, -- random name on disk
  name          TEXT    NOT NULL,        -- original file name, used for the download
  size          INTEGER NOT NULL,
  created_at    TEXT    NOT NULL
);
CREATE INDEX deliverables_commission ON deliverables (commission_id);

-- When 1, the client can only download the finished files once the commission is paid in full.
ALTER TABLE commissions ADD COLUMN hold_files INTEGER NOT NULL DEFAULT 1;

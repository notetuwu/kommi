-- Reference images attached to a commission. Only the artist can view them.
CREATE TABLE attachments (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  commission_id INTEGER NOT NULL REFERENCES commissions (id) ON DELETE CASCADE,
  file_key      TEXT    NOT NULL UNIQUE, -- random name on disk, never the uploaded file name
  ext           TEXT    NOT NULL,
  mime          TEXT    NOT NULL,
  name          TEXT    NOT NULL,        -- original file name, shown and used for downloads
  size          INTEGER NOT NULL,
  created_at    TEXT    NOT NULL
);
CREATE INDEX attachments_commission ON attachments (commission_id);

-- Past work shown in the public gallery.
CREATE TABLE works (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  file_key   TEXT    NOT NULL UNIQUE,
  title      TEXT    NOT NULL DEFAULT '',
  width      INTEGER NOT NULL,
  height     INTEGER NOT NULL,
  size       INTEGER NOT NULL,
  created_at TEXT    NOT NULL
);

-- Reviews. Ones left by clients stay hidden until the artist approves them.
CREATE TABLE reviews (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  commission_id INTEGER UNIQUE REFERENCES commissions (id) ON DELETE SET NULL,
  author        TEXT    NOT NULL,
  body          TEXT    NOT NULL,
  rating        INTEGER NOT NULL DEFAULT 5,
  approved      INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT    NOT NULL
);

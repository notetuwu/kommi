-- The waitlist gets a list per commission type, and the queue: a slot held for the first in line.
-- An address can now be on the list for the whole site and for each type, so the table is built anew.
CREATE TABLE waitlist_new (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  email       TEXT    NOT NULL COLLATE NOCASE,
  token       TEXT    NOT NULL UNIQUE,            -- for the links in the emails: leaving, and a held slot
  type_id     INTEGER,                            -- the type they wait for; NULL: any, the whole site
  created_at  TEXT    NOT NULL,
  notified_at TEXT,                               -- when they were last told that there is room
  turn_until  TEXT                                -- in the queue: a slot is held for them until then
);
INSERT INTO waitlist_new (id, email, token, created_at, notified_at)
  SELECT id, email, token, created_at, notified_at FROM waitlist;
DROP TABLE waitlist;
ALTER TABLE waitlist_new RENAME TO waitlist;
CREATE UNIQUE INDEX waitlist_entry ON waitlist (email, IFNULL(type_id, 0));

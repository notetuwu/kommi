-- Updates become a two-way conversation: the client can write back, and the artist can attach preview images.
ALTER TABLE updates ADD COLUMN author TEXT NOT NULL DEFAULT 'artist'; -- 'artist' or 'client'

CREATE TABLE update_images (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  update_id  INTEGER NOT NULL REFERENCES updates (id) ON DELETE CASCADE,
  file_key   TEXT    NOT NULL UNIQUE,
  width      INTEGER NOT NULL,
  height     INTEGER NOT NULL,
  size       INTEGER NOT NULL,
  created_at TEXT    NOT NULL
);
CREATE INDEX update_images_update ON update_images (update_id);

-- Client messages the artist has not opened yet.
ALTER TABLE commissions ADD COLUMN client_unread INTEGER NOT NULL DEFAULT 0;

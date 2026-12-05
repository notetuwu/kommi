-- Sound and video in updates. The files sit with the finished files (uploads/files), under random names.
CREATE TABLE update_media (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  update_id  INTEGER NOT NULL REFERENCES updates (id) ON DELETE CASCADE,
  file_key   TEXT    NOT NULL,
  kind       TEXT    NOT NULL,  -- 'audio' or 'video'
  mime       TEXT    NOT NULL,
  name       TEXT    NOT NULL,
  size       INTEGER NOT NULL,
  created_at TEXT    NOT NULL
);
CREATE INDEX update_media_update ON update_media (update_id);

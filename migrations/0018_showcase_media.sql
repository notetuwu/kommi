-- Sound and video pieces shown next to the picture gallery. Files sit with the finished files (uploads/files).
CREATE TABLE showcase_media (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  file_key   TEXT    NOT NULL,
  kind       TEXT    NOT NULL,  -- 'audio' or 'video'
  mime       TEXT    NOT NULL,
  title      TEXT    NOT NULL DEFAULT '',
  size       INTEGER NOT NULL,
  created_at TEXT    NOT NULL
);

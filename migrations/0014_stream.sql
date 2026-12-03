-- Layouts for streaming programs such as OBS. Each has its own secret address.
CREATE TABLE stream_layouts (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  name   TEXT NOT NULL,
  token  TEXT NOT NULL UNIQUE,
  layout TEXT NOT NULL            -- JSON, see shared/stream.ts
);

-- 1 when the client's first name, the title and preview pictures may be shown on stream.
ALTER TABLE commissions ADD COLUMN stream_show INTEGER NOT NULL DEFAULT 0;

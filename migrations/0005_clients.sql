-- A client groups someone's commissions behind one private page (/client/<token>).
-- Commissions are only ever grouped by the artist, or after the client proves they own an email address:
-- the contact on a public request is self-declared, so it must never be trusted on its own.
CREATE TABLE clients (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  token      TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL,
  contact    TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

ALTER TABLE commissions ADD COLUMN client_id INTEGER REFERENCES clients (id) ON DELETE SET NULL;
CREATE INDEX commissions_client ON commissions (client_id);

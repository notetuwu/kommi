CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE commission_types (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  description TEXT    NOT NULL DEFAULT '',
  price       INTEGER NOT NULL DEFAULT 0, -- starting price, in cents
  active      INTEGER NOT NULL DEFAULT 1,
  sort        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE commissions (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  code           TEXT    NOT NULL UNIQUE, -- secret tracking code shared with the client
  client_name    TEXT    NOT NULL,
  client_contact TEXT    NOT NULL DEFAULT '',
  type_name      TEXT    NOT NULL DEFAULT '',
  title          TEXT    NOT NULL,
  description    TEXT    NOT NULL DEFAULT '',
  refs           TEXT    NOT NULL DEFAULT '',
  status         TEXT    NOT NULL DEFAULT 'requested',
  price          INTEGER,                 -- agreed price in cents, NULL until quoted
  due_date       TEXT,                    -- YYYY-MM-DD
  private_notes  TEXT    NOT NULL DEFAULT '',
  created_at     TEXT    NOT NULL,
  updated_at     TEXT    NOT NULL
);
CREATE INDEX commissions_status ON commissions (status);

CREATE TABLE payments (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  commission_id INTEGER NOT NULL REFERENCES commissions (id) ON DELETE CASCADE,
  amount        INTEGER NOT NULL,         -- cents
  method        TEXT    NOT NULL DEFAULT '',
  note          TEXT    NOT NULL DEFAULT '',
  paid_at       TEXT    NOT NULL          -- YYYY-MM-DD
);
CREATE INDEX payments_commission ON payments (commission_id);

-- Progress notes the client can read on their tracking page.
CREATE TABLE updates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  commission_id INTEGER NOT NULL REFERENCES commissions (id) ON DELETE CASCADE,
  message       TEXT    NOT NULL,
  created_at    TEXT    NOT NULL
);
CREATE INDEX updates_commission ON updates (commission_id);

-- Admin sessions. Only a hash of the cookie token is stored.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

-- Example offerings; edit or replace them in Settings.
INSERT INTO commission_types (name, description, price, sort) VALUES
  ('Sketch',      'A clean, loose sketch of one character.',              2500, 1),
  ('Flat colour', 'Lineart with flat colours and simple shading.',        5000, 2),
  ('Full render', 'Fully painted illustration with a simple background.', 9000, 3);

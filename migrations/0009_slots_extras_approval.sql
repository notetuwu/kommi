-- Slots: how many commissions of a type can be open at once. NULL means no limit.
ALTER TABLE commission_types ADD COLUMN slots INTEGER;

-- People who asked to be told when commissions open again.
CREATE TABLE waitlist (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  email       TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  token       TEXT    NOT NULL UNIQUE,            -- for the "leave the waitlist" link in every email
  created_at  TEXT    NOT NULL,
  notified_at TEXT                                -- when they were last told that commissions are open
);

-- Priced extras a client can add to a request (an extra character, a background, commercial use).
CREATE TABLE addons (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  description TEXT    NOT NULL DEFAULT '',
  price       INTEGER NOT NULL DEFAULT 0,         -- a fixed amount, in cents
  percent     INTEGER NOT NULL DEFAULT 0,         -- and/or a share of the type's starting price
  multiple    INTEGER NOT NULL DEFAULT 0,         -- 1 when it can be chosen more than once
  active      INTEGER NOT NULL DEFAULT 1,
  sort        INTEGER NOT NULL DEFAULT 0
);

-- The extras chosen on the request, as they were priced then: JSON [{ name, qty, amount }].
ALTER TABLE commissions ADD COLUMN addons TEXT NOT NULL DEFAULT '[]';

-- The terms exactly as the client accepted them, and when.
ALTER TABLE commissions ADD COLUMN terms_text TEXT;
ALTER TABLE commissions ADD COLUMN terms_accepted_at TEXT;

-- Deposit due before work starts, in cents. NULL uses the site's standard share of the price; 0 means none.
ALTER TABLE commissions ADD COLUMN deposit INTEGER;
-- Rounds of changes included. NULL uses the site's standard number; 0 means they are not counted.
ALTER TABLE commissions ADD COLUMN revisions INTEGER;

-- An update can ask the client to approve what it shows: 'pending', then 'approved' or 'changes'.
ALTER TABLE updates ADD COLUMN approval TEXT;
ALTER TABLE updates ADD COLUMN answered_at TEXT;

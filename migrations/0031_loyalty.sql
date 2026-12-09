-- Rewards from the loyalty card that the artist used on a commission. Points themselves are never
-- stored: they are counted from the finished commissions under the same email address.
CREATE TABLE loyalty_used (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  contact       TEXT    NOT NULL,             -- the email address, lower case
  round         INTEGER NOT NULL,             -- which card the reward is on, from 1
  at            INTEGER NOT NULL,             -- which point of that card
  commission_id INTEGER REFERENCES commissions (id) ON DELETE SET NULL,
  reward        TEXT    NOT NULL,             -- JSON: the reward as it was when used
  discount      INTEGER NOT NULL DEFAULT 0,   -- cents taken off the commission's price
  created_at    TEXT    NOT NULL,
  UNIQUE (contact, round, at)
);
CREATE INDEX loyalty_used_commission ON loyalty_used (commission_id);

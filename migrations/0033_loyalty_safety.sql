-- Whether a commission's email address is known to belong to its client: added by the artist, imported,
-- or a request confirmed from that inbox. Only then does the loyalty card on its tracking page name the
-- client's other commissions. A request from the form without confirmation could carry anyone's address.
ALTER TABLE commissions ADD COLUMN contact_confirmed INTEGER NOT NULL DEFAULT 1;
UPDATE commissions SET contact_confirmed = 0
WHERE request_ip IS NOT NULL
  AND code NOT IN (SELECT confirmed_code FROM pending_requests WHERE confirmed_code IS NOT NULL);

-- Used rewards are matched by what they are (the kind, amount and words), not by the card and point
-- they sat on. Moving a reward or resizing the card then never makes a used one ready again.
CREATE TABLE loyalty_used_new (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  contact       TEXT    NOT NULL,             -- the email address, lower case
  commission_id INTEGER REFERENCES commissions (id) ON DELETE SET NULL,
  reward        TEXT    NOT NULL,             -- JSON: the reward as it was when used
  discount      INTEGER NOT NULL DEFAULT 0,   -- cents taken off the commission's price
  price_after   INTEGER,                      -- the price right after; taking it back restores only that price
  created_at    TEXT    NOT NULL
);
INSERT INTO loyalty_used_new (id, contact, commission_id, reward, discount, created_at)
  SELECT id, contact, commission_id, reward, discount, created_at FROM loyalty_used;
DROP TABLE loyalty_used;
ALTER TABLE loyalty_used_new RENAME TO loyalty_used;
CREATE INDEX loyalty_used_contact ON loyalty_used (contact);
CREATE INDEX loyalty_used_commission ON loyalty_used (commission_id);

-- When no commission is left under an address (all deleted, or moved to another address), what was
-- used under it goes too, so a client whose data was removed is not kept here by their email.
CREATE TRIGGER loyalty_forget_deleted AFTER DELETE ON commissions
WHEN NOT EXISTS (SELECT 1 FROM commissions WHERE LOWER(TRIM(client_contact)) = LOWER(TRIM(OLD.client_contact)))
BEGIN
  DELETE FROM loyalty_used WHERE contact = LOWER(TRIM(OLD.client_contact));
END;

CREATE TRIGGER loyalty_forget_moved AFTER UPDATE OF client_contact ON commissions
WHEN NOT EXISTS (SELECT 1 FROM commissions WHERE LOWER(TRIM(client_contact)) = LOWER(TRIM(OLD.client_contact)))
BEGIN
  DELETE FROM loyalty_used WHERE contact = LOWER(TRIM(OLD.client_contact));
END;

-- Points, returning clients and "find my commissions" all look commissions up by address.
CREATE INDEX commissions_contact ON commissions (LOWER(TRIM(client_contact)));

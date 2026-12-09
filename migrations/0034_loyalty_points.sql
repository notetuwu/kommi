-- Points the artist added to or took off a client's loyalty card by hand: a welcome bonus, a commission
-- from before the site, a correction. They count with the points from finished commissions.
CREATE TABLE loyalty_points (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  contact    TEXT    NOT NULL,           -- the email address, lower case
  points     INTEGER NOT NULL,           -- positive adds, negative takes off
  note       TEXT    NOT NULL DEFAULT '', -- shown to the client on the stamp
  created_at TEXT    NOT NULL
);
CREATE INDEX loyalty_points_contact ON loyalty_points (contact);

-- Forgotten together with the used rewards once no commission is left under the address.
DROP TRIGGER loyalty_forget_deleted;
DROP TRIGGER loyalty_forget_moved;

CREATE TRIGGER loyalty_forget_deleted AFTER DELETE ON commissions
WHEN NOT EXISTS (SELECT 1 FROM commissions WHERE LOWER(TRIM(client_contact)) = LOWER(TRIM(OLD.client_contact)))
BEGIN
  DELETE FROM loyalty_used WHERE contact = LOWER(TRIM(OLD.client_contact));
  DELETE FROM loyalty_points WHERE contact = LOWER(TRIM(OLD.client_contact));
END;

CREATE TRIGGER loyalty_forget_moved AFTER UPDATE OF client_contact ON commissions
WHEN NOT EXISTS (SELECT 1 FROM commissions WHERE LOWER(TRIM(client_contact)) = LOWER(TRIM(OLD.client_contact)))
BEGIN
  DELETE FROM loyalty_used WHERE contact = LOWER(TRIM(OLD.client_contact));
  DELETE FROM loyalty_points WHERE contact = LOWER(TRIM(OLD.client_contact));
END;

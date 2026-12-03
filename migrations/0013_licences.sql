-- What clients may do with a finished piece. The artist writes these once and picks one per commission.
CREATE TABLE licences (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  body TEXT NOT NULL
);

-- The one picked for a commission, as it read then, so later changes do not touch what was granted.
ALTER TABLE commissions ADD COLUMN licence_name TEXT;
ALTER TABLE commissions ADD COLUMN licence_body TEXT;
-- The secret part of the address of its public page.
ALTER TABLE commissions ADD COLUMN licence_code TEXT;
-- 1 once the client agreed to have their name and the title on that page.
ALTER TABLE commissions ADD COLUMN licence_names INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX idx_commissions_licence ON commissions (licence_code);

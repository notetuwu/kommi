-- Types whose price is agreed with the client after the request, instead of a starting price shown up front.
ALTER TABLE commission_types ADD COLUMN on_request INTEGER NOT NULL DEFAULT 0;

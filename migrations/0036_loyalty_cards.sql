-- Several loyalty cards, such as one for businesses and one for independent clients. The artist puts a
-- commission on one of them by hand; null means the standard card, the first in the settings. A card
-- that no longer exists counts as the standard card too.
ALTER TABLE commissions ADD COLUMN loyalty_card INTEGER;

-- Points changed by hand and rewards used belong to one card. Everything from before was on the only
-- card there was, which is card 1 now.
ALTER TABLE loyalty_points ADD COLUMN card INTEGER NOT NULL DEFAULT 1;
ALTER TABLE loyalty_used ADD COLUMN card INTEGER NOT NULL DEFAULT 1;

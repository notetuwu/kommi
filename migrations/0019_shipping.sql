-- Types that ship a physical item, with their shipping fee in cents (NULL: nothing is shipped).
ALTER TABLE commission_types ADD COLUMN shipping INTEGER;
-- Where a commission ships to, what shipping cost, and when it went out with which tracking number or link.
ALTER TABLE commissions ADD COLUMN shipping_address TEXT NOT NULL DEFAULT '';
ALTER TABLE commissions ADD COLUMN shipping_fee INTEGER;
ALTER TABLE commissions ADD COLUMN tracking TEXT NOT NULL DEFAULT '';
ALTER TABLE commissions ADD COLUMN shipped_at TEXT;

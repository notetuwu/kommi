-- A tip a client adds when paying online. The amount of an order or session is everything charged; this
-- is the part of it that is a tip, added to the commission's price once the payment has gone through.
ALTER TABLE paypal_orders ADD COLUMN tip INTEGER NOT NULL DEFAULT 0;
ALTER TABLE stripe_sessions ADD COLUMN tip INTEGER NOT NULL DEFAULT 0;

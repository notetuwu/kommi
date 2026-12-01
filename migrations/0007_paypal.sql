-- PayPal Checkout orders started from a tracking page. Ties each PayPal order to its commission,
-- and makes sure a captured order is recorded as a payment exactly once.
CREATE TABLE paypal_orders (
  order_id      TEXT    PRIMARY KEY,
  commission_id INTEGER NOT NULL REFERENCES commissions (id) ON DELETE CASCADE,
  amount        INTEGER NOT NULL,         -- cents
  currency      TEXT    NOT NULL,
  capture_id    TEXT    UNIQUE,           -- set once the money has been taken
  payment_id    INTEGER REFERENCES payments (id) ON DELETE SET NULL,
  created_at    TEXT    NOT NULL
);
CREATE INDEX paypal_orders_commission ON paypal_orders (commission_id);

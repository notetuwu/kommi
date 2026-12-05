-- Card payments through Stripe Checkout: each session a client starts, and the payment it became once paid.
CREATE TABLE stripe_sessions (
  session_id    TEXT    PRIMARY KEY,
  commission_id INTEGER NOT NULL REFERENCES commissions (id) ON DELETE CASCADE,
  amount        INTEGER NOT NULL,
  currency      TEXT    NOT NULL,
  payment_id    INTEGER,
  created_at    TEXT    NOT NULL
);

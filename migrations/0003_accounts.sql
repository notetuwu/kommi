-- Separate logins. The owner account's password lives in the server's .env; everyone else's is here.
CREATE TABLE users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  username       TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash  TEXT    NOT NULL DEFAULT '',  -- empty until the person has chosen a password
  is_owner       INTEGER NOT NULL DEFAULT 0,
  twofa          TEXT,                         -- two-step login state, JSON
  invite_hash    TEXT,                         -- hash of the one-time "choose your password" link
  invite_expires INTEGER,
  created_at     TEXT    NOT NULL,
  last_login_at  TEXT
);

-- Sessions now belong to an account. Existing ones are dropped, so everyone logs in again.
DROP TABLE sessions;
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

-- Two-step login moved from a site-wide setting to each account.
DELETE FROM settings WHERE key = 'twofa';

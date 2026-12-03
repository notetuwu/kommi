-- Time spent on a commission. Only the artist sees it.
CREATE TABLE work_time (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  commission_id INTEGER NOT NULL REFERENCES commissions (id) ON DELETE CASCADE,
  user_id       INTEGER REFERENCES users (id) ON DELETE SET NULL,
  started_at    TEXT    NOT NULL,
  seconds       INTEGER               -- NULL while the timer is running
);
CREATE INDEX idx_work_time_commission ON work_time (commission_id);
-- An account has at most one timer running.
CREATE UNIQUE INDEX idx_work_time_running ON work_time (user_id) WHERE seconds IS NULL;

-- When a commission was finished: the order stamps are collected in, and what a client sees when they
-- point at one. Kept by the database itself, so every way a commission is finished sets it.
ALTER TABLE commissions ADD COLUMN completed_at TEXT;
UPDATE commissions SET completed_at = COALESCE(worked_at, updated_at) WHERE status = 'completed';

-- Added as finished (by hand or from an import): its own date counts, which an import may have set.
CREATE TRIGGER commissions_completed_insert AFTER INSERT ON commissions
WHEN NEW.status = 'completed' AND NEW.completed_at IS NULL
BEGIN
  UPDATE commissions SET completed_at = NEW.created_at WHERE id = NEW.id;
END;

CREATE TRIGGER commissions_completed AFTER UPDATE OF status ON commissions
WHEN NEW.status = 'completed' AND OLD.status != 'completed'
BEGIN
  UPDATE commissions SET completed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = NEW.id;
END;

-- Taken back out of "completed": it no longer counts as finished.
CREATE TRIGGER commissions_reopened AFTER UPDATE OF status ON commissions
WHEN NEW.status != 'completed' AND OLD.status = 'completed'
BEGIN
  UPDATE commissions SET completed_at = NULL WHERE id = NEW.id;
END;

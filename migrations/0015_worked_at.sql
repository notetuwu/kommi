-- When the artist last worked on it: moved it to another stage or posted an update. Messages from the client do not count.
ALTER TABLE commissions ADD COLUMN worked_at TEXT;
UPDATE commissions SET worked_at =
  (SELECT MAX(created_at) FROM updates u WHERE u.commission_id = commissions.id AND u.author = 'artist');

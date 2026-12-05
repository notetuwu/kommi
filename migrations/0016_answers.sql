-- Answers to the artist's own questions on the request form, as JSON: [{ question, answer }].
ALTER TABLE commissions ADD COLUMN answers TEXT NOT NULL DEFAULT '[]';

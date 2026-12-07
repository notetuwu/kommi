-- An extra can ask for details: when a client adds it, they get a box to write in, under this question.
ALTER TABLE addons ADD COLUMN prompt TEXT NOT NULL DEFAULT '';

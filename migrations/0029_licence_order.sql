-- The order the artist puts their usage rights in: it is the order clients see on the request form.
ALTER TABLE licences ADD COLUMN sort INTEGER NOT NULL DEFAULT 0;
UPDATE licences SET sort = id;

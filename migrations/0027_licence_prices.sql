-- Usage rights a client can choose while requesting, and what they cost on top: a fixed amount in cents,
-- a share of the type's starting price in percent, or nothing.
ALTER TABLE licences ADD COLUMN price INTEGER NOT NULL DEFAULT 0;
ALTER TABLE licences ADD COLUMN percent INTEGER NOT NULL DEFAULT 0;
ALTER TABLE licences ADD COLUMN offered INTEGER NOT NULL DEFAULT 0;

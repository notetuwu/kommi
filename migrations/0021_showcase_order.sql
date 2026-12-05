-- Pictures, recordings and videos share one order, set by dragging them in Showcase (lower comes first), and up to
-- three can be starred to be shown at the top of the home page.
ALTER TABLE works ADD COLUMN sort INTEGER NOT NULL DEFAULT 0;
ALTER TABLE works ADD COLUMN featured INTEGER NOT NULL DEFAULT 0;
ALTER TABLE showcase_media ADD COLUMN sort INTEGER NOT NULL DEFAULT 0;
ALTER TABLE showcase_media ADD COLUMN featured INTEGER NOT NULL DEFAULT 0;
-- Newest first, as before.
UPDATE works SET sort = -CAST(strftime('%s', created_at) AS INTEGER);
UPDATE showcase_media SET sort = -CAST(strftime('%s', created_at) AS INTEGER);
-- The top of the home page keeps showing what it showed: the newest three pictures.
UPDATE works SET featured = 1 WHERE id IN (SELECT id FROM works ORDER BY id DESC LIMIT 3);

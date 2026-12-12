-- Tabs of the gallery, such as fanart, personal work or commissions, in the artist's order. A piece
-- of the portfolio is in one tab or none; deleting a tab keeps its pieces, just without a tab.
CREATE TABLE gallery_tabs (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT    NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE works ADD COLUMN tab_id INTEGER REFERENCES gallery_tabs (id) ON DELETE SET NULL;
ALTER TABLE showcase_media ADD COLUMN tab_id INTEGER REFERENCES gallery_tabs (id) ON DELETE SET NULL;

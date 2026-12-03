-- Spots a client marked on a preview picture when asking for changes. x and y are shares of its width and height.
CREATE TABLE pins (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  image_id INTEGER NOT NULL REFERENCES update_images (id) ON DELETE CASCADE,
  number   INTEGER NOT NULL,            -- counted over all pictures of the update, as the client placed them
  x        REAL    NOT NULL,
  y        REAL    NOT NULL,
  note     TEXT    NOT NULL,
  done     INTEGER NOT NULL DEFAULT 0   -- ticked off by the artist
);
CREATE INDEX idx_pins_image ON pins (image_id);

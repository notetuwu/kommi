-- Example pictures of a commission type, shown when a client picks it on the request form. They are
-- stored like the pictures of the portfolio; this column says which type one belongs to. NULL: it is
-- a piece of the portfolio.
ALTER TABLE works ADD COLUMN example_of INTEGER;

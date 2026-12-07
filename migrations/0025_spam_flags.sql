-- Why a request looks suspicious (a list of reasons from shared/suspicion.ts), worked out as it arrives.
ALTER TABLE commissions ADD COLUMN flags TEXT NOT NULL DEFAULT '[]';
-- The waitlist: where a place came from, and whether its address was confirmed from the inbox. Places from
-- before this count as confirmed.
ALTER TABLE waitlist ADD COLUMN ip TEXT;
ALTER TABLE waitlist ADD COLUMN confirmed INTEGER NOT NULL DEFAULT 1;

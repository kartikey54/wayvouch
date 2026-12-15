CREATE TABLE IF NOT EXISTS clicks (
  click_id TEXT PRIMARY KEY,
  ts INTEGER NOT NULL,
  day TEXT NOT NULL,
  offer_id TEXT NOT NULL,
  agent_id TEXT,            -- null when the agent token was missing or invalid
  visitor_hash TEXT NOT NULL, -- salted daily hash, not reversible to an address
  affiliate_status TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS clicks_offer_day ON clicks (offer_id, day);
CREATE INDEX IF NOT EXISTS clicks_agent ON clicks (agent_id);

CREATE TABLE IF NOT EXISTS conversions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  click_id TEXT NOT NULL,
  ts INTEGER NOT NULL,
  event TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL,
  UNIQUE (click_id, event)
);

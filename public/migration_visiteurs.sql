CREATE TABLE IF NOT EXISTS visiteurs (
  visitor_id TEXT PRIMARY KEY,
  first_seen TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS visiteurs_first_seen_idx
  ON visiteurs (first_seen);

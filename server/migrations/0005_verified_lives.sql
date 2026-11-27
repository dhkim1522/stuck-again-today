CREATE TABLE verified_lives (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL,
  ruleset TEXT NOT NULL,
  markets TEXT NOT NULL,
  state TEXT NOT NULL,
  seq INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 0,
  pending TEXT,
  pending_at INTEGER,
  last_input TEXT,
  created_at INTEGER NOT NULL,
  completed_at INTEGER,
  final_net_worth INTEGER
);

CREATE TABLE verified_life_inputs (
  run_id TEXT NOT NULL REFERENCES verified_lives(id),
  seq INTEGER NOT NULL,
  input TEXT NOT NULL,
  PRIMARY KEY (run_id, seq)
);

CREATE TRIGGER log_verified_life_input AFTER UPDATE OF seq ON verified_lives
WHEN NEW.seq = OLD.seq + 1
BEGIN
  INSERT INTO verified_life_inputs VALUES (NEW.id, NEW.seq, NEW.last_input);
END;

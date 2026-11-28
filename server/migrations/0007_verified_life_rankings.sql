ALTER TABLE verified_lives ADD COLUMN ranked_at INTEGER;

CREATE TABLE verified_life_rankings (
  ruleset TEXT NOT NULL,
  markets TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  run_id TEXT NOT NULL UNIQUE REFERENCES verified_lives(id) ON DELETE CASCADE,
  final_net_worth INTEGER NOT NULL,
  ranked_at INTEGER NOT NULL,
  PRIMARY KEY (ruleset, markets, user_id)
);

CREATE INDEX verified_life_rankings_by_score
  ON verified_life_rankings(ruleset, markets, final_net_worth DESC, ranked_at, run_id);
CREATE INDEX verified_life_rankings_by_user ON verified_life_rankings(user_id);

-- Updating a run and its account's best score is atomic. Existing claims have no ranked_at.
CREATE TRIGGER record_verified_life_ranking AFTER UPDATE OF ranked_at ON verified_lives
WHEN OLD.ranked_at IS NULL AND NEW.ranked_at IS NOT NULL AND NEW.claimed_user_id IS NOT NULL
  AND NEW.completed_at IS NOT NULL AND NEW.final_net_worth IS NOT NULL
BEGIN
  INSERT INTO verified_life_rankings(ruleset, markets, user_id, run_id, final_net_worth, ranked_at)
  VALUES (NEW.ruleset, NEW.markets, NEW.claimed_user_id, NEW.id, NEW.final_net_worth, NEW.ranked_at)
  ON CONFLICT (ruleset, markets, user_id) DO UPDATE SET
    run_id=excluded.run_id, final_net_worth=excluded.final_net_worth, ranked_at=excluded.ranked_at
  WHERE excluded.final_net_worth > verified_life_rankings.final_net_worth
    OR (excluded.final_net_worth = verified_life_rankings.final_net_worth
      AND (excluded.ranked_at, excluded.run_id) < (verified_life_rankings.ranked_at, verified_life_rankings.run_id));
END;

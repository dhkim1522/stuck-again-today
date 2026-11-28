ALTER TABLE verified_lives ADD COLUMN claimed_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL;

-- Keep the time of the one-time claim if its account is deleted.
ALTER TABLE verified_lives ADD COLUMN claimed_at INTEGER;

CREATE INDEX verified_lives_claimed_user ON verified_lives(claimed_user_id) WHERE claimed_user_id IS NOT NULL;

-- T27: cha mẹ (cấm cận huyết) và nhịp được sinh lứa tiếp theo.
ALTER TABLE game_individuals ADD COLUMN IF NOT EXISTS parents integer[] NOT NULL DEFAULT '{}';
ALTER TABLE game_individuals ADD COLUMN IF NOT EXISTS next_breed_tick integer NOT NULL DEFAULT 0;

ALTER TABLE game_individuals ADD COLUMN IF NOT EXISTS last_migration_tick integer NOT NULL DEFAULT -1000;

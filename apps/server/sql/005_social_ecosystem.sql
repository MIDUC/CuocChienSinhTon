ALTER TABLE game_worlds ADD COLUMN IF NOT EXISTS social_policy text NOT NULL DEFAULT 'balanced';
ALTER TABLE game_worlds ADD COLUMN IF NOT EXISTS social_migration boolean NOT NULL DEFAULT true;
ALTER TABLE game_worlds ADD COLUMN IF NOT EXISTS social_seq integer NOT NULL DEFAULT 1;
CREATE TABLE IF NOT EXISTS game_social_groups (
 account_id uuid NOT NULL REFERENCES game_worlds(account_id) ON DELETE CASCADE,
 tile_id integer NOT NULL,species_id integer NOT NULL,population integer NOT NULL,leader_id integer,
 cohesion integer NOT NULL,morale integer NOT NULL,hungry integer NOT NULL,young integer NOT NULL,
 workers integer NOT NULL,guards integer NOT NULL,carers integer NOT NULL,shared integer NOT NULL,
 work_bonus integer NOT NULL,births integer NOT NULL,deaths integer NOT NULL,
 PRIMARY KEY(account_id,tile_id,species_id)
);
CREATE TABLE IF NOT EXISTS game_relations (
 account_id uuid NOT NULL REFERENCES game_worlds(account_id) ON DELETE CASCADE,
 relation_key text NOT NULL,tile_a integer NOT NULL,tile_b integer NOT NULL,species_a integer NOT NULL,species_b integer NOT NULL,
 bond integer NOT NULL,tension integer NOT NULL,meetings integer NOT NULL,shared integer NOT NULL,trade integer NOT NULL,
 hunts_a integer NOT NULL,hunts_b integer NOT NULL,last_tick integer NOT NULL,
 PRIMARY KEY(account_id,relation_key)
);
ALTER TABLE game_relations ADD COLUMN IF NOT EXISTS relation_order integer NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS game_social_events (
 account_id uuid NOT NULL REFERENCES game_worlds(account_id) ON DELETE CASCADE,
 seq integer NOT NULL,tick integer NOT NULL,tile_id integer NOT NULL,kind text NOT NULL,
 species_a integer NOT NULL,species_b integer,amount integer NOT NULL,unit_id integer,
 PRIMARY KEY(account_id,seq)
);

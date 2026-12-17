-- Dữ liệu chơi thật; khóa cá thể/loài/ô là (tài khoản, mã cục bộ).
-- Cấu hình tĩnh ở file; chỉ tóm tắt trận được dùng JSON.
CREATE TABLE IF NOT EXISTS game_accounts (
  id uuid PRIMARY KEY,
  username text NOT NULL UNIQUE,
  display_name text NOT NULL,
  password_hash text NOT NULL,
  created_at bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS game_sessions (
  token_hash text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES game_accounts(id) ON DELETE CASCADE,
  expires_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS game_session_expiry ON game_sessions(expires_at);
CREATE TABLE IF NOT EXISTS game_worlds (
  account_id uuid PRIMARY KEY REFERENCES game_accounts(id) ON DELETE CASCADE,
  seed bigint NOT NULL,
  tick integer NOT NULL DEFAULT 0,
  player_level integer NOT NULL DEFAULT 1,
  faith bigint NOT NULL DEFAULT 0,
  faith_carry integer NOT NULL DEFAULT 0,
  next_id integer NOT NULL DEFAULT 1,
  last_tick_at bigint NOT NULL,
  version integer NOT NULL DEFAULT 0,
  xp integer NOT NULL DEFAULT 0,
  pve_level integer NOT NULL DEFAULT 0,
  speed_until bigint NOT NULL DEFAULT 0,
  speed_mult integer NOT NULL DEFAULT 1,
  speed_budget bigint NOT NULL DEFAULT 0,
  pity integer[] NOT NULL DEFAULT '{0,0,0}',
  defense integer[] NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS game_species (
  account_id uuid NOT NULL REFERENCES game_worlds(account_id) ON DELETE CASCADE,
  id integer NOT NULL,
  name text NOT NULL,
  base_stats integer[] NOT NULL,
  sex_mode text NOT NULL,
  look integer[] NOT NULL,
  born integer NOT NULL,
  deaths integer[] NOT NULL,
  PRIMARY KEY(account_id,id)
);
CREATE TABLE IF NOT EXISTS game_tiles (
  account_id uuid NOT NULL REFERENCES game_worlds(account_id) ON DELETE CASCADE,
  id integer NOT NULL,
  x integer NOT NULL,
  y integer NOT NULL,
  terrain text NOT NULL,
  capacity integer NOT NULL,
  resources integer[] NOT NULL,
  level integer NOT NULL DEFAULT 1,
  building text,
  building_state integer[] NOT NULL DEFAULT '{}',
  PRIMARY KEY(account_id,id),
  UNIQUE(account_id,x,y)
);
CREATE TABLE IF NOT EXISTS game_individuals (
  account_id uuid NOT NULL,
  id integer NOT NULL,
  species_id integer NOT NULL,
  tile_id integer NOT NULL,
  seed bigint NOT NULL,
  name text,
  age integer NOT NULL,
  level integer NOT NULL,
  xp integer NOT NULL,
  hp integer NOT NULL,
  hunger integer NOT NULL,
  food_store integer NOT NULL,
  flags integer NOT NULL,
  genes text[] NOT NULL,
  stats integer[] NOT NULL,
  counters integer[] NOT NULL,
  look integer[] NOT NULL,
  equipment text[] NOT NULL,
  PRIMARY KEY(account_id,id),
  FOREIGN KEY(account_id,species_id) REFERENCES game_species(account_id,id) ON DELETE CASCADE,
  FOREIGN KEY(account_id,tile_id) REFERENCES game_tiles(account_id,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS game_individuals_tile ON game_individuals(account_id,tile_id);
CREATE TABLE IF NOT EXISTS game_items (
  account_id uuid NOT NULL REFERENCES game_worlds(account_id) ON DELETE CASCADE,
  code text NOT NULL,
  qty bigint NOT NULL CHECK(qty >= 0),
  PRIMARY KEY(account_id,code)
);
CREATE TABLE IF NOT EXISTS game_souls (
  account_id uuid NOT NULL REFERENCES game_worlds(account_id) ON DELETE CASCADE,
  id integer NOT NULL,
  species_id integer NOT NULL,
  seed bigint NOT NULL,
  name text,
  flags integer NOT NULL,
  genes text[] NOT NULL,
  stats integer[] NOT NULL,
  look integer[] NOT NULL,
  expires_at bigint,
  PRIMARY KEY(account_id,id)
);
CREATE TABLE IF NOT EXISTS game_battles (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES game_accounts(id),
  opponent_id uuid REFERENCES game_accounts(id),
  kind text NOT NULL,
  seed bigint NOT NULL,
  summary jsonb NOT NULL,
  created_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS game_battle_owner ON game_battles(account_id,created_at DESC);
CREATE TABLE IF NOT EXISTS game_challenges (
  id uuid PRIMARY KEY,
  challenger uuid NOT NULL REFERENCES game_accounts(id),
  defender uuid NOT NULL REFERENCES game_accounts(id),
  status text NOT NULL DEFAULT 'pending',
  tile_id integer NOT NULL,
  created_at bigint NOT NULL,
  expires_at bigint NOT NULL,
  battle_id uuid REFERENCES game_battles(id),
  CHECK(challenger <> defender)
);
CREATE INDEX IF NOT EXISTS game_challenge_pending ON game_challenges(status,expires_at);
CREATE TABLE IF NOT EXISTS game_commands (
  account_id uuid NOT NULL REFERENCES game_accounts(id) ON DELETE CASCADE,
  id uuid NOT NULL,
  created_at bigint NOT NULL,
  PRIMARY KEY(account_id,id)
);

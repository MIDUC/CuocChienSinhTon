-- Lược đồ ban đầu. Dữ liệu tĩnh (gene, chỉ số, vật phẩm, công trình) KHÔNG nằm ở đây, mà ở /config/*.json.
-- Mảng chỉ số: int[] số nguyên ×100, thứ tự theo STAT_KEYS (packages/shared/src/stats.ts), chỉ thêm vào cuối.
-- Gene: text[] các phần tử "MÃ:bậc", gene ẩn có tiền tố "!" (vd '{HT001:1,TA015:2,!BD007:1}').

CREATE TABLE players (
  id            bigserial PRIMARY KEY,
  name          text NOT NULL,
  level         int NOT NULL DEFAULT 1,
  faith_points  numeric(12,2) NOT NULL DEFAULT 0,          -- Điểm Tín Ngưỡng
  last_tick_at  timestamptz NOT NULL DEFAULT now(),       -- dùng để tính bù offline
  speedup_until timestamptz,                              -- đang gia tốc ×2/×3
  speedup_mult  smallint NOT NULL DEFAULT 1,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE species (
  id          bigserial PRIMARY KEY,
  player_id   bigint NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  name        text NOT NULL,
  base_stats  int[] NOT NULL,                             -- gốc loài ×100
  look        smallint[] NOT NULL,                        -- nét dáng gốc của loài (LOOK_KEYS)
  born_count  int NOT NULL DEFAULT 0,
  death_counts int[] NOT NULL DEFAULT '{0,0,0,0,0}',      -- chiến đấu, bị săn, đói, già, môi trường
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tiles (
  id          bigserial PRIMARY KEY,
  x           int NOT NULL,
  y           int NOT NULL,
  owner_id    bigint REFERENCES players(id) ON DELETE SET NULL,
  terrain     smallint NOT NULL,                          -- loại ô, định nghĩa trong cấu hình
  level       smallint NOT NULL DEFAULT 1,
  capacity    int NOT NULL,                               -- sức chứa ×100 (so với Σ SIZ)
  resources   int[] NOT NULL DEFAULT '{}',                -- lượng hiện có theo thứ tự tài nguyên trong cấu hình
  UNIQUE (x, y)
);
CREATE INDEX tiles_owner ON tiles(owner_id);

CREATE TABLE individuals (
  id          bigserial PRIMARY KEY,
  species_id  bigint NOT NULL REFERENCES species(id) ON DELETE CASCADE,
  tile_id     bigint REFERENCES tiles(id) ON DELETE SET NULL,
  name        text,
  age_ticks   int NOT NULL DEFAULT 0,
  level       smallint NOT NULL DEFAULT 1,
  xp          int NOT NULL DEFAULT 0,
  hp          int NOT NULL,                               -- ×100
  hunger      smallint NOT NULL DEFAULT 0,                -- số nhịp đói liên tiếp
  flags       smallint NOT NULL DEFAULT 0,                -- bit: 1 sinh sản bật, 2 bảo vệ, 4 anh hùng
  genes       text[] NOT NULL,
  stats       int[] NOT NULL,                             -- tính sẵn ×100
  counters    int[] NOT NULL DEFAULT '{0,0,0,0,0,0,0,0}', -- theo COUNTER_KEYS
  look        smallint[] NOT NULL DEFAULT '{5,100,100,0}'  -- nét dáng theo LOOK_KEYS: cong lưng, dài chi, cỡ đầu, độ sáng
);
CREATE INDEX individuals_species ON individuals(species_id);
CREATE INDEX individuals_tile ON individuals(tile_id);

CREATE TABLE souls (
  id          bigserial PRIMARY KEY,
  player_id   bigint NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  species_id  bigint REFERENCES species(id) ON DELETE SET NULL,
  name        text,
  genes       text[] NOT NULL,
  died_at     timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz                                -- NULL = không hết hạn (Bất tử linh hồn, Lăng Mộ)
);

CREATE TABLE inventory (
  player_id   bigint NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  item_code   text NOT NULL,                              -- mã vật phẩm trong cấu hình
  qty         int NOT NULL DEFAULT 0,
  PRIMARY KEY (player_id, item_code)
);

CREATE TABLE buildings (
  id          bigserial PRIMARY KEY,
  tile_id     bigint NOT NULL REFERENCES tiles(id) ON DELETE CASCADE,
  code        text NOT NULL,                              -- vd CT001, trong config/buildings.json
  level       smallint NOT NULL DEFAULT 1,
  state       int[] NOT NULL DEFAULT '{}'
);

CREATE TABLE gacha_state (
  player_id   bigint NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  ticket      text NOT NULL,                              -- '10', '100', '1000'
  pity        int NOT NULL DEFAULT 0,                     -- số lần quay chưa ra món hiếm
  PRIMARY KEY (player_id, ticket)
);

CREATE TABLE challenges (
  id           bigserial PRIMARY KEY,
  challenger   bigint NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  defender     bigint NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  status       text NOT NULL DEFAULT 'pending',           -- pending | accepted | declined | expired | done
  created_at   timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz NOT NULL DEFAULT now() + interval '24 hours',  -- hết hạn thì hoàn vé
  battle_id    bigint
);

-- Ngắn hạn: dọn định kỳ. Client phát lại từ seed + chỉ số, JSON chỉ là tóm tắt.
CREATE TABLE battles (
  id          bigserial PRIMARY KEY,
  kind        text NOT NULL,                              -- pvp | pve | territory
  seed        bigint NOT NULL,
  summary     jsonb NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX battles_created ON battles(created_at);

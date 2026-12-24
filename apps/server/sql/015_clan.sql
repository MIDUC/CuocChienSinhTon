-- Bộ lạc bản từng người dân. Cả trạng thái là một dãy byte do src/clan/codec.ts ghi (có số phiên bản ở đầu), không truy vấn được bên trong.
-- Các cột còn lại chỉ để xem nhanh và khóa dòng.
CREATE TABLE IF NOT EXISTS game_clans (
  account_id uuid PRIMARY KEY REFERENCES game_accounts(id) ON DELETE CASCADE,
  name text NOT NULL,
  year integer NOT NULL,
  last_year_at bigint NOT NULL,
  tier integer NOT NULL,
  population integer NOT NULL,
  version integer NOT NULL,
  state bytea NOT NULL
);

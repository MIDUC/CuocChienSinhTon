-- Bộ lạc máy, bảng xếp hạng và tin giang hồ.
-- npc phân biệt bộ lạc máy với người chơi thật. Tài khoản của chúng có tên bắt đầu bằng "#" (người thật không đặt được) và không đăng nhập được.
ALTER TABLE game_clans ADD COLUMN IF NOT EXISTS npc boolean NOT NULL DEFAULT false;
ALTER TABLE game_clans ADD COLUMN IF NOT EXISTS npc_pace smallint NOT NULL DEFAULT 0;
ALTER TABLE game_clans ADD COLUMN IF NOT EXISTS next_visit_at bigint;
-- Tóm tắt ghi mỗi lần lưu, để xếp hạng không phải mở từng bộ lạc.
ALTER TABLE game_clans ADD COLUMN IF NOT EXISTS power integer NOT NULL DEFAULT 0;
ALTER TABLE game_clans ADD COLUMN IF NOT EXISTS best_realm smallint NOT NULL DEFAULT 0;
ALTER TABLE game_clans ADD COLUMN IF NOT EXISTS seen_rank integer;
ALTER TABLE game_clans ADD COLUMN IF NOT EXISTS seen_rank_at bigint NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS game_clans_power ON game_clans (power DESC, account_id);
CREATE INDEX IF NOT EXISTS game_clans_visit ON game_clans (next_visit_at) WHERE npc;
CREATE TABLE IF NOT EXISTS game_news (
  id bigserial PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES game_accounts(id) ON DELETE CASCADE,
  kind smallint NOT NULL, -- 0 lên cấp bộ lạc, 1 có người đầu tiên đạt cảnh giới
  n smallint NOT NULL,
  created_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS game_news_time ON game_news (created_at);

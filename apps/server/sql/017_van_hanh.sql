-- Vận hành: khóa tài khoản, nhật ký quản trị, dọn mã yêu cầu cũ.
ALTER TABLE game_accounts ADD COLUMN IF NOT EXISTS locked_at bigint;
CREATE INDEX IF NOT EXISTS game_commands_created ON game_commands(created_at);
CREATE INDEX IF NOT EXISTS game_clans_active ON game_clans(last_year_at);
CREATE INDEX IF NOT EXISTS game_sessions_account ON game_sessions(account_id);
CREATE TABLE IF NOT EXISTS game_admin_log (
  id bigserial PRIMARY KEY,
  username text NOT NULL,
  action text NOT NULL,
  note text NOT NULL,
  created_at bigint NOT NULL
);

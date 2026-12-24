-- Chợ đen giữa các bộ lạc. Hàng hoặc bạc của lệnh đã được giữ sẵn khi đăng, nên khớp lệnh không cần đụng tới bộ lạc của người kia.
CREATE TABLE IF NOT EXISTS game_market (
  id bigserial PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES game_accounts(id) ON DELETE CASCADE,
  side smallint NOT NULL, -- 0 bán, 1 mua
  good smallint NOT NULL,
  price integer NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  fee smallint NOT NULL, -- % phí lúc đăng
  day integer NOT NULL,  -- ngày game lúc đăng, để trả lại hạn mức nếu hủy trong ngày
  expires_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS game_market_book ON game_market (good, side, price, id);
CREATE INDEX IF NOT EXISTS game_market_owner ON game_market (account_id);
-- Tiền và hàng chờ nhận: chủ lệnh nhận khi vào game lần sau.
CREATE TABLE IF NOT EXISTS game_market_inbox (
  id bigserial PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES game_accounts(id) ON DELETE CASCADE,
  silver bigint NOT NULL, -- ×100
  good smallint NOT NULL,
  amount integer NOT NULL
);
CREATE INDEX IF NOT EXISTS game_market_inbox_owner ON game_market_inbox (account_id);

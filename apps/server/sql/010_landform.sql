-- T28: địa hình ô nhỏ người chơi tự vẽ (100 số mỗi ô; -1 = giữ địa hình gốc; rỗng = chưa vẽ).
ALTER TABLE game_tiles ADD COLUMN IF NOT EXISTS edits smallint[] NOT NULL DEFAULT '{}';

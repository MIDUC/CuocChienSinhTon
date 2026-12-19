-- Chỉ xác định ô khi bên thách thắng. Giữ nguyên lịch sử cũ.
ALTER TABLE game_challenges ALTER COLUMN tile_id DROP NOT NULL;

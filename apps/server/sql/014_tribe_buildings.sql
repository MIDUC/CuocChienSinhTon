-- Đất của bộ lạc: mỗi ô một số nguyên, xem src/tribe/land.ts. Cột homes giữ tổng chỗ ở suy ra từ các ô.
ALTER TABLE game_tribes ADD COLUMN IF NOT EXISTS cells integer[] NOT NULL DEFAULT '{}';
ALTER TABLE game_tribes ADD COLUMN IF NOT EXISTS work integer NOT NULL DEFAULT 0;
ALTER TABLE game_tribes ADD COLUMN IF NOT EXISTS steward boolean NOT NULL DEFAULT true;

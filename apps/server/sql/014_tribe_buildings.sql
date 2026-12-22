-- Cấp của từng loại công trình thường, thứ tự theo BUILDINGS trong src/tribe/rules.ts.
ALTER TABLE game_tribes ADD COLUMN IF NOT EXISTS buildings integer[] NOT NULL DEFAULT '{}';

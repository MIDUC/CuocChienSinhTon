-- Khóa gene là dữ liệu cá thể, không đưa vào cấu hình gene chung.
ALTER TABLE game_individuals ADD COLUMN IF NOT EXISTS locked_gene text;
ALTER TABLE game_souls ADD COLUMN IF NOT EXISTS locked_gene text;

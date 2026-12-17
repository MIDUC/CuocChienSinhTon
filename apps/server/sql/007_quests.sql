-- Nhiệm vụ: bộ đếm trọn đời (thứ tự PROGRESS_KEYS chỉ thêm cuối), mốc đầu ngày, điểm danh, cốt truyện.
ALTER TABLE game_worlds ADD COLUMN IF NOT EXISTS progress integer[] NOT NULL DEFAULT '{}';
ALTER TABLE game_worlds ADD COLUMN IF NOT EXISTS quest_day integer NOT NULL DEFAULT -1;
ALTER TABLE game_worlds ADD COLUMN IF NOT EXISTS quest_base integer[] NOT NULL DEFAULT '{}';
ALTER TABLE game_worlds ADD COLUMN IF NOT EXISTS quest_claimed integer NOT NULL DEFAULT 0;
ALTER TABLE game_worlds ADD COLUMN IF NOT EXISTS story_step integer NOT NULL DEFAULT 0;
ALTER TABLE game_worlds ADD COLUMN IF NOT EXISTS checkin_day integer NOT NULL DEFAULT -1;
ALTER TABLE game_worlds ADD COLUMN IF NOT EXISTS checkin_streak integer NOT NULL DEFAULT 0;

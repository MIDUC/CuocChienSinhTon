-- Lưới 10×10 ô nhỏ: công trình và tổ. Mỗi plot 8 số nguyên (id, loại, cx, cy, cỡ, chủ, cấp, mốc) trong plot_ints,
-- mã tương ứng ở plot_codes. Cột building cũ chỉ còn để nạp dữ liệu trước bản này.
ALTER TABLE game_tiles ADD COLUMN IF NOT EXISTS plot_ints integer[] NOT NULL DEFAULT '{}';
ALTER TABLE game_tiles ADD COLUMN IF NOT EXISTS plot_codes text[] NOT NULL DEFAULT '{}';

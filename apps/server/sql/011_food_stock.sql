-- T29: kho thức ăn của ô (×100) theo thứ tự CO, DA, NUOC, SANG, XAC, THIT; ăn không hết thì cộng dồn.
ALTER TABLE game_tiles ADD COLUMN IF NOT EXISTS food_stock integer[] NOT NULL DEFAULT '{}';

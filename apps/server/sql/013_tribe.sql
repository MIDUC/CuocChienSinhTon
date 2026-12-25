-- Bộ lạc tu tiên: dân thường là một mảng số đếm (thứ tự theo groupIndex trong src/tribe/tribe.ts), không ghi từng người.
CREATE TABLE IF NOT EXISTS game_tribes (
  account_id uuid PRIMARY KEY REFERENCES game_accounts(id) ON DELETE CASCADE,
  name text NOT NULL,
  seed bigint NOT NULL,
  year integer NOT NULL,
  last_year_at bigint NOT NULL,
  tier integer NOT NULL,
  people integer[] NOT NULL,
  next_id integer NOT NULL,
  homes integer NOT NULL,
  food bigint NOT NULL,
  wood bigint NOT NULL,
  stone bigint NOT NULL,
  jobs integer[] NOT NULL DEFAULT '{}',
  fate integer NOT NULL,
  report bigint[] NOT NULL DEFAULT '{}',
  events integer[] NOT NULL DEFAULT '{}',
  version integer NOT NULL DEFAULT 0
);
-- Chỉ người có tên mới có dòng riêng, tối đa 200 người một bộ lạc.
CREATE TABLE IF NOT EXISTS game_tribe_named (
  account_id uuid NOT NULL REFERENCES game_tribes(account_id) ON DELETE CASCADE,
  id integer NOT NULL,
  root integer NOT NULL,
  element integer NOT NULL,
  realm integer NOT NULL,
  born integer NOT NULL,
  PRIMARY KEY(account_id,id)
);

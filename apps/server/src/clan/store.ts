/** Đọc và ghi một bộ lạc. Mọi đường lưu đều qua đây để bảng xếp hạng và tin giang hồ luôn khớp. */
import type { Sql } from "../db.js";
import { strengthOf } from "./army.js";
import { decode, encode } from "./codec.js";
import type { StoredClan } from "./play.js";

/** Từ cảnh giới Kim Đan mới đáng lên tin. */
const NEWS_REALM = 3;
export async function loadClan(sql: Sql, account: string): Promise<StoredClan | undefined> {
  const row = (await sql.query("SELECT name,last_year_at,version,state FROM game_clans WHERE account_id=$1 FOR UPDATE", [account])).rows[0];
  return row && { ...decode(row.state as Uint8Array), name: row.name, lastYearAt: Number(row.last_year_at), version: row.version };
}
/** `quiet`: đang tính bù chuyện cũ thì không đăng tin như vừa xảy ra. */
export async function saveClan(sql: Sql, account: string, s: StoredClan, now: number, quiet = false): Promise<void> {
  const t = s.clan, before = (await sql.query("SELECT tier,best_realm FROM game_clans WHERE account_id=$1", [account])).rows[0], realm = Math.max(before?.best_realm ?? 0, t.people.reduce((n, p) => Math.max(n, p.realm), 0));
  await sql.query("UPDATE game_clans SET year=$2,last_year_at=$3,tier=$4,population=$5,version=$6,state=$7,power=$8,best_realm=$9 WHERE account_id=$1",
    [account, t.year, s.lastYearAt, t.tier, t.people.length, ++s.version, Buffer.from(encode(t, s.report)), strengthOf(t), realm]);
  if (quiet || !before) return;
  if (t.tier > before.tier) await sql.query("INSERT INTO game_news(account_id,kind,n,created_at) VALUES($1,0,$2,$3)", [account, t.tier, now]);
  if (realm > before.best_realm && realm >= NEWS_REALM) await sql.query("INSERT INTO game_news(account_id,kind,n,created_at) VALUES($1,1,$2,$3)", [account, realm, now]);
}

/** Chợ đen trong DB. Gọi bên trong giao dịch đã khóa bộ lạc của người thao tác; không bao giờ khóa bộ lạc của người khác. */
import type { Sql } from "../db.js";
import { GameError } from "../game/model.js";
import { integer, object } from "../game/validation.js";
import { GOODS } from "./catalog.js";
import { feeOf, gameDay, marketView, merchantPct, refund, trade, type Best, type MarketView, type Order, type Side, type TradeInput, type TradeResult } from "./market.js";
import type { StoredClan } from "./play.js";
import * as R from "./rules.js";

const SIDES: readonly Side[] = ["sell", "buy"], DAY_MS = 86400000;
const order = (r: any): Order => ({ id: Number(r.id), side: SIDES[r.side]!, good: r.good, price: r.price, amount: r.amount, day: r.day, expiresAt: Number(r.expires_at) });
export type MarketAction = ({ type: "trade" } & TradeInput) | { type: "cancel"; id: number };
export function parseMarket(input: unknown): MarketAction {
  const o = object(input);
  if (o.type === "cancel") return { type: "cancel", id: integer(o.id) };
  if (o.type !== "trade" || (o.side !== "buy" && o.side !== "sell") || typeof o.post !== "boolean") throw new GameError("Thao tác không hợp lệ.");
  return { type: "trade", side: o.side, good: integer(o.good, 0, GOODS.length - 1), count: integer(o.count, 1, R.MARKET_MAX_COUNT), price: integer(o.price, 1, 1000), post: o.post };
}
/** Nhận bạc và hàng từ các lệnh đã khớp lúc vắng. true nếu có gì mới. */
export async function collect(tx: Sql, account: string, s: StoredClan): Promise<boolean> {
  const { rows } = await tx.query("DELETE FROM game_market_inbox WHERE account_id=$1 RETURNING silver,good,amount", [account]);
  for (const r of rows) { const silver = Number(r.silver); s.clan.silver += silver; s.clan.goods[r.good]! += r.amount * R.CENT; s.report.totals.market += silver; }
  return rows.length > 0;
}
const crowd = async (tx: Sql, now: number): Promise<number> => merchantPct(Number((await tx.query("SELECT COUNT(*) AS n FROM game_clans WHERE last_year_at>$1 AND NOT npc", [now - R.MARKET_DAYS * DAY_MS])).rows[0]!.n));
/** Trả lại các lệnh của mình đã hết hạn. */
export async function expire(tx: Sql, account: string, s: StoredClan, now: number): Promise<boolean> {
  const { rows } = await tx.query("DELETE FROM game_market WHERE account_id=$1 AND expires_at<=$2 RETURNING *", [account, now]);
  for (const r of rows) refund(s.clan, order(r)); return rows.length > 0;
}
export async function view(tx: Sql, account: string, s: StoredClan, now: number): Promise<MarketView> {
  const best = (await tx.query(`SELECT m.good,m.side,m.price,SUM(m.amount) AS n FROM game_market m JOIN
    (SELECT good,side,CASE WHEN side=0 THEN MIN(price) ELSE MAX(price) END AS price FROM game_market WHERE account_id<>$1 AND expires_at>$2 GROUP BY good,side) b ON b.good=m.good AND b.side=m.side AND b.price=m.price
    WHERE m.account_id<>$1 AND m.expires_at>$2 GROUP BY m.good,m.side,m.price`, [account, now])).rows.map((r): Best => ({ good: r.good, side: SIDES[r.side]!, price: r.price, count: Number(r.n) }));
  const mine = (await tx.query("SELECT * FROM game_market WHERE account_id=$1 ORDER BY id", [account])).rows.map(order);
  return marketView(s.clan, best, mine, await crowd(tx, now), true);
}
export async function run(tx: Sql, account: string, s: StoredClan, a: MarketAction, now: number): Promise<TradeResult | null> {
  if (a.type === "cancel") {
    const row = (await tx.query("DELETE FROM game_market WHERE id=$1 AND account_id=$2 RETURNING *", [a.id, account])).rows[0]; if (!row) throw new GameError("Lệnh này đã khớp hết hoặc đã hủy.", 404);
    refund(s.clan, order(row)); return null;
  }
  // Mỗi món hàng chỉ một người khớp lệnh một lúc, nên không bán trùng. Lệnh đang được chủ hủy thì bỏ qua, nên không chờ chéo nhau.
  await tx.query("SELECT pg_advisory_xact_lock(7016,$1::int)", [a.good]);
  const side = SIDES.indexOf(a.side), other = 1 - side;
  const rows = (await tx.query(`SELECT * FROM game_market WHERE good=$1 AND side=$2 AND account_id<>$3 AND expires_at>$4 AND price${a.side === "buy" ? "<=" : ">="}$5 ORDER BY price ${a.side === "buy" ? "ASC" : "DESC"},id LIMIT ${R.MARKET_DEPTH} FOR UPDATE SKIP LOCKED`, [a.good, other, account, now, a.price])).rows;
  const own = Number((await tx.query("SELECT COUNT(*) AS n FROM game_market WHERE account_id=$1", [account])).rows[0]!.n);
  const out = trade(s.clan, a, rows.map((r) => ({ id: Number(r.id), price: r.price, left: r.amount })), await crowd(tx, now), own);
  for (const d of out.deals) if (d.id) {
    const row = rows.find((r) => Number(r.id) === d.id)!;
    if (row.amount === d.n) await tx.query("DELETE FROM game_market WHERE id=$1", [d.id]); else await tx.query("UPDATE game_market SET amount=amount-$2 WHERE id=$1", [d.id, d.n]);
    await tx.query("INSERT INTO game_market_inbox(account_id,silver,good,amount) VALUES($1,$2,$3,$4)", [row.account_id, a.side === "buy" ? d.n * d.price * (R.CENT - row.fee) : 0, a.good, a.side === "buy" ? 0 : d.n]);
  }
  if (out.posted) await tx.query("INSERT INTO game_market(account_id,side,good,price,amount,fee,day,expires_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8)", [account, side, a.good, a.price, out.posted, feeOf(s.clan), gameDay(s.clan), now + R.MARKET_DAYS * DAY_MS]);
  return out;
}

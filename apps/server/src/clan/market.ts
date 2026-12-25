/** Chợ đen, phần không đụng DB: khung giá, hạn mức, thương nhân, khớp lệnh. Lệnh của người khác do nơi gọi đưa vào. */
import { GameError } from "../game/model.js";
import { GOODS, SPIRIT_STONE, TIER_NAMES } from "./catalog.js";
import { bonusOf, storeCap, sumOf, type Clan } from "./clan.js";
import * as R from "./rules.js";

export type Side = "sell" | "buy";
export interface TradeInput { side: Side; good: number; count: number; price: number; /** Phần chưa khớp thì treo lại chờ. */ post: boolean }
/** id 0 là thương nhân của game. */
export interface Offer { id: number; price: number; left: number }
export interface Deal { id: number; price: number; n: number }
export interface TradeResult { side: Side; good: number; deals: Deal[]; done: number; /** Bạc đã trả hoặc nhận về, ×100. */ silver: number; /** Phần treo lại. */ posted: number }
export interface Order { id: number; side: Side; good: number; price: number; amount: number; day: number; expiresAt: number }

const fail = (why: string): never => { throw new GameError(why); };
export const tradable = (good: number): boolean => !!GOODS[good] && good !== SPIRIT_STONE;
/** Giá phải nằm giữa hai giá của cửa hàng chung (Duc chốt có khung giá). */
export const band = (good: number): [low: number, high: number] => { const p = GOODS[good]!.price; return [Math.max(1, Math.ceil((p * R.STORE_SELL_PCT) / 100)), Math.floor((p * R.STORE_BUY_PCT) / 100)]; };
export const gameDay = (t: Clan): number => Math.floor(t.year / R.YEARS_PER_DAY);
const trading = (t: Clan): number => bonusOf(t, sumOf(t), "buon_ban", t.people.length);
export const feeOf = (t: Clan): number => Math.max(R.MARKET_FEE_MIN, R.MARKET_FEE - Math.floor(trading(t) / R.MARKET_FEE_STEP));
export const orderSlots = (t: Clan): number => R.MARKET_SLOTS + Math.floor(trading(t) / R.MARKET_SLOT_STEP);
export function closed(t: Clan): string | undefined {
  if (t.tier < R.MARKET_TIER) return `Chợ đen mở khi lên ${TIER_NAMES[R.MARKET_TIER]}.`;
  const days = R.MARKET_DAYS - gameDay(t); return days > 0 ? `Bộ lạc phải đủ ${R.MARKET_DAYS} ngày mới vào được chợ đen, còn ${days} ngày.` : undefined;
}
export const quotaLeft = (t: Clan): number => Math.max(0, R.MARKET_QUOTA[t.tier]! - t.traded);

/** Thương nhân của game: mỗi ngày mua và bán cho mỗi bộ lạc một ít mỗi món. `pct` giảm dần khi đông người chơi. */
export function merchant(t: Clan, good: number, side: Side, pct: number): Offer {
  const g = GOODS[good]!, max = Math.floor((Math.max(1, Math.floor(R.MERCHANT_VALUE[t.tier]! / g.price)) * pct) / 100);
  return side === "sell" ? { id: 0, price: Math.ceil((g.price * (100 + R.MERCHANT_GAP_PCT)) / 100), left: Math.max(0, max - t.bought[good]!) } : { id: 0, price: Math.floor((g.price * (100 - R.MERCHANT_GAP_PCT)) / 100), left: Math.max(0, max - t.sold[good]!) };
}
/** Càng đông bộ lạc đang chơi thì thương nhân càng bớt hàng. */
export const merchantPct = (clans: number): number => Math.max(0, 100 - Math.floor((clans * 100) / R.MERCHANT_FADE));

/** Mua hoặc bán ngay với các lệnh có sẵn, giá tốt nhất trước; phần còn lại treo nếu muốn. `offers` là lệnh bên kia. */
export function trade(t: Clan, q: TradeInput, offers: readonly Offer[], pct: number, ownOrders: number): TradeResult {
  const { side, good, count, price } = q, why = closed(t); if (why) fail(why);
  if (!tradable(good)) fail("Chợ đen không bán món này.");
  const [low, high] = band(good), name = GOODS[good]!.name; if (price < low || price > high) fail(`Giá ${name} phải từ ${low} tới ${high} bạc.`);
  if (count * price > quotaLeft(t)) fail(`Hôm nay chỉ mua bán được thêm ${quotaLeft(t)} bạc.`);
  if (side === "sell") { if (t.goods[good]! < count * R.CENT) fail("Trong kho không đủ hàng."); }
  else { if (t.silver < count * price * R.CENT) fail(`Chưa đủ bạc: cần ${count * price}, đang có ${Math.floor(t.silver / R.CENT)}.`); if (t.goods[good]! + count * R.CENT > storeCap(t, good)) fail("Kho không đủ chỗ."); }
  const sign = side === "buy" ? 1 : -1, book = [...offers, merchant(t, good, side === "buy" ? "sell" : "buy", pct)].filter((o) => o.left > 0 && o.price * sign <= price * sign).sort((a, b) => (a.price - b.price) * sign || Number(!a.id) - Number(!b.id) || a.id - b.id);
  const deals: Deal[] = []; let left = count, value = 0;
  for (const o of book) { if (!left) break; const n = Math.min(left, o.left); deals.push({ id: o.id, price: o.price, n }); left -= n; value += n * o.price; if (!o.id) { if (side === "buy") t.bought[good]! += n; else t.sold[good]! += n; } }
  const posted = q.post ? left : 0, done = count - left;
  if (!done && !posted) fail("Chưa có ai mua bán ở giá này.");
  if (posted && ownOrders >= orderSlots(t)) fail(`Chỉ treo được ${orderSlots(t)} lệnh cùng lúc.`);
  const silver = side === "buy" ? value * R.CENT : value * (R.CENT - feeOf(t));
  if (side === "buy") { t.silver -= silver + posted * price * R.CENT; t.goods[good]! += done * R.CENT; } else { t.silver += silver; t.goods[good]! -= (done + posted) * R.CENT; }
  t.traded += value + posted * price;
  return { side, good, deals, done, silver, posted };
}
/** Trả lại hàng hoặc bạc của lệnh hủy hay hết hạn. Hủy trong ngày thì trả cả hạn mức. */
export function refund(t: Clan, o: Order): void {
  if (o.side === "sell") t.goods[o.good]! += o.amount * R.CENT; else t.silver += o.amount * o.price * R.CENT;
  if (o.day === gameDay(t)) t.traded = Math.max(0, t.traded - o.amount * o.price);
}

export interface Best { good: number; side: Side; price: number; count: number }
export function marketView(t: Clan, best: readonly Best[], orders: readonly Order[], pct: number, players: boolean) {
  const pick = (good: number, side: Side) => {
    const o = best.find((b) => b.good === good && b.side === side), m = merchant(t, good, side, pct), better = o && (side === "sell" ? o.price <= m.price : o.price >= m.price);
    return o && (better || !m.left) ? { price: o.price, count: o.count, merchant: false } : m.left ? { price: m.price, count: m.left, merchant: true } : null;
  };
  return {
    closed: closed(t) ?? null, players, fee: feeOf(t), slots: orderSlots(t), quota: R.MARKET_QUOTA[t.tier]!, left: quotaLeft(t),
    goods: GOODS.map((_, good) => good).filter(tradable).map((good) => { const [low, high] = band(good); return { good, low, high, ask: pick(good, "sell"), bid: pick(good, "buy") }; }), orders,
  };
}
export type MarketView = ReturnType<typeof marketView>;

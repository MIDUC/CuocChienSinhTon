import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GOODS, SPIRIT_STONE } from "../src/clan/catalog.js";
import { newClan, stepYear, type Clan } from "../src/clan/clan.js";
import { decode, encode } from "../src/clan/codec.js";
import { band, closed, feeOf, gameDay, merchant, merchantPct, orderSlots, refund, trade, type Offer, type TradeInput } from "../src/clan/market.js";
import { startReport } from "../src/clan/report.js";
import { loadClan } from "../src/clan/store.js";
import * as R from "../src/clan/rules.js";
import { openDatabase, type Database } from "../src/db.js";
import { gameServer } from "../src/http.js";
import { TaskPool } from "../src/tasks/pool.js";

const WOOD = 1, P = GOODS[WOOD]!.price, C = R.CENT;
function rich(seed = 5): Clan { const t = newClan(seed); t.year = R.MARKET_DAYS * R.YEARS_PER_DAY; t.tier = 1; t.silver = 100000 * C; t.goods[WOOD] = 400 * C; return t; }
const [low, high] = band(WOOD), ask = (q: Partial<TradeInput>): TradeInput => ({ side: "buy", good: WOOD, count: 10, price: high, post: false, ...q });

describe("chợ đen", () => {
  it("chỉ mở khi đủ cấp và đủ ngày, chỉ bán hàng hóa, giá trong khung", () => {
    const t = rich(); expect(closed(t)).toBeUndefined(); t.tier = 0; expect(closed(t)).toContain("Bộ lạc"); t.tier = 1; t.year -= 1; expect(closed(t)).toContain("còn 1 ngày"); expect(() => trade(t, ask({}), [], 100, 0)).toThrow("còn 1 ngày"); t.year += 1;
    expect(() => trade(t, ask({ good: SPIRIT_STONE }), [], 100, 0)).toThrow("không bán món này"); for (const price of [low - 1, high + 1]) expect(() => trade(t, ask({ price }), [], 100, 0)).toThrow("bạc");
    for (let g = 0; g < GOODS.length; g++) { const [a, b] = band(g); expect(a).toBeGreaterThan(0); expect(a).toBeLessThanOrEqual(b); }
  });
  it("khớp giá tốt nhất trước, người chơi trước thương nhân, trả đúng giá của lệnh treo", () => {
    const t = rich(), m = merchant(t, WOOD, "sell", 100), book: Offer[] = [{ id: 9, price: m.price, left: 3 }, { id: 4, price: m.price - 1, left: 4 }, { id: 2, price: m.price, left: 2 }], silver = t.silver, wood = t.goods[WOOD]!;
    const out = trade(t, ask({ price: m.price }), book, 100, 0); expect(out.deals).toEqual([{ id: 4, price: m.price - 1, n: 4 }, { id: 2, price: m.price, n: 2 }, { id: 9, price: m.price, n: 3 }, { id: 0, price: m.price, n: 1 }]);
    expect(t.silver).toBe(silver - (10 * m.price - 4) * C); expect(t.goods[WOOD]).toBe(wood + 10 * C); expect(t.traded).toBe(10 * m.price - 4); expect(t.bought[WOOD]).toBe(1);
  });
  it("bán chịu phí, phần chưa khớp treo lại và giữ hàng, hủy trong ngày được trả đủ", () => {
    const t = rich(), out = trade(t, ask({ side: "sell", count: 10, price: high, post: true }), [{ id: 3, price: high, left: 4 }], 100, 0);
    expect(out).toMatchObject({ done: 4, posted: 6, silver: 4 * high * (100 - feeOf(t)) }); expect(t.goods[WOOD]).toBe(390 * C); expect(t.traded).toBe(10 * high);
    refund(t, { id: 1, side: "sell", good: WOOD, price: high, amount: 6, day: gameDay(t), expiresAt: 0 }); expect(t.goods[WOOD]).toBe(396 * C); expect(t.traded).toBe(4 * high);
    refund(t, { id: 1, side: "buy", good: WOOD, price: high, amount: 2, day: gameDay(t) - 1, expiresAt: 0 }); expect(t.traded).toBe(4 * high); expect(t.silver).toBe(100000 * C + out.silver + 2 * high * C);
  });
  it("hạn mức mỗi ngày, số lệnh treo, thiếu hàng, thiếu bạc: lỗi thì không đổi gì", () => {
    const t = rich(), before = structuredClone(t), no = (q: Partial<TradeInput>, why: string, own = 0) => { expect(() => trade(t, ask(q), [], 100, own)).toThrow(why); expect(t).toEqual(before); };
    no({ count: Math.floor(R.MARKET_QUOTA[1] / high) + 1 }, "Hôm nay chỉ"); no({ side: "sell", count: 401, price: low }, "không đủ hàng"); no({ side: "sell", post: true }, "lệnh cùng lúc", orderSlots(t)); no({ price: low }, "Chưa có ai");
    t.silver = before.silver = 0; no({}, "Chưa đủ bạc"); t.silver = 1e7; t.traded = 77; t.bought[WOOD] = 5; for (let k = 0; k < R.YEARS_PER_DAY; k++) stepYear(t); expect([t.traded, t.bought[WOOD]]).toEqual([0, 0]);
  });
  it("thương nhân bán đắt mua rẻ, đông người thì nghỉ, và không ai lời được từ mua đi bán lại", () => {
    const t = rich(); expect([merchantPct(0), merchantPct(R.MERCHANT_FADE / 2), merchantPct(R.MERCHANT_FADE * 3)]).toEqual([100, 50, 0]);
    for (let g = 0; g < GOODS.length; g++) if (g !== SPIRIT_STONE) { const s = merchant(t, g, "sell", 100).price, b = merchant(t, g, "buy", 100).price, [a, z] = band(g); expect(s).toBeGreaterThan(b); expect(s).toBeLessThanOrEqual(z); expect(b).toBeGreaterThanOrEqual(a); }
    const max = merchant(t, WOOD, "sell", 100).left; expect(trade(t, ask({ count: Math.min(max + 5, 400) }), [], 100, 0).done).toBe(max); expect(merchant(t, WOOD, "sell", 100).left).toBe(0);
  });
  it("lưu rồi nạp lại giữ nguyên hạn mức", () => { const t = rich(); trade(t, ask({ count: 2 }), [], 100, 0); expect(decode(encode(t, startReport(t))).clan).toEqual(t); });
});

describe("chợ đen giữa người chơi qua API", () => {
  let db: Database, pool: TaskPool, app: ReturnType<typeof gameServer>, base: string, now = 1800000000000;
  const call = async (path: string, token: string, body?: unknown) => { const res = await fetch(base + path, { method: body === undefined ? "GET" : "POST", body: body === undefined ? undefined : JSON.stringify(body), headers: { "Content-Type": "application/json", Origin: "http://127.0.0.1:5173", "X-Game-Native": "1", Authorization: `Bearer ${token}` } }); return { status: res.status, body: await res.json() as any }; };
  const deal = (token: string, action: unknown, requestId: string = randomUUID()) => call("/api/clan/market", token, { requestId, action });
  const player = async (username: string, seed: number) => {
    const s = await app.service.register({ username, password: "test-local-123", name: username }, now); await app.clans.create(s.id, { name: "Lạc Việt" }, now, seed); const t = rich(seed);
    await db.query("UPDATE game_clans SET state=$2,year=$3,tier=1 WHERE account_id=$1", [s.id, Buffer.from(encode(t, startReport(t))), t.year]); return s;
  };
  const clan = async (id: string) => (await db.transaction((tx) => loadClan(tx, id)))!.clan;
  beforeAll(async () => { db = await openDatabase(process.env.TEST_DATABASE_URL ?? "", ":memory:"); pool = new TaskPool(1); app = gameServer(db, pool, { clock: () => now }); await new Promise<void>((r) => app.server.listen(0, "127.0.0.1", r)); base = `http://127.0.0.1:${(app.server.address() as { port: number }).port}`; }, 60000);
  afterAll(async () => { if (app) await new Promise<void>((r) => app.server.close(() => r())); await pool?.close(); await db?.close(); });
  const sell = (count: number, price = P) => ({ type: "trade", side: "sell", good: WOOD, count, price, post: true }), buy = (count: number, price = P, post = false) => ({ type: "trade", side: "buy", good: WOOD, count, price, post });

  it("người bán treo, hai người cùng mua thì không bán trùng, người bán nhận bạc khi vào lại", async () => {
    const a = await player("cho_a", 31), b = await player("cho_b", 32), c = await player("cho_c", 33);
    const put = await deal(a.token, sell(10)); expect(put.body).toMatchObject({ result: { done: 0, posted: 10 }, market: { orders: [{ side: "sell", amount: 10, price: P }] } });
    expect((await call("/api/clan/market", a.token)).body.goods.find((g: any) => g.good === WOOD).ask.merchant).toBe(true); // không thấy lệnh của chính mình
    const seen = (await call("/api/clan/market", b.token)).body; expect(seen.goods.find((g: any) => g.good === WOOD).ask).toEqual({ price: P, count: 10, merchant: false }); expect(JSON.stringify(seen)).not.toContain(a.id);
    const [x, y] = await Promise.all([deal(b.token, buy(7)), deal(c.token, buy(7))]); expect(x.body.result.done + y.body.result.done).toBe(10);
    const wood = await Promise.all([b, c].map(async (s) => (await clan(s.id)).goods[WOOD]! / C - 400)); expect(wood[0]! + wood[1]!).toBe(10);
    await call("/api/clan", a.token); await call("/api/clan", a.token); const t = await clan(a.id); expect([t.silver, t.goods[WOOD]]).toEqual([100000 * C + 10 * P * (100 - R.MARKET_FEE), 390 * C]);
    now += 2 * 3600000 + 1; expect((await call("/api/clan", a.token)).body.clan.report.market).toBe(Math.floor((10 * P * (100 - R.MARKET_FEE)) / 100)); 
  });
  it("gửi lại cùng mã không mua hai lần, không tự khớp với mình, không hủy được lệnh người khác", async () => {
    const a = await player("cho_d", 34), b = await player("cho_e", 35), key = randomUUID(); await deal(a.token, buy(5, P, true), key); const again = await deal(a.token, buy(5, P, true), key); expect(again.body.market.orders).toHaveLength(1); expect((await clan(a.id)).silver).toBe((100000 - 5 * P) * C);
    const self = await deal(a.token, { ...sell(5), post: false }); expect([self.status, self.body.error]).toEqual([400, "Chưa có ai mua bán ở giá này."]);
    const id = again.body.market.orders[0].id; expect((await deal(b.token, { type: "cancel", id })).status).toBe(404);
    expect((await deal(b.token, sell(2))).body.result).toMatchObject({ done: 2, posted: 0 }); const back = await deal(a.token, { type: "cancel", id }); expect(back.body.market.orders).toEqual([]);
    const t = await clan(a.id); expect([t.silver, t.goods[WOOD], t.traded]).toEqual([(100000 - 2 * P) * C, 402 * C, 2 * P]); expect((await deal(a.token, { type: "cancel", id })).status).toBe(404);
  });
  it("lệnh hết hạn thì trả lại và không ai mua được nữa", async () => {
    const a = await player("cho_f", 36), b = await player("cho_g", 37); await deal(a.token, sell(8, high)); await db.query("UPDATE game_market SET expires_at=$2 WHERE account_id=$1", [a.id, now]);
    expect((await deal(b.token, buy(1, low))).status).toBe(400); expect((await deal(b.token, buy(200, high))).body.result.done).toBeLessThan(200); expect((await clan(a.id)).goods[WOOD]).toBe(392 * C); expect((await call("/api/clan/market", a.token)).body.orders).toEqual([]); expect((await clan(a.id)).goods[WOOD]).toBe(400 * C);
    expect((await deal(a.token, { type: "trade", side: "sell", good: WOOD, count: -5, price: P, post: true })).status).toBe(400); expect((await deal(a.token, { type: "xoa" })).status).toBe(400);
  });
});

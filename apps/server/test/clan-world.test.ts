import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NPC_NAMES, NPC_STEP_YEARS, npcName, npcTrades, npcTurn } from "../src/clan/bot.js";
import { GOODS } from "../src/clan/catalog.js";
import { newClan } from "../src/clan/clan.js";
import { encode } from "../src/clan/codec.js";
import { band, trade } from "../src/clan/market.js";
import { YEAR_MS, type StoredClan } from "../src/clan/play.js";
import { startReport } from "../src/clan/report.js";
import * as R from "../src/clan/rules.js";
import { loadClan } from "../src/clan/store.js";
import { NpcService, type WorldView } from "../src/clan/world-service.js";
import { openDatabase, type Database } from "../src/db.js";
import { gameServer } from "../src/http.js";
import { TaskPool } from "../src/tasks/pool.js";

const make = (seed: number): StoredClan => { const clan = newClan(seed); return { clan, report: startReport(clan), name: "", version: 0, lastYearAt: 0 }; };
const live = (seed: number, pace: number, years: number) => { const s = make(seed); while (npcTurn(s, pace, years * YEAR_MS).behind); return s; };

describe("bộ lạc máy", () => {
  it("cùng seed cùng kết quả, chia lượt tính kiểu nào cũng như nhau", () => {
    const a = live(5, 0, 60), b = make(5); for (let y = 1; y <= 60; y++) npcTurn(b, 0, y * YEAR_MS);
    expect(encode(a.clan, a.report)).toEqual(encode(b.clan, b.report)); expect(a.clan.year).toBe(60); expect(a.lastYearAt).toBe(60 * YEAR_MS);
    const s = make(5), one = npcTurn(s, 0, 100 * YEAR_MS); expect(one).toMatchObject({ years: NPC_STEP_YEARS, behind: true, trades: [] });
  });
  it("kiểu chăm lớn nhanh hơn kiểu lười", () => { let keen = 0, lazy = 0; for (const seed of [1, 2, 3]) { keen += live(seed, 0, 120).clan.people.length; lazy += live(seed, 3, 120).clan.people.length; } expect(keen).toBeGreaterThan(lazy); });
  it("lệnh chợ đen luôn hợp lệ với đúng luật của người chơi", () => {
    let asked = 0; for (const seed of [1, 2, 3, 4]) { const s = live(seed, 0, 96); for (let k = 0; k < 12; k++) { npcTurn(s, 0, s.lastYearAt + YEAR_MS); for (const q of npcTrades(s.clan)) { const [low, high] = band(q.good); expect(q.price).toBeGreaterThanOrEqual(low); expect(q.price).toBeLessThanOrEqual(high); expect(GOODS[q.good]).toBeTruthy(); expect(q.count * q.price).toBeLessThanOrEqual(R.MARKET_QUOTA[s.clan.tier]!); trade(structuredClone(s.clan), q, [], 100, 0); asked++; } } }
    expect(asked).toBeGreaterThan(10);
  });
  it("tên không trùng nhau", () => { const names = new Set(Array.from({ length: NPC_NAMES * 2 }, (_, n) => npcName(n))); expect(names.size).toBe(NPC_NAMES * 2); });
});

describe("thế giới chung qua API", () => {
  let db: Database, pool: TaskPool, app: ReturnType<typeof gameServer>, base: string, token = "", id = "", now = 1800000000000;
  const N = 12;
  const call = async (path: string, body?: unknown) => { const res = await fetch(base + path, { method: body === undefined ? "GET" : "POST", body: body === undefined ? undefined : JSON.stringify(body), headers: { "Content-Type": "application/json", "X-Game-Native": "1", ...(token ? { Authorization: "Bearer " + token } : {}) } }); return { status: res.status, body: await res.json() as any }; };
  const world = async (board = "power") => (await call(`/api/clan/world?board=${board}`)).body as WorldView;
  const count = async (sql: string) => Number((await db.query(sql)).rows[0]!.n);
  const settle = async (npcs: NpcService) => { while (await npcs.step(now)); };
  beforeAll(async () => {
    db = await openDatabase(process.env.TEST_DATABASE_URL ?? "", ":memory:"); pool = new TaskPool(2); app = gameServer(db, pool, { clock: () => now });
    await new Promise<void>((r) => app.server.listen(0, "127.0.0.1", r)); base = `http://127.0.0.1:${(app.server.address() as { port: number }).port}`;
    token = (await call("/api/auth/register", { username: "nguoi_that", password: "test-local-123" })).body.token; await call("/api/clan", { name: "Người Thật" }); id = (await db.query("SELECT id FROM game_accounts WHERE username='nguoi_that'")).rows[0]!.id;
  }, 60000);
  afterAll(async () => { if (app) await new Promise<void>((r) => app.server.close(() => r())); await pool?.close(); await db?.close(); });

  it("tạo đủ số, tuổi rải đều, tự chơi tới hiện tại, đánh dấu là máy", async () => {
    const npcs = new NpcService(db, pool, N); expect(await npcs.fill(now)).toBe(N); expect(await npcs.fill(now)).toBe(0);
    // Test chỉ cần 10 ngày đầu cho nhanh.
    await db.query("UPDATE game_clans SET last_year_at=GREATEST(last_year_at,$1) WHERE npc", [now - 10 * 86400000]); await settle(npcs);
    expect(await count(`SELECT COUNT(*) AS n FROM game_clans WHERE npc AND last_year_at<=${now - 2 * YEAR_MS}`)).toBe(0); expect(await count("SELECT COUNT(*) AS n FROM game_clans WHERE npc AND power>0")).toBeGreaterThan(N / 2);
    expect(await count("SELECT COUNT(*) AS n FROM game_clans WHERE NOT npc")).toBe(1); expect(await count("SELECT COUNT(*) AS n FROM game_news")).toBeLessThanOrEqual(N);
    expect(await count("SELECT COUNT(*) AS n FROM game_market")).toBeGreaterThan(0);
  }, 60000);
  it("không ai đăng nhập được vào bộ lạc máy", async () => { expect((await call("/api/auth/login", { username: "#0", password: "bat-ky-gi-1" })).status).toBe(400); expect((await call("/api/auth/register", { username: "#99", password: "bat-ky-gi-1" })).status).toBe(400); });
  it("bảng xếp hạng đúng thứ tự, có mình, hàng xóm liền nhau", async () => {
    for (const board of ["power", "population"] as const) {
      const w = await world(board); expect(w.total).toBe(N + 1); expect(w.top).toHaveLength(N + 1); for (let k = 1; k < w.top.length; k++) expect(w.top[k]![board]).toBeLessThanOrEqual(w.top[k - 1]![board]);
      expect(w.top[w.rank - 1]).toMatchObject({ me: true, npc: false, name: "Người Thật" }); expect(w.near.map((r) => r.rank)).toEqual(w.near.map((_, k) => w.near[0]!.rank + k)); expect(w.near).toEqual(w.top.slice(w.near[0]!.rank - 1, w.near.at(-1)!.rank));
    }
    expect((await call("/api/clan/world?board=state")).status).toBe(400); expect(JSON.stringify(await world())).not.toContain(id);
  });
  it("báo lên bậc hay tụt bậc so với hôm trước", async () => {
    const before = await world(); expect(before.moved).toBe(0); await db.query("UPDATE game_clans SET seen_rank=$2 WHERE account_id=$1", [id, before.rank - 3]); expect((await world()).moved).toBe(-3);
    now += 86400000; await world(); expect((await world()).moved).toBe(0);
  });
  it("lên cấp thì có tin giang hồ một lần", async () => {
    await db.query("DELETE FROM game_news"); await db.query("UPDATE game_clans SET tier=0 WHERE account_id=(SELECT account_id FROM game_clans WHERE npc AND tier>0 ORDER BY account_id LIMIT 1)"); const npcs = new NpcService(db, pool, N); await db.query("UPDATE game_clans SET next_visit_at=$1 WHERE npc", [now]); await settle(npcs);
    const n = await count("SELECT COUNT(*) AS n FROM game_news"); expect(n).toBeGreaterThan(0); expect((await world()).news.some((e) => e.text.startsWith("lên "))).toBe(true); await db.query("UPDATE game_clans SET next_visit_at=$1 WHERE npc", [now]); await settle(npcs); expect(await count("SELECT COUNT(*) AS n FROM game_news")).toBe(n);
  }, 30000);
  it("người chơi mua được hàng bộ lạc máy bán, bộ lạc máy nhận được bạc", async () => {
    const lot = (await db.query("SELECT * FROM game_market WHERE side=0 ORDER BY id LIMIT 1")).rows[0]!, s = await db.transaction((tx) => loadClan(tx, id)); s!.clan.silver = 1e8; s!.clan.tier = 2; s!.clan.year = Math.max(s!.clan.year, 40);
    await db.query("UPDATE game_clans SET state=$2,tier=2 WHERE account_id=$1", [id, Buffer.from(encode(s!.clan, s!.report))]);
    const inbox = await count("SELECT COUNT(*) AS n FROM game_market_inbox"), out = await call("/api/clan/market", { requestId: crypto.randomUUID(), action: { type: "trade", side: "buy", good: lot.good, count: 1, price: band(lot.good)[1], post: false } }); expect(out.body.error).toBeUndefined(); expect(await count("SELECT COUNT(*) AS n FROM game_market_inbox")).toBe(inbox + 1);
  });
  it("giảm số lượng thì chỉ bộ lạc máy bị dọn, quá tuổi thì giải tán trừ nhóm đầu", async () => {
    await db.query("UPDATE game_clans SET year=$1 WHERE npc", [R.NPC_LIFE * R.YEARS_PER_DAY + 1]); await new NpcService(db, pool, N).retire(now); expect(await count("SELECT COUNT(*) AS n FROM game_clans WHERE npc")).toBe(Math.ceil((N * R.NPC_KEEP_PCT) / 100));
    await new NpcService(db, pool, 0).fill(now); expect(await count("SELECT COUNT(*) AS n FROM game_accounts")).toBe(1); expect((await world()).total).toBe(1);
  });
});

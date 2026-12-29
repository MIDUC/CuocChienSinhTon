import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { newClan, stepYear } from "../src/clan/clan.js";
import { YEAR_MS } from "../src/clan/play.js";
import { parseAction } from "../src/clan/service.js";
import { loadClan } from "../src/clan/store.js";
import { openDatabase, type Database } from "../src/db.js";
import { gameServer } from "../src/http.js";
import { TaskPool } from "../src/tasks/pool.js";

const start = 1800000000000;
describe("bộ lạc từng người qua API", () => {
  let db: Database, pool: TaskPool, app: ReturnType<typeof gameServer>, base: string, now = start;
  const call = async (path: string, session?: string, body?: unknown) => {
    const res = await fetch(base + path, { method: body === undefined ? "GET" : "POST", body: body === undefined ? undefined : JSON.stringify(body),
      headers: { "Content-Type": "application/json", Origin: "http://127.0.0.1:5173", "X-Game-Native": "1", ...(session ? { Authorization: `Bearer ${session}` } : {}) } });
    return { status: res.status, body: await res.json() as any };
  };
  const player = async (username: string, seed?: number) => { const s = await app.service.register({ username, password: "test-local-123", name: username }, now); if (seed !== undefined) await app.clans.create(s.id, { name: "Lạc Việt" }, now, seed); return s; };
  const act = (token: string, action: unknown, requestId: string = randomUUID()) => call("/api/clan/act", token, { requestId, action });
  beforeAll(async () => {
    db = await openDatabase(process.env.TEST_DATABASE_URL ?? "", ":memory:"); pool = new TaskPool(1); app = gameServer(db, pool, { clock: () => now });
    await new Promise<void>((r) => app.server.listen(0, "127.0.0.1", r)); base = `http://127.0.0.1:${(app.server.address() as { port: number }).port}`;
  }, 60000);
  afterAll(async () => { if (app) await new Promise<void>((r) => app.server.close(() => r())); await pool?.close(); await db?.close(); });

  it("triệu hồi qua API chỉ ghi nhận một lần cho cùng yêu cầu", async () => {
    now=start;
    const {id,token}=await player("clan_trieu",7);
    const key=randomUUID(), hero={type:"summon",pool:0,times:1};
    const first=await act(token,hero,key);
    expect(first.body.result.prizes[0][0].kind).toBe("hero");
    expect((await act(token,hero,key)).body.duplicate).toBe(true);
    expect((await act(token,hero)).status).toBe(400);
    expect((await act(token,{...hero,pool:1})).body.result.prizes[0][0].kind).toBe("gear");
    const view=await app.clans.state(id,now);
    expect(view.bag.draws).toEqual([1,1]);
    expect(view.population.total).toBe(newClan(7).people.length+1);
  });

  it("đeo bảo vật qua API, từ chối lệnh chuyển chủ lỗi thời", async () => {
    now = start;
    const { id, token } = await player("clan_relic", 7);
    const t = newClan(7), p = t.people.find(x => t.year - x.born >= 15)!;
    const action = { type: "relic", id: p.id, op: "bind", code: 0, level: 1, owner: 0 };
    expect((await act(token, action)).status).toBe(200);
    expect((await act(token, action)).status).toBe(400);
    expect((await app.clans.person(id, p.id, now)).owners[0]?.id).toBe(p.id);
    expect((await act(token, { ...action, code: -1 })).status).toBe(400);
  });

  it("mặc đồ qua API, gửi lại cùng mã không trừ thêm đồ", async () => {
    now = start;
    const { id, token } = await player("clan_gear", 7);
    const t = newClan(7), p = t.people.find(x => t.year - x.born >= 15)!;
    const action = { type: "gear", id: p.id, op: "equip", code: 1 }, key = randomUUID();
    expect((await act(token, action, key)).status).toBe(200);
    expect((await act(token, action, key)).body.duplicate).toBe(true);
    const view = await app.clans.person(id, p.id, now);
    expect(view.gear[0]).toBe(0);
    expect(view.worn[0]).toBe(1);
    expect((await act(token, { ...action, code: 19 })).status).toBe(400);
  });

  it("lập một lần, cần đăng nhập, công cụ tua chỉ có khi bật", async () => {
    const { token } = await player("clan_lap"); expect((await call("/api/clan")).status).toBe(401);
    expect((await call("/api/clan", token)).body).toEqual({ clan: null, testTools: false }); expect((await act(token, { type: "pull", times: 1 })).status).toBe(404);
    expect((await call("/api/clan", token, { name: "Lạc Việt" })).body.clan).toMatchObject({ name: "Lạc Việt", year: 0, population: { total: 20, homes: 5 }, tier: { name: "Thôn trại" }, report: null });
    expect((await call("/api/clan", token, { name: "Khác" })).status).toBe(409); expect((await call("/api/clan/skip", token, { requestId: randomUUID(), years: 1 })).status).toBe(404);
  });
  it("vắng 8 giờ đúng 4 năm, trùng với mô phỏng, nhiều yêu cầu cùng lúc không tính hai lần", async () => {
    now = start; const { id, token } = await player("clan_dem", 21); now = start + 4 * YEAR_MS + 1000;
    const all = await Promise.all(Array.from({ length: 5 }, () => call("/api/clan", token))); for (const r of all) expect(r.body.clan).toMatchObject({ year: 4, nextYearAt: start + 5 * YEAR_MS, report: { years: 4 } });
    const pure = newClan(21); for (let k = 0; k < 4; k++) stepYear(pure);
    expect((await db.transaction((tx) => loadClan(tx, id)))!.clan).toEqual(pure);
    expect((await call("/api/clan/seen", token, { year: 3 })).body.clan.report).not.toBeNull(); expect((await call("/api/clan/seen", token, { year: 4 })).body.clan.report).toBeNull();
  });
  it("vắng 30 ngày chỉ bù 7 ngày", async () => { now = start; const { id } = await player("clan_vang", 22); expect(await app.clans.state(id, start + 30 * 86400000)).toMatchObject({ year: 84 }); expect(await app.clans.state(id, start)).toMatchObject({ year: 84 }); });
  it("gửi lại cùng mã yêu cầu không quay hai lần; thao tác lỗi không đổi gì", async () => {
    now = start; const { token } = await player("clan_quay", 23), key = randomUUID(), one = await act(token, { type: "pull", times: 1 }, key), two = await act(token, { type: "pull", times: 1 }, key);
    expect(one.body.result.prizes).toHaveLength(1); expect(one.body.result.prizes[0]).toHaveLength(1); expect(two.body).toMatchObject({ duplicate: true, result: null, clan: { version: one.body.clan.version, gacha: { free: 0 } } });
    const bad = await act(token, { type: "pull", times: 1 }); expect([bad.status, bad.body.error]).toEqual([400, "Chưa đủ vàng: cần 100, đang có 0."]); expect((await call("/api/clan", token)).body.clan.version).toBe(one.body.clan.version);
  });
  it("bộ lạc không chọn hệ, xem danh sách dân và từng người", async () => {
    now = start; const { token } = await player("clan_dan", 24); expect((await act(token, { type: "paths", paths: [0, 2] })).status).toBe(400);
    expect((await call("/api/clan", token)).body.clan.paths).toMatchObject({ chosen: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], left: 0 });
    const list = (await call("/api/clan/people?filter=rooted&sort=age", token)).body; expect(list).toMatchObject({ total: 2, pages: 1 });
    expect((await call(`/api/clan/person/${list.people[0].id}`, token)).body.person).toMatchObject({ rooted: true, apt: expect.any(Number), suits: expect.any(Array) });
    expect((await call("/api/clan/person/99999", token)).status).toBe(404); expect((await call("/api/clan/people?filter=la", token)).status).toBe(400);
  });
  it("xem trước đội địch không đổi gì, đánh ải thì có kết quả, sai đội thì báo", async () => {
    now = start; const { token } = await player("clan_ai", 25), before = (await call("/api/clan", token)).body.clan, team = (await call("/api/clan/people?filter=fighters&sort=power", token)).body.people.slice(0, 5).map((p: any) => ({ id: p.id, row: p.row }));
    const look = await call("/api/clan/scout", token, { stage: 0, team, retreat: 50 }); expect(look.body.setup.mine).toHaveLength(5); expect(look.body.setup.foes.length).toBeGreaterThan(0); expect((await call("/api/clan", token)).body.clan.version).toBe(before.version);
    expect((await call("/api/clan/scout", token, { stage: 1, team, retreat: 50 })).status).toBe(400); expect((await call("/api/clan/scout", undefined, { stage: 0, team, retreat: 50 })).status).toBe(401);
    const { body } = await act(token, { type: "fight", stage: 0, team, retreat: 50 }); expect(body.result.battle).toMatchObject({ stage: 0, first: true }); expect(body.clan.army.stage).toBe(body.result.battle.win ? 1 : 0); expect(body.clan.army.team.map((p: any) => p.id)).toEqual(expect.arrayContaining(team.filter((x: any) => !body.result.battle.losses.some((l: any) => l.id === x.id)).map((x: any) => x.id)));
  });
  it("từ chối dữ liệu sai kiểu", () => {
    for (const bad of [null, {}, { type: "x" }, { type: "place", id: 6, grade: 9, cells: [1] }, { type: "place", id: 99999, grade: 0, cells: [1] }, { type: "upgrade", cells: [1.5] }, { type: "pull", times: 11 }, { type: "sell", good: 0, count: -5 }, { type: "fuse", want: 6, cards: [{ id: 6, grade: 0, count: -1 }] }, { type: "seclude", id: 1 }, { type: "fight", stage: 0, team: [{ id: 1, row: 4 }], retreat: 50 }, { type: "fight", stage: 0, team: [{ id: 1, row: 0 }], retreat: 40 }, { type: "fight", stage: 1000, team: [], retreat: 0 }, { type: "fight", stage: 0, team: Array.from({ length: 99 }, (_, id) => ({ id, row: 0 })), retreat: 0 }])
      expect(() => parseAction(bad)).toThrow();
  });
});

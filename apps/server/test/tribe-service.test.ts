import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openDatabase, type Database } from "../src/db.js";
import { gameServer } from "../src/http.js";
import { TaskPool } from "../src/tasks/pool.js";
import { MAX_EVENTS, recordYear, startReport } from "../src/tribe/report.js";
import { YEAR_MS } from "../src/tribe/play.js";
import { loadTribe } from "../src/tribe/service.js";
import { newTribe, population, setJobs, stepYear } from "../src/tribe/tribe.js";

const start = 1800000000000;

describe("bộ lạc lưu thật qua API", () => {
  let db: Database, pool: TaskPool, app: ReturnType<typeof gameServer>, base: string, now = start;
  const call = async (path: string, session?: string, body?: unknown) => {
    const res = await fetch(base + path, { method: body === undefined ? "GET" : "POST", body: body === undefined ? undefined : JSON.stringify(body),
      headers: { "Content-Type": "application/json", Origin: "http://127.0.0.1:5173", "X-Game-Native": "1", ...(session ? { Authorization: `Bearer ${session}` } : {}) } });
    return { status: res.status, body: await res.json() as any };
  };
  /** Tài khoản riêng cho mỗi bài, bộ lạc theo seed cố định. */
  const player = async (username: string, seed?: number) => {
    const s = await app.service.register({ username, password: "test-local-123", name: username }, now);
    if (seed !== undefined) await app.tribes.create(s.id, { name: "Lạc Việt" }, now, seed);
    return s;
  };
  beforeAll(async () => {
    db = await openDatabase("", ":memory:"); pool = new TaskPool(1); app = gameServer(db, pool, { clock: () => now });
    await new Promise<void>((r) => app.server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${(app.server.address() as { port: number }).port}`;
  }, 60000);
  afterAll(async () => { if (app) await new Promise<void>((r) => app.server.close(() => r())); await pool?.close(); await db?.close(); });

  it("lập bộ lạc một lần, cần đăng nhập và tên hợp lệ", async () => {
    const { token } = await player("lap");
    expect((await call("/api/tribe")).status).toBe(401);
    expect((await call("/api/tribe", token)).body).toEqual({ tribe: null, testTools: false });
    expect((await call("/api/tribe/jobs", token, { jobs: null })).status).toBe(404);
    expect((await call("/api/tribe", token, { name: " " })).status).toBe(400);
    const made = await call("/api/tribe", token, { name: "Lạc Việt" });
    expect(made.body.tribe).toMatchObject({ name: "Lạc Việt", year: 0, population: 200, autoJobs: true, report: null, tier: { name: "Thôn trại" } });
    expect((await call("/api/tribe", token, { name: "Khác" })).status).toBe(409);
  });

  it("để qua đêm 8 giờ thì đúng 4 năm, kết quả trùng với mô phỏng, phần lẻ không mất", async () => {
    const t0 = now = start, { id, token } = await player("dem", 21);
    now = t0 + 4 * YEAR_MS + 1000;
    const { tribe } = (await call("/api/tribe", token)).body;
    const pure = newTribe(21); for (let k = 0; k < 4; k++) stepYear(pure);
    expect(tribe).toMatchObject({ year: 4, population: population(pure), nextYearAt: t0 + 5 * YEAR_MS });
    expect((await db.transaction((tx) => loadTribe(tx, id)))!.tribe).toEqual(pure);
    now = t0 + 5 * YEAR_MS - 1;
    expect((await call("/api/tribe", token)).body.tribe.year).toBe(4);
    now = t0 + 5 * YEAR_MS;
    expect((await call("/api/tribe", token)).body.tribe.year).toBe(5);
  });

  it("vắng lâu chỉ bù 7 ngày, và giờ máy lùi lại không làm mất năm", async () => {
    const t0 = now = start, { id } = await player("vang", 22); // vắng 30 ngày thì phiên đăng nhập cũng hết hạn, nên gọi thẳng dịch vụ
    const back = await app.tribes.state(id, t0 + 30 * 86400000);
    expect(back).toMatchObject({ year: 84, report: { years: 84 } });
    expect(await app.tribes.state(id, t0)).toMatchObject({ year: 84, nextYearAt: back!.nextYearAt });
  });

  it("nhiều yêu cầu cùng lúc không tính một năm hai lần", async () => {
    const t0 = now = start, { token } = await player("cung_luc", 23);
    now = t0 + 10 * YEAR_MS;
    const all = await Promise.all(Array.from({ length: 6 }, () => call("/api/tribe", token)));
    expect(all.map((r) => r.body.tribe.year)).toEqual(Array(6).fill(10));
    expect(all[0]!.body.tribe.population).toBe(all[5]!.body.tribe.population);
  });

  it("báo cáo cộng dồn tới khi bấm đã xem; bấm chậm một năm thì không mất tin", async () => {
    const t0 = now = start, { token } = await player("bao_cao", 24);
    now = t0 + 30 * YEAR_MS; await call("/api/tribe", token);
    now = t0 + 60 * YEAR_MS;
    const { tribe } = (await call("/api/tribe", token)).body, r = tribe.report;
    expect(r).toMatchObject({ years: 60, fromYear: 0, toYear: 60, population: { from: 200, to: tribe.population } });
    expect(r.population.from + r.births + r.wanderers - r.died - r.starved).toBe(r.population.to);
    expect(r.events.some((e: any) => e.text === "Lên cấp Bộ lạc.")).toBe(true);
    now = t0 + 61 * YEAR_MS;
    expect((await call("/api/tribe/seen", token, { year: 60 })).body.tribe.report.years).toBe(61);
    expect((await call("/api/tribe/seen", token, { year: 61 })).body.tribe.report).toBeNull();
    now = t0 + 62 * YEAR_MS;
    expect((await call("/api/tribe", token)).body.tribe.report).toMatchObject({ years: 1, fromYear: 61 });
  });

  it("chỉnh nghề được lưu, tính bù trước khi đổi, và từ chối số sai", async () => {
    const t0 = now = start, { token } = await player("nghe", 25), jobs = { farm: 0, gather: 50, build: 40, guard: 10 };
    now = t0 + 20 * YEAR_MS;
    const before = newTribe(25); for (let k = 0; k < 20; k++) stepYear(before);
    const set = (await call("/api/tribe/jobs", token, { jobs })).body.tribe;
    expect(set).toMatchObject({ year: 20, population: population(before), autoJobs: false, jobs });
    for (const bad of [{ ...jobs, farm: 1 }, { ...jobs, farm: -10, guard: 20 }, { farm: 100 }, "x", undefined]) expect((await call("/api/tribe/jobs", token, { jobs: bad })).status).toBe(400);
    now = t0 + 40 * YEAR_MS;
    const hungry = (await call("/api/tribe", token)).body.tribe;
    expect(hungry.report.starved).toBeGreaterThan(0);
    expect(hungry.report.events.filter((e: any) => e.kind === "hunger").length).toBeLessThanOrEqual(2);
    expect((await call("/api/tribe/jobs", token, { jobs: null })).body.tribe.autoJobs).toBe(true);
  });

  it("bổ nhiệm: gửi lại cùng yêu cầu không lấy thêm người", async () => {
    now = start;
    const { token } = await player("bo_nhiem", 26), requestId = randomUUID(), ask = { requestId, band: 3, root: 0, realm: 0 };
    const one = (await call("/api/tribe/appoint", token, ask)).body, two = (await call("/api/tribe/appoint", token, ask)).body;
    expect(one).toMatchObject({ id: 1, duplicate: false }); expect(two).toMatchObject({ id: null, duplicate: true });
    expect(two.tribe.named).toEqual(one.tribe.named); expect(two.tribe.population).toBe(200);
    expect((await call("/api/tribe/appoint", token, { requestId: randomUUID(), band: 8, root: 4, realm: 2 })).status).toBe(400);
    expect((await call("/api/tribe/appoint", token, { requestId: randomUUID(), band: 9, root: 0, realm: 0 })).status).toBe(400);
  });

  it("đặt, nâng, dời, dỡ công trình qua API; gửi lại cùng yêu cầu không trừ hai lần", async () => {
    now = start;
    const { id, token } = await player("xay", 27), land = (body: object, requestId = randomUUID()) => call("/api/tribe/land", token, { requestId, ...body });
    const ask = randomUUID(), one = (await land({ type: "place", id: 37, cells: [0, 1] }, ask)).body, two = (await land({ type: "place", id: 37, cells: [0, 1] }, ask)).body;
    expect([one.duplicate, two.duplicate]).toEqual([false, true]);
    expect(two.tribe).toMatchObject({ wood: 60, stone: 10, work: { now: 20 }, steward: true });
    expect(two.tribe.land.cells.slice(0, 3)).toEqual([297, 297, 0]); expect(two.tribe.land.parcels).toEqual([[0, 0]]);
    expect(two.tribe.services).toEqual([expect.objectContaining({ key: "san_luong:luong_thuc", served: 84 })]);
    for (const [body, error] of [
      [{ type: "place", id: 37, cells: [0] }, "đã có công trình"], [{ type: "place", id: 37, cells: [100] }, "chưa thuộc"], [{ type: "place", id: 9999, cells: [5] }, "Không có"],
      [{ type: "place", id: 4, cells: [5] }, "Cần lên Bộ lạc"], [{ type: "place", id: 326, cells: [5] }, "chưa xây được"], [{ type: "upgrade", cells: [0] }, "Cần lên Bộ lạc"],
      [{ type: "place", id: 37, cells: [5] }, "Chưa đủ vật liệu"], [{ type: "place", id: 37, cells: [] }, "Chọn từ 1"], [{ type: "boom" }, "không hợp lệ"], [{ type: "steward", on: 1 }, "không hợp lệ"],
    ] as const) { const r = await land(body); expect(r.status).toBe(400); expect(r.body.error).toContain(error); }
    expect((await land({ type: "move", from: 1, to: 12 })).body.tribe.land.cells.slice(0, 13)).toEqual([297, ...Array(11).fill(0), 297]);
    expect((await land({ type: "demolish", cells: [12] })).body.tribe).toMatchObject({ wood: 70, stone: 20 });
    expect((await land({ type: "steward", on: false })).body.tribe.steward).toBe(false);
    expect((await call("/api/tribe/skip", token, { requestId: randomUUID(), years: 5 })).status).toBe(404);
    const skip = await app.tribes.skip(id, randomUUID(), { years: 5 }, now);
    expect(skip).toMatchObject({ year: 5, nextYearAt: start + YEAR_MS, report: { years: 5 } });
  });
});

it("bộ lạc còn nguyên sau khi tắt và mở lại máy chủ", async () => {
  const dir = await mkdtemp(join(tmpdir(), "bo-lac-"));
  try {
    let db = await openDatabase("", dir), pool = new TaskPool(1), app = gameServer(db, pool);
    const { id } = await app.service.register({ username: "ben_vung", password: "test-local-123", name: "Bền" }, start);
    await app.tribes.create(id, { name: "Bền" }, start, 5);
    let view;
    for (let k = 1; k <= 5; k++) view = await app.tribes.state(id, start + k * 80 * YEAR_MS);
    expect(view!.named.length).toBeGreaterThan(0);
    await pool.close(); await db.close();
    db = await openDatabase("", dir); pool = new TaskPool(1); app = gameServer(db, pool);
    expect(await app.tribes.state(id, start + 400 * YEAR_MS)).toEqual(view);
    await pool.close(); await db.close();
  } finally { await rm(dir, { recursive: true, force: true }); }
}, 60000);

it("báo cáo dài vẫn gọn và giữ chuyện lên cấp", () => {
  const t = newTribe(6), report = startReport(t);
  for (let y = 0; y < 700; y++) { if (y === 500) setJobs(t, { farm: 20, gather: 40, build: 30, guard: 10 }); recordYear(report, t, stepYear(t)); }
  expect(report.events.length).toBe(MAX_EVENTS);
  expect(report.events.filter((e) => e.kind === "tier").length).toBe(t.tier);
});

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { decode, encode } from "../src/clan/codec.js";
import { newClan } from "../src/clan/clan.js";
import { catchUp, YEAR_MS } from "../src/clan/play.js";
import { startReport } from "../src/clan/report.js";
import { loadClan } from "../src/clan/store.js";
import { migrate, openDatabase, type Database } from "../src/db.js";
import { gameServer } from "../src/http.js";
import { admin } from "../src/quan-tri.js";
import { TaskPool } from "../src/tasks/pool.js";

describe("vận hành", () => {
  let db: Database, pool: TaskPool, app: ReturnType<typeof gameServer>, base: string, now = 1800000000000;
  const call = async (path: string, body?: unknown, token?: string, extra: Record<string, string> = {}) => {
    const res = await fetch(base + path, { method: body === undefined ? "GET" : "POST", body: body === undefined ? undefined : JSON.stringify(body), headers: { "Content-Type": "application/json", "X-Game-Native": "1", ...(token ? { Authorization: "Bearer " + token } : {}), ...extra } });
    return { status: res.status, body: await res.json() as any };
  };
  const join = async (username: string, extra = {}) => (await call("/api/auth/register", { username, password: "test-local-123", name: username, ...extra }, undefined, { "X-Forwarded-For": username })).body.token as string;
  const count = async (sql: string, values: unknown[] = []) => Number((await db.query(sql, values)).rows[0]!.n);
  beforeAll(async () => {
    db = await openDatabase(process.env.TEST_DATABASE_URL ?? "", ":memory:"); pool = new TaskPool(2); app = gameServer(db, pool, { clock: () => now, trustProxy: true });
    await new Promise<void>((r) => app.server.listen(0, "127.0.0.1", r)); base = `http://127.0.0.1:${(app.server.address() as { port: number }).port}`;
  }, 60000);
  afterAll(async () => { if (app) await new Promise<void>((r) => app.server.close(() => r())); await pool?.close(); await db?.close(); });

  it("migration chạy đúng một lần, kể cả khi hai máy chủ khởi động cùng lúc", async () => {
    expect(await migrate(db)).toEqual([]); await db.query("DELETE FROM game_schema WHERE name='017_van_hanh'");
    const twice = await Promise.all([migrate(db), migrate(db)]); expect(twice.flat()).toEqual(["017_van_hanh"]);
    expect((await call("/health")).body.ok).toBe(true);
  });
  it("người chơi bộ lạc không bị tạo lãnh thổ sinh vật, mở bản cũ thì mới tạo", async () => {
    const token = await join("nguoi_moi"), id = (await db.query("SELECT id FROM game_accounts WHERE username='nguoi_moi'")).rows[0]!.id;
    expect(await count("SELECT COUNT(*) AS n FROM game_worlds WHERE account_id=$1", [id])).toBe(0);
    const both = await Promise.all([call("/api/state", undefined, token), call("/api/state", undefined, token)]); for (const r of both) expect(r.body.units).toHaveLength(16);
    expect(await count("SELECT COUNT(*) AS n FROM game_worlds WHERE account_id=$1", [id])).toBe(1);
  });
  it("đổi mật khẩu cần mật khẩu cũ và đăng xuất máy khác", async () => {
    const one = await join("doi_mk"), two = (await call("/api/auth/login", { username: "doi_mk", password: "test-local-123" })).body.token;
    expect((await call("/api/auth/password", { password: "sai-mat-khau", next: "mat-khau-moi-1" }, one)).status).toBe(403);
    expect((await call("/api/auth/password", { password: "test-local-123", next: "ngan" }, one)).status).toBe(400);
    expect((await call("/api/auth/password", { password: "test-local-123", next: "mat-khau-moi-1" }, one)).status).toBe(200);
    expect((await call("/api/clan", undefined, two)).status).toBe(401); expect((await call("/api/clan", undefined, one)).status).not.toBe(401);
    expect((await call("/api/auth/login", { username: "doi_mk", password: "test-local-123" })).status).toBe(401);
    expect((await call("/api/auth/login", { username: "doi_mk", password: "mat-khau-moi-1" })).status).toBe(200);
  });
  it("xóa tài khoản dọn sạch dữ liệu và đăng ký lại tên cũ được", async () => {
    const token = await join("xoa_het"); expect((await call("/api/clan", { name: "Mây Trắng" }, token)).status).toBe(200);
    const id = (await db.query("SELECT id FROM game_accounts WHERE username='xoa_het'")).rows[0]!.id;
    expect((await call("/api/auth/delete", { password: "sai-mat-khau" }, token)).status).toBe(403);
    expect((await call("/api/auth/delete", { password: "test-local-123" }, token)).status).toBe(200); expect((await call("/api/clan", undefined, token)).status).toBe(401);
    for (const table of ["game_clans", "game_sessions", "game_commands", "game_worlds"]) expect(await count(`SELECT COUNT(*) AS n FROM ${table} WHERE account_id=$1`, [id])).toBe(0);
    expect(await join("xoa_het")).toBeTruthy();
  });
  it("giới hạn theo địa chỉ khách thật sau proxy, không tin phần khách tự gửi", async () => {
    const hit = (n: number, via: string) => call("/api/auth/login", { username: `khong_co_${n}`, password: "sai-mat-khau" }, undefined, { "X-Forwarded-For": via });
    const same = []; for (let n = 0; n < 31; n++) same.push((await hit(n, `1.2.3.${n}, 9.9.9.9`)).status);
    expect(same.slice(0, 30)).not.toContain(429); expect(same[30]).toBe(429); expect((await hit(99, "8.8.8.8")).status).toBe(401);
    const guess = []; for (let n = 0; n < 11; n++) guess.push((await hit(500, `7.7.7.${n}`)).status); expect(guess[9]).toBe(401); expect(guess[10]).toBe(429);
  });
  it("trang do chính máy chủ phục vụ gọi được API, trang lạ thì không", async () => {
    const from = async (origin: string) => (await call("/api/auth/login", { username: "ai_do", password: "sai-mat-khau" }, undefined, { Origin: origin, "X-Forwarded-For": "5.5.5.5" })).status, host = base.slice(7);
    expect(await from(base)).toBe(401); expect(await from(`https://${host}`)).toBe(401);
    for (const bad of ["http://ke-la.vn", `http://${host}.ke-la.vn`, `http://ke-la.vn/${host}`, "null", "http://127.0.0.1:1"]) expect(await from(bad)).toBe(403);
  });
  it("tính bù ở luồng khác cho kết quả y hệt", async () => {
    const make = () => { const clan = newClan(11); return { clan, report: startReport(clan), name: "", version: 0, lastYearAt: 0 }; }, at = 84 * YEAR_MS + 5, here = make(), there = make();
    const years = catchUp(here, at), done = await pool.run<{ state: Uint8Array; lastYearAt: number; years: number }>({ type: "clan", state: encode(there.clan, there.report), lastYearAt: 0, now: at });
    expect(done.years).toBe(years); expect(done.lastYearAt).toBe(here.lastYearAt); expect(decode(done.state)).toEqual(decode(encode(here.clan, here.report)));
  });
  it("vắng lâu rồi quay lại qua API vẫn đủ năm và chỉ tính một lần", async () => {
    const token = await join("vang_lau"); await call("/api/clan", { name: "Sương Mù" }, token); now += 72 * YEAR_MS;
    const [a, b] = await Promise.all([call("/api/clan", undefined, token), call("/api/clan", undefined, token)]); expect([a.status, b.status]).toEqual([200, 200]);
    const id = (await db.query("SELECT id FROM game_accounts WHERE username='vang_lau'")).rows[0]!.id, s = await loadClan(db, id); expect(s!.clan.year).toBe(72); expect(s!.lastYearAt).toBe(now);
  });
  it("dọn mã yêu cầu cũ, giữ mã mới", async () => {
    const id = (await db.query("SELECT id FROM game_accounts WHERE username='vang_lau'")).rows[0]!.id; await db.query("DELETE FROM game_commands");
    for (const age of [4, 1]) await db.query("INSERT INTO game_commands(account_id,id,created_at) VALUES($1,$2,$3)", [id, randomUUID(), now - age * 86400000]);
    await app.service.expire(now); expect(await count("SELECT COUNT(*) AS n FROM game_commands")).toBe(1);
  });
  it("lệnh quản trị: khóa, mở, tặng, đặt lại mật khẩu, thống kê", async () => {
    const token = await join("duoc_tang"); await call("/api/clan", { name: "Lửa Hồng" }, token);
    const id = (await db.query("SELECT id FROM game_accounts WHERE username='duoc_tang'")).rows[0]!.id, before = (await loadClan(db, id))!.clan.gold;
    await admin(db, ["tang", "duoc_tang", "vang", "25", "đền", "bù"], now); expect((await loadClan(db, id))!.clan.gold).toBe(before + 25);
    for (const bad of [["tang", "duoc_tang", "vang", "-5", "x"], ["tang", "duoc_tang", "vang", "5"], ["khoa", "duoc_tang"], ["mo", "khong_ai"], ["la"]]) await expect(admin(db, bad, now)).rejects.toThrow();
    await admin(db, ["khoa", "duoc_tang", "gian lận"], now); expect((await call("/api/clan", undefined, token)).status).toBe(401); expect((await call("/api/auth/login", { username: "duoc_tang", password: "test-local-123" })).status).toBe(403);
    await admin(db, ["mo", "duoc_tang"], now); const next = /: (\S+)\n/.exec(await admin(db, ["mat-khau", "duoc_tang"], now))![1]; expect((await call("/api/auth/login", { username: "duoc_tang", password: next })).status).toBe(200);
    expect(await admin(db, ["thong-ke"], now)).toContain("Bộ lạc người chơi:"); expect(await count("SELECT COUNT(*) AS n FROM game_admin_log WHERE username='duoc_tang'")).toBe(4);
  });
});

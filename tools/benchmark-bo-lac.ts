/**
 * Đo sức chịu tải của máy chủ bộ lạc qua HTTP với database thật.
 *   DATABASE_URL=postgresql://…/<database trống> pnpm bench:bo-lac [số bộ lạc] [số người bấm cùng lúc] [giây]
 * Chỉ chạy với database trống dành riêng để đo; có dữ liệu thì dừng.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { tokenHash } from "../apps/server/src/auth.js";
import { openDatabase } from "../apps/server/src/db.js";
import { gameServer } from "../apps/server/src/http.js";
import { TaskPool } from "../apps/server/src/tasks/pool.js";
import { NpcService } from "../apps/server/src/clan/world-service.js";

async function main(): Promise<void> {
  const [clans = 200, users = 50, seconds = 15] = process.argv.slice(2).map(Number);
  if (!process.env.DATABASE_URL) throw new Error("Cần DATABASE_URL trỏ tới một database trống.");
  const db = await openDatabase(); if (Number((await db.query("SELECT COUNT(*) AS n FROM game_accounts")).rows[0]!.n)) { await db.close(); throw new Error("Database này đã có dữ liệu, không đo ở đây."); }
  const pool = new TaskPool(2), clock = Date.now, app = gameServer(db, pool, { clock });
  // Nuôi ít bộ lạc rồi nhân bản cho nhanh; tuổi 0 tới 60 ngày.
  const grown = 24, npcs = new NpcService(db, pool, grown); let at = performance.now(); await npcs.fill(clock());
  await Promise.all([1, 2].map(async () => { while (await npcs.step(clock())); })); console.log(`Nuôi ${grown} bộ lạc máy tuổi 0–60 ngày: ${((performance.now() - at) / 1000).toFixed(1)} giây`);
  const sample = (await db.query("SELECT * FROM game_clans ORDER BY account_id")).rows, tokens: string[] = [];
  for (let k = 0; k < clans; k++) {
    const id = randomUUID(), token = randomBytes(32).toString("hex"), c = sample[k % grown]!; tokens.push(token);
    await db.query("INSERT INTO game_accounts(id,username,display_name,password_hash,created_at) VALUES($1,$2,$2,'#',0)", [id, `do_${k}`]);
    await db.query("INSERT INTO game_clans(account_id,name,year,last_year_at,tier,population,version,state,power,best_realm) VALUES($1,$2,$3,$4,$5,$6,1,$7,$8,$9)", [id, `Đo ${k}`, c.year, c.last_year_at, c.tier, c.population, c.state, c.power, c.best_realm]);
    await db.query("INSERT INTO game_sessions(token_hash,account_id,expires_at) VALUES($1,$2,$3)", [tokenHash(token), id, clock() + 86400000]);
  }
  await new Promise<void>((r) => app.server.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${(app.server.address() as { port: number }).port}`, took: Record<string, number[]> = {}, failed: Record<string, number> = {};
  // Lượt đầu: ai cũng vừa vắng tới 2 ngày nên phải tính bù.
  at = performance.now(); let first = 0; await Promise.all(Array.from({ length: users }, async () => { while (first < clans) await (await fetch(base + "/api/clan", { headers: { Authorization: "Bearer " + tokens[first++]! } })).arrayBuffer(); }));
  console.log(`${clans} người quay lại cùng lúc sau khi vắng: tính bù xong hết trong ${((performance.now() - at) / 1000).toFixed(1)} giây`);
  const end = performance.now() + seconds * 1000;
  // Mỗi vòng: xem bộ lạc, một thao tác, xem danh sách người, thế giới. Không nghỉ giữa các lần bấm. Giới hạn 180 lần một phút mỗi tài khoản nên xoay vòng tài khoản.
  let turn = 0; at = performance.now();
  await Promise.all(Array.from({ length: users }, async () => {
    while (performance.now() < end) {
      const token = tokens[turn++ % clans]!;
      for (const [name, path, body] of [["xem", "/api/clan"], ["thao tác", "/api/clan/act", { requestId: randomUUID(), action: { type: "settings", autoRice: true } }], ["danh sách", "/api/clan/people"], ["thế giới", "/api/clan/world"]] as const) {
        const start = performance.now(), res = await fetch(base + path, { method: body ? "POST" : "GET", body: body && JSON.stringify(body), headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", "X-Game-Native": "1" } }); await res.arrayBuffer();
        if (res.ok) (took[name] ??= []).push(performance.now() - start); else failed[`${name} ${res.status}`] = (failed[`${name} ${res.status}`] ?? 0) + 1;
      }
    }
  }));
  const spent = (performance.now() - at) / 1000, all = Object.values(took).flat();
  for (const [name, list] of Object.entries(took)) { list.sort((a, b) => a - b); console.log(`${name}: ${list.length} lần, giữa ${list[list.length >> 1]!.toFixed(0)} ms, 95% dưới ${list[Math.floor(list.length * 0.95)]!.toFixed(0)} ms`); }
  console.log(`${(all.length / spent).toFixed(0)} yêu cầu mỗi giây với ${users} người bấm liên tục, ${clans} bộ lạc. Lỗi:`, failed);
  const size = (await db.query("SELECT pg_total_relation_size('game_clans') AS n,AVG(octet_length(state)) AS one FROM game_clans")).rows[0]!; console.log(`Bảng bộ lạc ${(Number(size.n) / 1048576).toFixed(1)} MB, trung bình ${(Number(size.one) / 1024).toFixed(0)} KB một bộ lạc.`);
  await new Promise<void>((r) => { app.server.close(() => r()); app.server.closeAllConnections(); }); await pool.close(); await db.close();
}
void main().catch((error) => { console.error((error as Error).message); process.exitCode = 1; });

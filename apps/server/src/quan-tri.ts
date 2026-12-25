/**
 * Việc của người quản trị, chạy trên máy chủ:
 *   pnpm quan-tri thong-ke
 *   pnpm quan-tri mat-khau <tên>            đặt lại mật khẩu ngẫu nhiên, in ra một lần
 *   pnpm quan-tri khoa <tên> <lý do>        khóa và đăng xuất ngay;  mo <tên>  để mở lại
 *   pnpm quan-tri tang <tên> vang|bac <số> <lý do>
 */
import { randomBytes } from "node:crypto";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { setPassword } from "./auth.js";
import { ClanService } from "./clan/service.js";
import { openDatabase, type Database } from "./db.js";

const DAY = 86400000;
export async function admin(db: Database, args: readonly string[], now: number): Promise<string> {
  const [command, username = "", ...rest] = args;
  if (command === "thong-ke") {
    const one = async (sql: string, values: unknown[] = []) => Number((await db.query(sql, values)).rows[0]!.n);
    return [`Tài khoản: ${await one("SELECT COUNT(*) AS n FROM game_accounts WHERE username NOT LIKE '#%'")}, mới trong 24 giờ: ${await one("SELECT COUNT(*) AS n FROM game_accounts WHERE created_at>$1 AND username NOT LIKE '#%'", [now - DAY])}`,
      `Bộ lạc người chơi: ${await one("SELECT COUNT(*) AS n FROM game_clans WHERE NOT npc")}, chơi trong 24 giờ: ${await one("SELECT COUNT(*) AS n FROM game_clans WHERE last_year_at>$1 AND NOT npc", [now - DAY])}, trong 7 ngày: ${await one("SELECT COUNT(*) AS n FROM game_clans WHERE last_year_at>$1 AND NOT npc", [now - 7 * DAY])}`,
      `Bộ lạc máy: ${await one("SELECT COUNT(*) AS n FROM game_clans WHERE npc")}`,
      `Dân đông nhất: ${await one("SELECT COALESCE(MAX(population),0) AS n FROM game_clans")}, lệnh chợ đen đang treo: ${await one("SELECT COUNT(*) AS n FROM game_market")}`,
      `Dữ liệu bộ lạc: ${(await one("SELECT COALESCE(SUM(octet_length(state)),0) AS n FROM game_clans") / 1048576).toFixed(1)} MB`].join("\n");
  }
  if (!["mat-khau", "khoa", "mo", "tang"].includes(command ?? "")) throw new Error("Lệnh: thong-ke | mat-khau <tên> | khoa <tên> <lý do> | mo <tên> | tang <tên> vang|bac <số> <lý do>");
  const name = username.toLowerCase(), account = (await db.query("SELECT id FROM game_accounts WHERE username=$1", [name])).rows[0]?.id as string | undefined;
  if (!account) throw new Error(`Không có tài khoản ${name}.`);
  const note = (what: string) => db.query("INSERT INTO game_admin_log(username,action,note,created_at) VALUES($1,$2,$3,$4)", [name, command, what, now]);
  if (command === "mat-khau") { const next = randomBytes(9).toString("base64url"); await setPassword(db, account, next); await note(""); return `Mật khẩu mới của ${name}: ${next}\nNhắc người chơi đổi lại sau khi đăng nhập.`; }
  if (command === "tang") {
    const [kind, amount, ...why] = rest, n = Number(amount);
    if ((kind !== "vang" && kind !== "bac") || !Number.isSafeInteger(n) || n < 1 || n > 10_000_000 || !why.length) throw new Error("Cách dùng: tang <tên> vang|bac <số> <lý do>");
    const left = await new ClanService(db).gift(account, kind === "vang" ? { gold: n } : { silver: n }, now); await note(`${kind} ${n}: ${why.join(" ")}`);
    return `Đã tặng. ${name} đang có ${left.gold} vàng, ${left.silver} bạc.`;
  }
  if (command === "khoa" && !rest.length) throw new Error("Cách dùng: khoa <tên> <lý do>");
  await db.query("UPDATE game_accounts SET locked_at=$2 WHERE id=$1", [account, command === "khoa" ? now : null]);
  if (command === "khoa") await db.query("DELETE FROM game_sessions WHERE account_id=$1", [account]);
  await note(rest.join(" ")); return command === "khoa" ? `Đã khóa ${name}.` : `Đã mở khóa ${name}.`;
}
if (/quan-tri\.m?[jt]s$/.test(process.argv[1] ?? "")) {
  try { loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url))); } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  const db = await openDatabase();
  try { console.log(await admin(db, process.argv.slice(2), Date.now())); } catch (error) { console.error((error as Error).message); process.exitCode = 1; } finally { await db.close(); }
}

import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Database, Sql } from "./db.js";
import { GameError } from "./game/model.js";

const scrypt = promisify(scryptCallback);
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
export const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
export async function passwordHash(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, 64) as Buffer;
  return `${salt}:${key.toString("hex")}`;
}
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash || hash.length !== 128) return false;
  const key = await scrypt(password, salt, 64) as Buffer;
  return timingSafeEqual(key, Buffer.from(hash, "hex"));
}
export function credentials(input: unknown): { username: string; password: string; name: string } {
  if (!input || typeof input !== "object") throw new GameError("Thông tin đăng nhập không hợp lệ.");
  const { username, password, name } = input as Record<string, unknown>;
  if (typeof username !== "string" || !/^[a-zA-Z0-9_]{3,24}$/.test(username)) throw new GameError("Tên đăng nhập gồm 3–24 chữ, số hoặc dấu gạch dưới.");
  if (typeof password !== "string" || password.length < 8 || password.length > 128) throw new GameError("Mật khẩu cần từ 8 đến 128 ký tự.");
  const display = typeof name === "string" ? name.trim() : username;
  if (!display || display.length > 40) throw new GameError("Tên hiển thị cần từ 1 đến 40 ký tự.");
  return { username: username.toLowerCase(), password, name: display };
}
export async function createSession(tx: Sql, id: string, now: number): Promise<{ token: string; expiresAt: number }> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = now + SESSION_MS;
  await tx.query("INSERT INTO game_sessions(token_hash,account_id,expires_at) VALUES($1,$2,$3)", [tokenHash(token),id,expiresAt]);
  return { token, expiresAt };
}
export async function authenticate(db: Sql, token: string | undefined, now: number): Promise<string> {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) throw new GameError("Bạn cần đăng nhập.", 401);
  const { rows } = await db.query("SELECT account_id FROM game_sessions WHERE token_hash=$1 AND expires_at>$2", [tokenHash(token),now]);
  if (!rows[0]) throw new GameError("Phiên đã hết hạn. Vui lòng đăng nhập lại.", 401);
  return rows[0].account_id;
}
export async function login(db: Database, input: unknown, now: number) {
  const data = credentials(input);
  const { rows } = await db.query("SELECT id,password_hash FROM game_accounts WHERE username=$1", [data.username]);
  // Hash giả giữ chi phí kiểm tra tương tự khi tài khoản không tồn tại.
  const stored = rows[0]?.password_hash ?? "00000000000000000000000000000000:" + "0".repeat(128);
  if (!await verifyPassword(data.password, stored) || !rows[0]) throw new GameError("Tên đăng nhập hoặc mật khẩu chưa đúng.", 401);
  return db.transaction(async (tx) => ({ id: rows[0]!.id as string, ...await createSession(tx, rows[0]!.id, now) }));
}
export { randomUUID };

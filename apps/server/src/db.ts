import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

export interface Sql {
  query<T extends Record<string, any> = Record<string, any>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}
export interface Database extends Sql {
  transaction<T>(run: (tx: Sql) => Promise<T>): Promise<T>;
  close(): Promise<void>;
  readonly mode: "postgres" | "embedded";
}

export async function openDatabase(url = process.env.DATABASE_URL, dir = process.env.GAME_DATA_DIR): Promise<Database> {
  let db: Database;
  if (url) {
    const pool = new pg.Pool({ connectionString: url, max: Number(process.env.DATABASE_POOL ?? 10) });
    // Mất kết nối lúc rảnh (database khởi động lại) chỉ ghi lại, lần sau tự nối; không để cả máy chủ dừng.
    pool.on("error", (error) => console.error("Mất kết nối database:", error.message));
    db = {
      mode: "postgres",
      query: (sql, params) => pool.query(sql, params),
      async transaction(run) {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const result = await run(client);
          await client.query("COMMIT");
          return result;
        } catch (error) { await client.query("ROLLBACK").catch(() => undefined); throw error; }
        finally { client.release(); }
      },
      close: () => pool.end(),
    };
  } else {
    const dataDir = dir === ":memory:" ? undefined : resolve(dir ?? fileURLToPath(new URL("../../../data/game-db", import.meta.url)));
    if (dataDir) await mkdir(dataDir, { recursive: true });
    const embedded = new PGlite(dataDir);
    await embedded.waitReady;
    db = {
      mode: "embedded",
      query: (sql, params) => embedded.query(sql, params),
      transaction: (run) => embedded.transaction((tx) => run(tx)),
      close: () => embedded.close(),
    };
  }
  await migrate(db);
  return db;
}

/** 001 và 002 là lược đồ nháp đầu tiên, không dùng nữa. Thêm file mới vào cuối, không sửa file đã phát hành. */
const MIGRATIONS = ["003_gameplay", "004_gene_seal", "005_social_ecosystem", "006_migration_cooldown", "007_quests", "008_plots", "009_life", "010_landform", "011_food_stock", "012_challenge_tile", "013_tribe", "014_tribe_buildings", "015_clan", "016_market", "017_van_hanh", "018_the_gioi"];
/** Mỗi file chạy đúng một lần, ghi lại ở game_schema. Khóa để hai máy chủ khởi động cùng lúc không chạy chồng nhau. */
export async function migrate(db: Database): Promise<string[]> {
  return db.transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock(7000,1)");
    await tx.query("CREATE TABLE IF NOT EXISTS game_schema (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
    const done = new Set((await tx.query("SELECT name FROM game_schema")).rows.map((r) => r.name as string)), fresh = MIGRATIONS.filter((name) => !done.has(name));
    for (const name of fresh) {
      const schema = await readFile(new URL(`../sql/${name}.sql`, import.meta.url), "utf8");
      for (const statement of schema.replace(/--[^\r\n]*/g, "").split(";").map((s) => s.trim()).filter(Boolean)) await tx.query(statement);
      await tx.query("INSERT INTO game_schema(name) VALUES($1)", [name]);
    }
    return fresh;
  });
}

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
    const pool = new pg.Pool({ connectionString: url, max: 10 });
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
        } catch (error) { await client.query("ROLLBACK"); throw error; }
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
  // Migration idempotent; PostgreSQL máy chủ và bản nhúng dùng cùng lược đồ.
  for(const file of ["003_gameplay.sql","004_gene_seal.sql","005_social_ecosystem.sql","006_migration_cooldown.sql","007_quests.sql","008_plots.sql","009_life.sql","010_landform.sql","011_food_stock.sql","012_challenge_tile.sql","013_tribe.sql","014_tribe_buildings.sql","015_clan.sql","016_market.sql"]){
    const schema=await readFile(new URL("../sql/"+file,import.meta.url),"utf8");
    await db.transaction(async(tx)=>{for(const statement of schema.replace(/--[^\r\n]*/g,"").split(";").map((s)=>s.trim()).filter(Boolean))await tx.query(statement);});
  }
  return db;
}

/** Lưu, nạp và tính bù bộ lạc. Tính một năm chỉ tốn vài phần trăm mili giây nên chạy thẳng, không cần worker. */
import { randomBytes } from "node:crypto";
import type { Database, Sql } from "../db.js";
import { GameError } from "../game/model.js";
import { integer, object, text } from "../game/validation.js";
import { settle, sumLand } from "./land.js";
import * as R from "./rules.js";
import { packEvents, packTotals, startReport, unpackReport } from "./report.js";
import { appointOne, catchUp, landAction, changeJobs, markSeen, skipYears, tribeView, type StoredTribe, type TribeView } from "./play.js";
import { newTribe, type Jobs, type LandAction, type Tribe } from "./tribe.js";

export async function loadTribe(sql: Sql, accountId: string): Promise<StoredTribe | undefined> {
  const row = (await sql.query("SELECT * FROM game_tribes WHERE account_id=$1 FOR UPDATE", [accountId])).rows[0];
  if (!row) return undefined;
  const named = (await sql.query("SELECT id,root,element,realm,born FROM game_tribe_named WHERE account_id=$1 ORDER BY id", [accountId])).rows;
  const [farm, gather, build, guard] = row.jobs as number[];
  // Bộ lạc lưu trước khi có đất: dựng sẵn nhà cho đủ số chỗ ở cũ.
  const cells = row.cells.length ? row.cells as number[] : settle(row.tier, row.homes);
  const tribe: Tribe = {
    seed: Number(row.seed), year: row.year, tickCarry: 0, tier: row.tier, people: Int32Array.from(row.people), nextId: row.next_id,
    named: named.map((p) => ({ id: p.id, root: p.root, element: p.element, realm: p.realm, born: p.born })),
    homes: sumLand(cells).homes, cells, work: row.work, steward: row.steward, food: Number(row.food), wood: Number(row.wood), stone: Number(row.stone), fate: row.fate,
    jobs: farm === undefined ? undefined : { farm, gather: gather!, build: build!, guard: guard! },
  };
  return { accountId, name: row.name, tribe, lastYearAt: Number(row.last_year_at), version: row.version,
    report: unpackReport((row.report as unknown[]).map(Number), row.events) };
}

export async function saveTribe(sql: Sql, s: StoredTribe): Promise<void> {
  const t = s.tribe, j = t.jobs;
  s.version++;
  await sql.query(`UPDATE game_tribes SET year=$2,last_year_at=$3,tier=$4,people=$5,next_id=$6,homes=$7,food=$8,wood=$9,stone=$10,jobs=$11,fate=$12,report=$13,events=$14,version=$15,cells=$16,work=$17,steward=$18 WHERE account_id=$1`,
    [s.accountId, t.year, s.lastYearAt, t.tier, [...t.people], t.nextId, t.homes, t.food, t.wood, t.stone, j ? [j.farm, j.gather, j.build, j.guard] : [], t.fate,
      packTotals(s.report.totals), packEvents(s.report.events), s.version, t.cells, t.work, t.steward]);
  await sql.query("DELETE FROM game_tribe_named WHERE account_id=$1", [s.accountId]);
  if (t.named.length) await sql.query(`INSERT INTO game_tribe_named(account_id,id,root,element,realm,born)
    SELECT $1::uuid,* FROM unnest($2::int[],$3::int[],$4::int[],$5::int[],$6::int[])`,
    [s.accountId, t.named.map((p) => p.id), t.named.map((p) => p.root), t.named.map((p) => p.element), t.named.map((p) => p.realm), t.named.map((p) => p.born)]);
}

export class TribeService {
  constructor(private readonly db: Database) {}

  /** Khóa dòng bộ lạc, tính bù, làm thao tác, rồi mới lưu: hai yêu cầu cùng lúc không tính một năm hai lần. */
  private async change<T>(id: string, now: number, run: (s: StoredTribe, tx: Sql) => Promise<{ save: boolean; value: T }>): Promise<{ view: TribeView; value: T }> {
    return this.db.transaction(async (tx) => {
      const s = await loadTribe(tx, id);
      if (!s) throw new GameError("Bạn chưa lập bộ lạc.", 404);
      const years = catchUp(s, now), { save, value } = await run(s, tx);
      if (years || save) await saveTribe(tx, s);
      return { view: tribeView(s, now), value };
    });
  }

  async state(id: string, now: number): Promise<TribeView | null> {
    if (!(await this.db.query("SELECT 1 FROM game_tribes WHERE account_id=$1", [id])).rows.length) return null;
    return (await this.change(id, now, async () => ({ save: false, value: null }))).view;
  }

  async create(id: string, input: unknown, now: number, seed = randomBytes(4).readUInt32LE()): Promise<TribeView> {
    const name = text(object(input).name, 2, 40), tribe = newTribe(seed);
    return this.db.transaction(async (tx) => {
      const made = await tx.query(`INSERT INTO game_tribes(account_id,name,seed,year,last_year_at,tier,people,next_id,homes,food,wood,stone,fate)
        VALUES($1,$2,$3,0,$4,0,$5,1,0,0,0,0,0) ON CONFLICT DO NOTHING RETURNING account_id`, [id, name, tribe.seed, now, [...tribe.people]]);
      if (!made.rows.length) throw new GameError("Tài khoản này đã có bộ lạc.", 409);
      const s: StoredTribe = { accountId: id, name, tribe, lastYearAt: now, report: startReport(tribe), version: 0 };
      await saveTribe(tx, s);
      return tribeView(s, now);
    });
  }

  /** jobs = null: giao lại cho quản sự tự chia. */
  async jobs(id: string, input: unknown, now: number): Promise<TribeView> {
    const raw = object(input).jobs;
    let jobs: Jobs | undefined;
    if (raw !== null) {
      const j = object(raw), pct = (v: unknown) => integer(v, 0, 100);
      jobs = { farm: pct(j.farm), gather: pct(j.gather), build: pct(j.build), guard: pct(j.guard) };
    }
    return (await this.change(id, now, async (s) => { changeJobs(s, jobs); return { save: true, value: null }; })).view;
  }

  async appoint(id: string, requestId: string, input: unknown, now: number): Promise<{ tribe: TribeView; id: number | null; duplicate: boolean }> {
    const o = object(input), band = integer(o.band, 0, R.BANDS.length - 1), root = integer(o.root, 0, R.ROOTS.length - 1), realm = integer(o.realm, 0, R.GROUP_REALMS - 1);
    const { view, value } = await this.change<{ id: number | null; duplicate: boolean }>(id, now, async (s, tx) => {
      if (!await fresh(tx, id, requestId, now)) return { save: false, value: { id: null, duplicate: true } };
      return { save: true, value: { id: appointOne(s, band, root, realm).id, duplicate: false } };
    });
    return { tribe: view, ...value };
  }

  /** Đặt, nâng, dời, dỡ công trình; bật tắt quản sự dựng nhà. */
  async land(id: string, requestId: string, input: unknown, now: number): Promise<{ tribe: TribeView; duplicate: boolean }> {
    const action = parseLand(input);
    const { view, value } = await this.change(id, now, async (s, tx) => {
      const duplicate = !await fresh(tx, id, requestId, now);
      if (!duplicate) { if (action.type === "steward") s.tribe.steward = action.on; else landAction(s, action); }
      return { save: !duplicate, value: duplicate };
    });
    return { tribe: view, duplicate: value };
  }

  async seen(id: string, year: number, now: number): Promise<TribeView> {
    return (await this.change(id, now, async (s) => ({ save: markSeen(s, year), value: null }))).view;
  }

  /** Chỉ gọi được khi máy chủ bật công cụ chơi thử. */
  async skip(id: string, requestId: string, input: unknown, now: number): Promise<TribeView> {
    const years = integer(object(input).years, 1, 50);
    return (await this.change(id, now, async (s, tx) => {
      const run = await fresh(tx, id, requestId, now);
      if (run) skipYears(s, years);
      return { save: run, value: null };
    })).view;
  }
}

/** true nếu yêu cầu này chưa từng được xử lý. */
async function fresh(tx: Sql, id: string, requestId: string, now: number): Promise<boolean> {
  return (await tx.query("INSERT INTO game_commands(account_id,id,created_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id", [id, requestId, now])).rows.length > 0;
}

function parseLand(input: unknown): LandAction | { type: "steward"; on: boolean } {
  const o = object(input), cell = (v: unknown) => integer(v, 0, R.PARCELS.at(-1)! * R.PARCEL_CELLS - 1);
  const cells = () => { if (!Array.isArray(o.cells) || !o.cells.length || o.cells.length > R.PARCEL_CELLS) throw new GameError(`Chọn từ 1 đến ${R.PARCEL_CELLS} ô.`); return o.cells.map(cell); };
  switch (o.type) {
    case "place": return { type: "place", id: integer(o.id), cells: cells() };
    case "upgrade": case "demolish": return { type: o.type, cells: cells() };
    case "move": return { type: "move", from: cell(o.from), to: cell(o.to) };
    case "steward": if (typeof o.on === "boolean") return { type: "steward", on: o.on };
  }
  throw new GameError("Thao tác trên đất không hợp lệ.");
}

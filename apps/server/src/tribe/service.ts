/** Lưu, nạp và tính bù bộ lạc. Tính một năm chỉ tốn vài phần trăm mili giây nên chạy thẳng, không cần worker. */
import { randomBytes } from "node:crypto";
import { MAX_CATCHUP_TICKS, TICK_MS } from "@gameque/shared";
import type { Database, Sql } from "../db.js";
import { GameError } from "../game/model.js";
import { integer, object, text } from "../game/validation.js";
import * as R from "./rules.js";
import { packEvents, packTotals, recordYear, startReport, unpackReport, type AbsenceReport } from "./report.js";
import { appoint, autoJobs, groupIndex, newTribe, population, realmCounts, setJobs, stepYear, workers, type Jobs, type Tribe } from "./tribe.js";

export const YEAR_MS = R.TRIBE_TICKS_PER_YEAR * TICK_MS;
export const MAX_CATCHUP_YEARS = Math.floor(MAX_CATCHUP_TICKS / R.TRIBE_TICKS_PER_YEAR);

export interface StoredTribe { accountId: string; name: string; tribe: Tribe; lastYearAt: number; report: AbsenceReport; version: number }

/** Tính những năm đã trôi; vắng quá 7 ngày thật thì phần dư bị bỏ. Trả về số năm vừa tính. */
export function catchUp(s: StoredTribe, now: number): number {
  const passed = Math.max(0, Math.floor((now - s.lastYearAt) / YEAR_MS)), years = Math.min(passed, MAX_CATCHUP_YEARS);
  for (let k = 0; k < years; k++) recordYear(s.report, s.tribe, stepYear(s.tribe));
  s.lastYearAt += passed * YEAR_MS;
  return years;
}

export async function loadTribe(sql: Sql, accountId: string): Promise<StoredTribe | undefined> {
  const row = (await sql.query("SELECT * FROM game_tribes WHERE account_id=$1 FOR UPDATE", [accountId])).rows[0];
  if (!row) return undefined;
  const named = (await sql.query("SELECT id,root,element,realm,born FROM game_tribe_named WHERE account_id=$1 ORDER BY id", [accountId])).rows;
  const [farm, gather, build, guard] = row.jobs as number[];
  const tribe: Tribe = {
    seed: Number(row.seed), year: row.year, tickCarry: 0, tier: row.tier, people: Int32Array.from(row.people), nextId: row.next_id,
    named: named.map((p) => ({ id: p.id, root: p.root, element: p.element, realm: p.realm, born: p.born })),
    homes: row.homes, food: Number(row.food), wood: Number(row.wood), stone: Number(row.stone), fate: row.fate,
    jobs: farm === undefined ? undefined : { farm, gather: gather!, build: build!, guard: guard! },
  };
  return { accountId, name: row.name, tribe, lastYearAt: Number(row.last_year_at), version: row.version,
    report: unpackReport((row.report as unknown[]).map(Number), row.events) };
}

export async function saveTribe(sql: Sql, s: StoredTribe): Promise<void> {
  const t = s.tribe, j = t.jobs;
  s.version++;
  await sql.query(`UPDATE game_tribes SET year=$2,last_year_at=$3,tier=$4,people=$5,next_id=$6,homes=$7,food=$8,wood=$9,stone=$10,jobs=$11,fate=$12,report=$13,events=$14,version=$15 WHERE account_id=$1`,
    [s.accountId, t.year, s.lastYearAt, t.tier, [...t.people], t.nextId, t.homes, t.food, t.wood, t.stone, j ? [j.farm, j.gather, j.build, j.guard] : [], t.fate,
      packTotals(s.report.totals), packEvents(s.report.events), s.version]);
  await sql.query("DELETE FROM game_tribe_named WHERE account_id=$1", [s.accountId]);
  if (t.named.length) await sql.query(`INSERT INTO game_tribe_named(account_id,id,root,element,realm,born)
    SELECT $1::uuid,* FROM unnest($2::int[],$3::int[],$4::int[],$5::int[],$6::int[])`,
    [s.accountId, t.named.map((p) => p.id), t.named.map((p) => p.root), t.named.map((p) => p.element), t.named.map((p) => p.realm), t.named.map((p) => p.born)]);
}

export function tribeView(s: StoredTribe, now: number) {
  const t = s.tribe, tier = R.TIERS[t.tier]!, next = R.TIERS[t.tier + 1], x = s.report.totals, units = (n: number) => Math.floor(n / 100);
  const bands = R.BANDS.map((label) => ({ label, count: 0 })), roots = R.ROOTS.map((label) => ({ label, count: 0 }));
  for (let c = 0; c < R.GROUP_REALMS; c++) for (let q = 0; q < R.ROOTS.length; q++) for (let b = 0; b < R.BANDS.length; b++) {
    const n = t.people[groupIndex(b, q, c)]!;
    bands[b]!.count += n; roots[q]!.count += n;
  }
  for (const p of t.named) roots[p.root]!.count++;
  const realms = realmCounts(t);
  return {
    name: s.name, version: s.version, year: t.year, now, nextYearAt: s.lastYearAt + YEAR_MS,
    tier: { index: t.tier, name: tier.name, cap: tier.cap, named: tier.named, spirit: tier.spirit },
    next: next && { name: next.name, population: Math.ceil((tier.cap * R.TIER_POP_PCT) / 100), realm: R.REALMS[next.realm]!, hasRealm: realms.some((n, c) => c >= next.realm && n > 0), wood: next.cost, stone: next.cost, waitedYears: t.fate },
    population: population(t), workers: workers(t), homes: t.homes, food: units(t.food), wood: units(t.wood), stone: units(t.stone),
    jobs: t.jobs ?? autoJobs(t), autoJobs: !t.jobs,
    bands, roots, realms: R.REALMS.map((label, c) => ({ label, count: realms[c]! })),
    named: t.named.map((p) => ({ id: p.id, age: t.year - p.born, root: R.ROOTS[p.root]!, element: p.root ? R.ELEMENTS[p.element]! : null, realm: R.REALMS[p.realm]! })),
    report: x.toYear > x.fromYear ? {
      years: x.toYear - x.fromYear, fromYear: x.fromYear, toYear: x.toYear, population: { from: x.fromPop, to: x.toPop },
      births: x.births, died: x.died, starved: x.starved, wanderers: x.wanderers, hungryYears: x.hungryYears, droughts: x.droughts,
      tier: { from: R.TIERS[x.fromTier]!.name, to: tier.name },
      ascended: R.REALMS.slice(1).map((label, i) => ({ label, count: [x.qi, x.foundation, x.core, x.nascent][i]! })),
      change: { food: units(t.food) - units(x.fromFood), wood: units(t.wood) - units(x.fromWood), stone: units(t.stone) - units(x.fromStone), homes: t.homes - x.fromHomes },
      events: s.report.events.map((e) => ({ year: e.year, kind: e.kind, text: eventText(e) })),
    } : null,
  };
}
export type TribeView = ReturnType<typeof tribeView>;

function eventText(e: AbsenceReport["events"][number]): string {
  switch (e.kind) {
    case "tier": return `Bộ lạc lên cấp ${R.TIERS[e.a]!.name}.`;
    case "rise": return `Nhân vật số ${e.a} đột phá ${R.REALMS[e.b]!}.`;
    case "death": return `Nhân vật số ${e.a} (${R.REALMS[e.b]!}) qua đời.`;
    case "prodigy": return `Một đứa trẻ có thiên linh căn ra đời, nhân vật số ${e.a}.`;
    case "hunger": return `Thiếu ăn, có lúc chỉ đủ ${e.a}% khẩu phần${e.b ? `, ${e.b} người chết đói` : ""}.`;
    case "drought": return "Hạn hán, mùa màng mất một nửa.";
  }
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
      if (jobs.farm + jobs.gather + jobs.build + jobs.guard !== 100) throw new GameError("Tổng tỉ lệ nghề phải bằng 100%.");
    }
    return (await this.change(id, now, async (s) => { setJobs(s.tribe, jobs); return { save: true, value: null }; })).view;
  }

  async appoint(id: string, requestId: string, input: unknown, now: number): Promise<{ tribe: TribeView; id: number | null; duplicate: boolean }> {
    const o = object(input), band = integer(o.band, 0, R.BANDS.length - 1), root = integer(o.root, 0, R.ROOTS.length - 1), realm = integer(o.realm, 0, R.GROUP_REALMS - 1);
    const { view, value } = await this.change<{ id: number | null; duplicate: boolean }>(id, now, async (s, tx) => {
      const fresh = await tx.query("INSERT INTO game_commands(account_id,id,created_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id", [id, requestId, now]);
      if (!fresh.rows.length) return { save: false, value: { id: null, duplicate: true } };
      if (s.tribe.named.length >= R.TIERS[s.tribe.tier]!.named) throw new GameError("Đã hết suất người có tên ở cấp bộ lạc này.");
      const p = appoint(s.tribe, band, root, realm);
      if (!p) throw new GameError("Không còn ai thuộc nhóm này.");
      return { save: true, value: { id: p.id, duplicate: false } };
    });
    return { tribe: view, ...value };
  }

  /** Người chơi đã xem báo cáo tới năm `year`. Nếu vừa có năm mới thì giữ lại để không mất tin. */
  async seen(id: string, year: number, now: number): Promise<TribeView> {
    return (await this.change(id, now, async (s) => {
      const match = s.report.totals.toYear === year;
      if (match) s.report = startReport(s.tribe);
      return { save: match, value: null };
    })).view;
  }
}

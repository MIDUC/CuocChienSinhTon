import { RELICS, MAX_STAR } from "./relic.js";
import { SLOTS } from "./gear.js";
/** Lưu, nạp, tính bù và nhận thao tác của người chơi. */
import { randomBytes } from "node:crypto";
import type { Database, Sql } from "../db.js";
import { GameError } from "../game/model.js";
import { integer, object, text } from "../game/validation.js";
import type { Executor } from "../tasks/pool.js";
import { loadClan, saveClan } from "./store.js";
import { BOARDS, world, type WorldView } from "./world-service.js";
import type { ActionResult, ClanAction } from "./actions.js";
import { prepare, type Seat } from "./army.js";
import { ROWS, type BattleSetup } from "./battle.js";
import { ARTS, BUILDINGS, GOODS, GRADES, PATHS, PILLS, TRAITS, VOCATIONS } from "./catalog.js";
import * as market from "./market-service.js";
import type { MarketView, TradeResult } from "./market.js";
import { newClan } from "./clan.js";
import { decode, encode } from "./codec.js";
import { MAX_CATCHUP_YEARS, PEOPLE_FILTERS, PEOPLE_SORTS, YEAR_MS, catchUp, clanView, markSeen, peopleView, perform, personView, runYears, type ClanView, type StoredClan } from "./play.js";
import { startReport } from "./report.js";
import { STAGES } from "./stages.js";
import * as R from "./rules.js";

/** Từ chừng này lượt người × năm (khoảng 10 ms) thì giao cho luồng khác. */
const HEAVY = 4000;

export class ClanService {
  /** `pool`: tính bù nặng thì chạy ở luồng khác để người chơi khác không phải chờ. */
  constructor(private readonly db: Database, private readonly pool?: Executor) {}
  private async catchUp(s: StoredClan, now: number): Promise<number> {
    const years = Math.min(MAX_CATCHUP_YEARS, Math.floor((now - s.lastYearAt) / YEAR_MS));
    if (!this.pool || years * s.clan.people.length < HEAVY) return catchUp(s, now);
    const done = await this.pool.run<{ state: Uint8Array; lastYearAt: number; years: number }>({ type: "clan", state: encode(s.clan, s.report), lastYearAt: s.lastYearAt, now });
    Object.assign(s, decode(done.state), { lastYearAt: done.lastYearAt }); return done.years;
  }

  /** Khóa dòng, tính bù, làm việc, rồi mới lưu: hai yêu cầu cùng lúc không tính một năm hai lần. Lỗi thì cả giao dịch bị bỏ. `run` trả về true nếu có đổi gì. */
  private change<T>(account: string, now: number, run: (s: StoredClan, tx: Sql) => boolean | Promise<boolean>, view: (s: StoredClan) => T): Promise<T> {
    return this.db.transaction(async (tx) => {
      const s = await loadClan(tx, account); if (!s) throw new GameError("Bạn chưa lập bộ lạc.", 404);
      const years = await this.catchUp(s, now), mail = await market.collect(tx, account, s), changed = await run(s, tx);
      if (years || mail || changed) await saveClan(tx, account, s, now);
      return view(s);
    });
  }
  private read<T>(account: string, now: number, view: (s: StoredClan) => T): Promise<T> { return this.change(account, now, () => false, view); }

  async state(account: string, now: number): Promise<ClanView | null> {
    if (!(await this.db.query("SELECT 1 FROM game_clans WHERE account_id=$1", [account])).rows.length) return null;
    return this.read(account, now, (s) => clanView(s, now));
  }
  async create(account: string, input: unknown, now: number, seed = randomBytes(4).readUInt32LE()): Promise<ClanView> {
    const name = text(object(input).name, 2, 40), clan = newClan(seed), s: StoredClan = { name, clan, report: startReport(clan), lastYearAt: now, version: 1 };
    const made = await this.db.query("INSERT INTO game_clans(account_id,name,year,last_year_at,tier,population,version,state) VALUES($1,$2,0,$3,0,$4,1,$5) ON CONFLICT DO NOTHING RETURNING account_id", [account, name, now, clan.people.length, Buffer.from(encode(clan, s.report))]);
    if (!made.rows.length) throw new GameError("Tài khoản này đã có bộ lạc.", 409);
    return clanView(s, now);
  }
  /** Mỗi mã yêu cầu chỉ chạy một lần, nên gửi lại khi mất mạng không quay hay tiêu hai lần. */
  act(account: string, requestId: string, input: unknown, now: number): Promise<{ clan: ClanView; result: ActionResult | null; duplicate: boolean }> {
    const action = parseAction(input); let result: ActionResult | null = null;
    return this.change(account, now, async (s, tx) => { if (!await fresh(tx, account, requestId, now)) return false; result = perform(s, action); return true; }, (s) => ({ clan: clanView(s, now), result, duplicate: !result }));
  }
  people(account: string, query: URLSearchParams, now: number) {
    const one = <T extends string>(key: string, list: readonly T[]): T => { const v = query.get(key) ?? list[0]!; if (!list.includes(v as T)) throw new GameError("Cách lọc danh sách không hợp lệ."); return v as T; };
    const num = (key: string, max: number) => integer(Number(query.get(key) ?? 0), 0, max), q = { filter: one("filter", PEOPLE_FILTERS), sort: one("sort", PEOPLE_SORTS), voc: num("voc", VOCATIONS.length - 1), page: num("page", 1000), asc: query.get("asc") === "1", art: num("art", 1_000_000) };
    return this.read(account, now, (s) => peopleView(s.clan, q));
  }
  person(account: string, id: unknown, now: number) { const n = integer(Number(id)); return this.read(account, now, (s) => personView(s.clan, n)); }
  /** Chỉ số hai bên để máy người chơi tự đánh thử, đỡ việc cho máy chủ. */
  scout(account: string, input: unknown, now: number): Promise<BattleSetup> { const q = parseTeam(object(input)); return this.read(account, now, (s) => prepare(s.clan, q.stage, q.team, q.retreat, 0)); }
  /** Bảng giá chợ đen và lệnh của mình. */
  market(account: string, now: number): Promise<MarketView> { let out: MarketView; return this.change(account, now, async (s, tx) => { const back = await market.expire(tx, account, s, now); out = await market.view(tx, account, s, now); return back; }, () => out); }
  deal(account: string, requestId: string, input: unknown, now: number): Promise<{ clan: ClanView; market: MarketView; result: TradeResult | null }> {
    const action = market.parseMarket(input); let result: TradeResult | null = null, board: MarketView;
    return this.change(account, now, async (s, tx) => {
      const back = await market.expire(tx, account, s, now), first = await fresh(tx, account, requestId, now);
      if (first) result = await market.run(tx, account, s, action, now);
      board = await market.view(tx, account, s, now); return back || first;
    }, (s) => ({ clan: clanView(s, now), market: board, result }));
  }
  /** Bảng xếp hạng, hàng xóm ngang sức và tin giang hồ. Tính tới hiện tại trước để thứ hạng của mình là mới nhất. */
  async world(account: string, board: string | null, now: number): Promise<WorldView> {
    const by = BOARDS.find((b) => b === (board ?? BOARDS[0])); if (!by) throw new GameError("Không có bảng xếp hạng này.");
    const last = (await this.db.query("SELECT last_year_at FROM game_clans WHERE account_id=$1", [account])).rows[0];
    if (last && Number(last.last_year_at) <= now - YEAR_MS) await this.read(account, now, () => null);
    return world(this.db, account, by, now);
  }
  /** Quản trị tặng vàng hoặc bạc, ví dụ đền bù. */
  gift(account: string, gift: { gold?: number; silver?: number }, now: number): Promise<{ gold: number; silver: number }> {
    return this.change(account, now, (s) => { s.clan.gold += gift.gold ?? 0; s.clan.silver += (gift.silver ?? 0) * R.CENT; return true; }, (s) => ({ gold: s.clan.gold, silver: Math.floor(s.clan.silver / R.CENT) }));
  }
  seen(account: string, input: unknown, now: number): Promise<ClanView> { const year = integer(object(input).year, 0); return this.change(account, now, (s) => markSeen(s, year), (s) => clanView(s, now)); }
  /** Chỉ gọi được khi máy chủ bật công cụ chơi thử. */
  skip(account: string, requestId: string, input: unknown, now: number): Promise<ClanView> {
    const years = integer(object(input).years, 1, 84);
    return this.change(account, now, async (s, tx) => { if (!await fresh(tx, account, requestId, now)) return false; runYears(s, years); return true; }, (s) => clanView(s, now));
  }
}
/** true nếu yêu cầu này chưa từng được xử lý. */
async function fresh(tx: Sql, account: string, requestId: string, now: number): Promise<boolean> {
  return (await tx.query("INSERT INTO game_commands(account_id,id,created_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id", [account, requestId, now])).rows.length > 0;
}

const MAX_TEAM = Math.max(...R.TEAM_MAX), MAX_CELL = 2147483646, MAX_COUNT = 100000;
/** Đội đi ải gửi lên: ai đứng hàng nào. */
function parseTeam(o: Record<string, unknown>): { stage: number; team: Seat[]; retreat: number } {
  if (!Array.isArray(o.team) || o.team.length > MAX_TEAM) throw new GameError(`Đội có tối đa ${MAX_TEAM} người.`);
  if (!(R.RETREATS as readonly unknown[]).includes(o.retreat)) throw new GameError("Mức tự lui không hợp lệ.");
  return { stage: integer(o.stage, 0, STAGES - 1), retreat: o.retreat as number, team: o.team.map((x) => { const s = object(x); return { id: integer(s.id), row: integer(s.row, 0, ROWS.length - 1) }; }) };
}
/** Đọc thao tác từ dữ liệu gửi lên: chỉ giữ đúng các trường đã biết, số nào cũng có giới hạn. */
export function parseAction(input: unknown): ClanAction {
  const o = object(input), id = () => integer(o.id), on = () => { if (typeof o.on !== "boolean") throw new GameError("Thiếu lựa chọn bật hay tắt."); return o.on; };
  const list = <T>(v: unknown, max: number, read: (x: unknown) => T): T[] => { if (!Array.isArray(v) || !v.length || v.length > max) throw new GameError(`Chọn từ 1 đến ${max} mục.`); return v.map(read); };
  const cell = (v: unknown) => integer(v, 0, MAX_CELL), cells = () => list(o.cells, R.PARCEL_CELLS, cell), count = (max = MAX_COUNT) => integer(o.count, 1, max);
  const known = (v: unknown, has: (n: number) => boolean, what: string) => { const n = integer(v); if (!has(n)) throw new GameError(`Không có ${what} này.`); return n; };
  const building = (v: unknown) => known(v, (n) => BUILDINGS.has(n), "công trình"), grade = (v: unknown) => integer(v, 0, GRADES.length - 1), path = (v: unknown) => integer(v, 0, PATHS.length - 1), good = () => integer(o.good, 0, GOODS.length - 1);
  const flag = (v: unknown) => { if (v !== undefined && typeof v !== "boolean") throw new GameError("Cài đặt không hợp lệ."); return v; };
  switch (o.type) {
    case "place": return { type: o.type, facing: o.facing === undefined ? undefined : integer(o.facing, 0, 3), id: building(o.id), grade: grade(o.grade), cells: cells() };
    case "upgrade": case "demolish": return { type: o.type, cells: cells() };
    case "rotate": return { type: o.type, cell: cell(o.cell) };
    case "move": return { type: o.type, from: cell(o.from), to: cell(o.to) };
    case "cancel": return { type: o.type, cell: cell(o.cell) };
    case "reorder": return { type: o.type, cell: cell(o.cell), to: integer(o.to, 0, R.MAX_QUEUE) };
    case "keeper": return { type: o.type, cell: cell(o.cell), id: integer(o.id, 0) };
    case "fuse": return { type: o.type, want: building(o.want), cards: list(o.cards, R.FUSE_CARDS, (v) => { const c = object(v); return { id: building(c.id), grade: grade(c.grade), count: integer(c.count, 1, R.FUSE_CARDS) }; }) };
    case "jobs": { if (o.jobs === null) return { type: o.type, jobs: null }; const j = object(o.jobs), pct = (v: unknown) => integer(v, 0, 100); return { type: o.type, jobs: { farm: pct(j.farm), gather: pct(j.gather), build: pct(j.build), guard: pct(j.guard) } }; }
    case "settings": return { type: o.type, doors: flag(o.doors), autoStone: flag(o.autoStone), autoRice: flag(o.autoRice) };
    case "paths": return { type: o.type, paths: list(o.paths, PATHS.length, path) };
    case "way": case "trial": return { type: o.type, id: id(), way: path(o.way) };
    case "hold": case "seclude": case "manual": case "pin": return { type: o.type, id: id(), on: on() };
    case "sit": return { type: o.type, cell: cell(o.cell), id: id(), on: on() };
    case "ask": if (typeof o.accept !== "boolean") throw new GameError("Thiếu câu trả lời cho lời xin lịch luyện."); return { type: o.type, id: id(), accept: o.accept, guard: integer(o.guard ?? 0, 0) };
    case "mission": return { type: o.type, slot: integer(o.slot, 0, R.BOARD_SIZE), id: id(), guard: integer(o.guard ?? 0, 0) };
    case "break": case "dismiss": return { type: o.type, id: id() };
    case "wed": return { type: o.type, a: integer(o.a), b: integer(o.b) };
    case "proposal": if (typeof o.accept !== "boolean") throw new GameError("Thiếu câu trả lời cho lời xin cưới."); return { type: o.type, a: integer(o.a), b: integer(o.b), accept: o.accept };
    case "summon": {
      if ((o.pool!==0 && o.pool!==1) || (o.times!==1 && o.times!==5)) throw new GameError("Lượt triệu hồi không hợp lệ.");
      return {type:o.type,pool:o.pool,times:o.times};
    }
    case "chest": return {type:o.type,tier:integer(o.tier,1,3)};
    case "festival": return {type:o.type};
    case "expand": return {type:o.type,x:integer(o.x,-100000,100000),y:integer(o.y,-100000,100000)};
    case "plot": return {type:o.type,cell:cell(o.cell),mode:integer(o.mode,0,6)};
    case "processHerb": return {type:o.type,herb:integer(o.herb,0,2)};
    case "pull": return { type: o.type, times: integer(o.times, 1, R.MAX_PULLS) };
    case "homeChest": return { type: o.type };
    case "tradeChest": return { type: o.type, good: good() };
    case "speed": return { type: o.type, id: id(), years: integer(o.years), count: count(100) };
    case "relic": {
      if (o.op !== "bind" && o.op !== "release" && o.op !== "upgrade") throw new GameError("Thao tác bảo vật không hợp lệ.");
      return { type: o.type, op: o.op, id: id(), code: integer(o.code, 0, RELICS.length - 1), level: integer(o.level, 0, MAX_STAR), owner: integer(o.owner, 0) };
    }
    case "gear": {
      if (o.op !== "forge" && o.op !== "equip" && o.op !== "remove") throw new GameError("Thao tác trang bị không hợp lệ.");
      return { type: o.type, op: o.op, id: id(), code: integer(o.code, 1, SLOTS.length * 2) };
    }
    case "trait": return { type: o.type, id: id(), trait: known(o.trait, (n) => TRAITS.has(n), "thể chất") };
    case "buyGold": return { type: o.type, count: count(R.GOLD_PER_DAY) };
    case "buyStone": return { type: o.type, count: count() };
    case "buy": case "sell": return { type: o.type, good: good(), count: count() };
    case "art": return { type: o.type, id: id(), kind: known(o.kind, (n) => n === 0 || n === 2, "loại công pháp"), art: o.art === 0 ? 0 : known(o.art, (n) => ARTS.has(n), "công pháp") };
    case "write": return { type: o.type, id: id(), grade: integer(o.grade, 0, R.WRITE_YEARS.length - 1) };
    case "teach": return { type: o.type, id: id(), art: known(o.art, (n) => ARTS.has(n), "công pháp") };
    case "brew": return { type: o.type, cell: cell(o.cell), pill: integer(o.pill, -1, PILLS.length - 1) };
    case "pill": return { type: o.type, id: id(), pill: integer(o.pill, 0, PILLS.length - 1), count: count(R.MAX_PILLS) };
    case "fight": return { type: o.type, ...parseTeam(o) };
    case "daily": case "quest": return { type: o.type, index: integer(o.index, 0, 30) };
  }
  throw new GameError("Thao tác không hợp lệ.");
}

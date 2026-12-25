/** Thế giới chung: bảng xếp hạng, hàng xóm ngang sức, tin giang hồ, và các bộ lạc máy tự phát triển. */
import { randomUUID } from "node:crypto";
import type { Database, Sql } from "../db.js";
import { GameError } from "../game/model.js";
import type { Executor } from "../tasks/pool.js";
import { NPC_PACE, npcName, type NpcTurn } from "./bot.js";
import { REALMS, TIER_NAMES } from "./catalog.js";
import { newClan } from "./clan.js";
import { decode, encode } from "./codec.js";
import * as market from "./market-service.js";
import { YEAR_MS, type StoredClan } from "./play.js";
import { startReport } from "./report.js";
import * as R from "./rules.js";
import { loadClan, saveClan } from "./store.js";

const DAY_MS = 86400000, NEAR = 5, TOP = 50, NEWS_KEEP = 7;
/** Người chơi thật vắng quá lâu thì không còn trên bảng. */
const AWAY_DAYS = 14;
const LISTED = `(npc OR last_year_at>$1)`;
export const BOARDS = ["power", "population"] as const;
export type Board = (typeof BOARDS)[number];
export interface WorldRow { rank: number; name: string; tier: string; population: number; power: number; realm: string; days: number; npc: boolean; me: boolean }
const row = (r: any, rank: number, me: string): WorldRow => ({ rank, name: r.name, tier: TIER_NAMES[r.tier]!, population: r.population, power: r.power, realm: REALMS[r.best_realm]!, days: Math.floor(r.year / R.YEARS_PER_DAY), npc: r.npc, me: r.account_id === me });
const COLUMNS = "account_id,name,tier,population,power,best_realm,year,npc";

export async function world(db: Sql, account: string, board: Board, now: number) {
  const own = (await db.query(`SELECT ${COLUMNS},seen_rank,seen_rank_at FROM game_clans WHERE account_id=$1`, [account])).rows[0]; if (!own) throw new GameError("Bạn chưa lập bộ lạc.", 404);
  const since = now - AWAY_DAYS * DAY_MS, mine = own[board] as number;
  // `board` chỉ nhận hai tên cột cố định ở BOARDS.
  const one = async (sql: string, values: unknown[]) => (await db.query(sql, values)).rows;
  const [top, above, below, totals, news] = await Promise.all([
    one(`SELECT ${COLUMNS} FROM game_clans WHERE ${LISTED} ORDER BY ${board} DESC,account_id LIMIT ${TOP}`, [since]),
    one(`SELECT ${COLUMNS} FROM game_clans WHERE ${LISTED} AND (${board}>$2 OR (${board}=$2 AND account_id<$3)) ORDER BY ${board} ASC,account_id DESC LIMIT ${NEAR}`, [since, mine, account]),
    one(`SELECT ${COLUMNS} FROM game_clans WHERE ${LISTED} AND (${board}<$2 OR (${board}=$2 AND account_id>$3)) ORDER BY ${board} DESC,account_id LIMIT ${NEAR}`, [since, mine, account]),
    one(`SELECT COUNT(*) AS n,COUNT(*) FILTER (WHERE ${board}>$2 OR (${board}=$2 AND account_id<$3)) AS above FROM game_clans WHERE ${LISTED}`, [since, mine, account]),
    one(`SELECT e.kind,e.n,e.created_at,c.name,c.npc,c.account_id FROM game_news e JOIN game_clans c ON c.account_id=e.account_id WHERE e.created_at>$1 ORDER BY e.id DESC LIMIT 20`, [now - NEWS_KEEP * DAY_MS]),
  ]);
  const rank = Number(totals[0]!.above) + 1;
  // Mốc so sánh giữ nguyên trong một ngày, để người chơi thấy mình lên hay tụt từ hôm trước.
  const fresh = board === "power" && (own.seen_rank === null || Number(own.seen_rank_at) <= now - DAY_MS);
  if (fresh) await db.query("UPDATE game_clans SET seen_rank=$2,seen_rank_at=$3 WHERE account_id=$1", [account, rank, now]);
  return {
    board, total: Number(totals[0]!.n), rank, /** Dương là lên bậc, âm là bị vượt. */ moved: board === "power" && own.seen_rank !== null ? own.seen_rank - rank : 0,
    top: top.map((r, k) => row(r, k + 1, account)),
    near: [...above.reverse().map((r, k) => row(r, rank - above.length + k, account)), row(own, rank, account), ...below.map((r, k) => row(r, rank + 1 + k, account))],
    news: news.map((e) => ({ at: Number(e.created_at), clan: e.name as string, npc: e.npc as boolean, me: e.account_id === account, text: e.kind === 0 ? `lên ${TIER_NAMES[e.n]}` : `có người đầu tiên đạt ${REALMS[e.n]}` })),
  };
}
export type WorldView = Awaited<ReturnType<typeof world>>;

/** Giữ đủ số bộ lạc máy và lần lượt cho chúng vào chơi. Mỗi lúc chỉ một bộ lạc máy chạy, ở luồng tính riêng, nên người chơi thật không phải chờ. */
export class NpcService {
  constructor(private readonly db: Database, private readonly pool: Executor, readonly target: number, private readonly startDays: number = R.NPC_LIFE) {}
  /** Tuổi rải đều 0 tới `startDays` ngày nên người mới lẫn người cũ đều có đối thủ ngang sức. */
  async fill(now: number): Promise<number> {
    const old = (await this.db.query("SELECT COUNT(*) AS n FROM game_clans WHERE npc", [])).rows[0]!, have = Number(old.n), first = have === 0; let made = 0;
    if (have > this.target) await this.db.query("DELETE FROM game_accounts WHERE id IN (SELECT account_id FROM game_clans WHERE npc ORDER BY power ASC,account_id LIMIT $1)", [have - this.target]);
    for (let k = have; k < this.target; k++) {
      const n = Number((await this.db.query("SELECT COALESCE(MAX(SUBSTR(username,2)::int),-1)+1 AS n FROM game_accounts WHERE username LIKE '#%'")).rows[0]!.n);
      const id = randomUUID(), seed = Math.imul(n + 1, 0x9e3779b1) >>> 0, clan = newClan(seed), age = first ? Math.floor((k * this.startDays * R.YEARS_PER_DAY) / this.target) : 0;
      // Mỗi bộ lạc lệch giờ nhau, để cả nghìn bộ lạc không cùng sang năm một lúc.
      const start = now - age * YEAR_MS - (seed % YEAR_MS);
      await this.db.transaction(async (tx) => {
        await tx.query("INSERT INTO game_accounts(id,username,display_name,password_hash,created_at) VALUES($1,$2,$3,'#',$4)", [id, `#${n}`, npcName(n), now]);
        await tx.query("INSERT INTO game_clans(account_id,name,year,last_year_at,tier,population,version,state,npc,npc_pace,next_visit_at) VALUES($1,$2,0,$3,0,$4,1,$5,true,$6,$7)", [id, npcName(n), start, clan.people.length, Buffer.from(encode(clan, startReport(clan))), n % NPC_PACE.length, now]);
      });
      made++;
    }
    return made;
  }
  /** Bộ lạc máy quá tuổi mà không thuộc nhóm đầu thì giải tán, nhường chỗ cho bộ lạc máy mới lập. */
  async retire(now: number): Promise<void> {
    await this.db.query(`DELETE FROM game_accounts WHERE id IN (SELECT account_id FROM (SELECT account_id,year,RANK() OVER (ORDER BY power DESC) AS k FROM game_clans WHERE npc) x WHERE year>$1 AND k>$2)`, [R.NPC_LIFE * R.YEARS_PER_DAY, Math.ceil((this.target * R.NPC_KEEP_PCT) / 100)]);
    await this.db.query("DELETE FROM game_news WHERE created_at<$1", [now - NEWS_KEEP * DAY_MS]);
  }
  /** Cho một bộ lạc máy tới lượt vào chơi. false nếu chưa có bộ lạc nào tới lượt. */
  async step(now: number): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const next = (await tx.query("SELECT account_id,npc_pace FROM game_clans WHERE npc AND next_visit_at<=$1 ORDER BY next_visit_at LIMIT 1 FOR UPDATE SKIP LOCKED", [now])).rows[0]; if (!next) return false;
      const id = next.account_id as string, s = (await loadClan(tx, id))!;
      await market.collect(tx, id, s); await market.expire(tx, id, s, now);
      const done = await this.pool.run<{ state: Uint8Array; lastYearAt: number; turn: NpcTurn }>({ type: "npc", state: encode(s.clan, s.report), lastYearAt: s.lastYearAt, pace: next.npc_pace, now });
      Object.assign(s, decode(done.state), { lastYearAt: done.lastYearAt });
      for (const q of done.turn.trades) try { await market.run(tx, id, s, { type: "trade", ...q }, now); } catch (error) { if (!(error instanceof GameError)) throw error; }
      // Không ai đọc báo cáo của máy, nên bỏ đi cho nhẹ.
      s.report = startReport(s.clan);
      await saveClan(tx, id, s, done.lastYearAt, done.turn.behind || done.turn.years > NPC_PACE[next.npc_pace]!);
      await tx.query("UPDATE game_clans SET next_visit_at=$2 WHERE account_id=$1", [id, done.turn.behind ? now : done.lastYearAt + NPC_PACE[next.npc_pace]! * YEAR_MS]);
      return true;
    });
  }
  /** Gọi định kỳ; làm tối đa `budget` mili giây rồi nghỉ tới lần sau. */
  async run(clock: () => number, budget: number, stopped: () => boolean = () => false): Promise<number> {
    const start = clock(); let done = 0; await this.retire(start); await this.fill(start);
    while (!stopped() && clock() - start < budget && await this.step(clock())) done++;
    return done;
  }
}


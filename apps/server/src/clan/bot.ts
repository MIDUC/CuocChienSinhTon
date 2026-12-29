import { baseSize, ground } from "./adventure.js";
/**
 * Người chơi máy: tự xây, tự tu, tự đánh ải bằng đúng luật và đúng thao tác của người chơi, không được cho thêm gì.
 * Dùng cho `pnpm sim:bo-lac` và cho các bộ lạc máy trong game thật (`npc-service.ts`). Hàm thuần, cùng đầu vào cùng kết quả.
 */
import { bestTeam, prepare, teamMax, type Seat } from "./army.js";
import { fight } from "./battle.js";
import { STAGES, chapterOf } from "./stages.js";
import { cannotTake, lacking } from "./alchemy.js";
import { act, type ClanAction } from "./actions.js";
import { cannotTeach } from "./books.js";
import { ARTS, B, BUILDINGS, FURNACES, GOODS, PATHS, PILLS, RICE, STONE, WOOD, isHome } from "./catalog.js";
import { families, foodNeed, nextTier, pathsLeft, person, storeCap, sumOf, stream, type Clan, type YearLog } from "./clan.js";
import { realmCap, tried, yearsLeft } from "./cultivate.js";
import { allowed, pinned } from "./gacha.js";
import { cellId, cellLevel, fits, isVein, openEdges } from "./land.js";
import { band, closed, quotaLeft, tradable, type TradeInput } from "./market.js";
import { FLAG, KNOWN, ageOf, has, isMaxed, rootKind, suits, type Person } from "./people.js";
import { YEAR_MS, runYears, type StoredClan } from "./play.js";
import { dailyQuests, quests } from "./quests.js";
import * as R from "./rules.js";
import { cannotSit, hallSeats, isClosed, seatOfId, sitters } from "./hall.js";

const blankLog = (): YearLog => ({ births: 0, deaths: 0, starved: 0, settlers: 0, weddings: 0, built: 0, fed: 100, pills: 0, burst: 0, events: [] });
const speedOf = (p: Person) => p.apt * R.ROOT_SPEED[rootKind(p.roots)]!;

/** Một lần vào game. */
export function visit(t: Clan, buildHomes = true): void {
  const log = blankLog();
  const go = (a: ClanAction) => { if (!buildHomes && a.type === "place" && isHome(BUILDINGS.get(a.id)!)) return undefined; try { return act(t, a, log); } catch { return undefined; } };
  if (pathsLeft(t) > 0) go({ type: "paths", paths: PATHS.map((_, i) => i).filter((i) => !t.paths.includes(i)).slice(0, pathsLeft(t)) });
  quests(t).forEach((q, index) => { if (q.done && !q.claimed) go({ type: "quest", index }); });
  dailyQuests(t).forEach((q, index) => { if (q.done && !q.claimed) go({ type: "daily", index }); });
  while (t.homeChests) go({ type: "homeChest" });
  while (t.tradeChests) go({ type: "tradeChest", good: 19 });
  if (t.goldBought < R.GOLD_PER_DAY && t.silver > R.SILVER_PER_GOLD[t.tier]! * 200 * R.CENT) go({ type: "buyGold", count: R.GOLD_PER_DAY - t.goldBought });
  while (t.freePulls || t.gold >= R.PULL_GOLD) if (!go({ type: "pull", times: 1 })) break;
  // Thẻ mở đất (lên cấp tặng): mở mảnh gần làng nhất.
  for (let k = 0; k < 8 && t.extra.items[3]; k++) { const [x, y] = openEdges(baseSize(t) / 100, t.extra.lots).sort(([a, b], [c, d]) => a * a + b * b - c * c - d * d)[0] ?? []; if (x === undefined || !go({ type: "expand", x, y: y! })) break; }
  buildUp(t, go);
  tend(t, go);
  campaign(t, go);
}
/** Đánh thử trước như người chơi xem khả năng thắng; chắc quá nửa thì đi. Hết ải mới thì đánh lại ải cao nhất. */
function campaign(t: Clan, go: (a: ClanAction) => unknown): void {
  const odds = (stage: number, team: Seat[]) => { let n = 0; for (let seed = 1; seed <= 5; seed++) if (fight(prepare(t, stage, team, t.retreat, seed)).win) n++; return n; };
  for (let k = 0; k < 4 && t.stage < STAGES && chapterOf(t.stage) <= t.tier; k++) {
    const team = bestTeam(t, teamMax(t.stage)); if (!team.length || odds(t.stage, team) < 3) break;
    go({ type: "fight", stage: t.stage, team, retreat: t.retreat });
  }
  while (t.stage && t.replays < R.REPLAYS_PER_DAY) { const stage = t.stage - 1, team = bestTeam(t, teamMax(stage)); if (!team.length || odds(stage, team) < 4 || !go({ type: "fight", stage, team, retreat: t.retreat })) break; }
}
function buildUp(t: Clan, go: (a: ClanAction) => unknown): void {
  const waiting = new Set(t.queue.map((q) => q.cell)), free = t.cells.map((_, at) => at).filter((at) => !t.cells[at] && !t.extra.plots.has(at) && !waiting.has(at));
  const spot = (id: number, vein: boolean) => { const b = BUILDINGS.get(id)!, ok = free.filter((at) => fits(b, ground(t, at))); return ok.find((at) => isVein(t.seed, at) === vein) ?? ok[0]; };
  const put = (id: number, max: number) => {
    for (const grade of [4, 3, 2, 1, 0]) while (max > 0 && (t.cards.get(id * 8 + grade) ?? 0) > 0) {
      const at = spot(id, BUILDINGS.get(id)!.effect === "cho_tu"); if (at === undefined || !go({ type: "place", id, grade, cells: [at] })) return;
      free.splice(free.indexOf(at), 1); max--;
    }
  };
  const have = (id: number) => t.cells.filter((c) => c && cellId(c) === id).length + t.queue.filter((q) => q.id === id && q.level === 1).length;
  const fieldOut = t.cells.reduce((n, c) => n + (c && BUILDINGS.get(cellId(c))!.makes === RICE ? R.FIELD_OUT[cellLevel(c) - 1]! : 0), 0) + t.queue.filter((q) => BUILDINGS.get(q.id)!.makes === RICE).length * 10;
  let hungry = Math.ceil((foodNeed(t) / R.CENT) * 1.3) - fieldOut; if (hungry > 0) { put(B.field, Math.ceil(hungry / 10)); put(B.terrace, 2); }
  put(B.logging, Math.max(0, 1 + t.tier * 2 - have(B.logging))); put(B.quarry, Math.max(0, 1 + t.tier * 2 - have(B.quarry)));
  const spare = Math.max(0, sumOf(t).homes + t.queue.filter((q) => isHome(BUILDINGS.get(q.id)!)).length - families(t));
  if (spare < 6 + t.people.length / 15 && free.length < 30) t.cells.forEach((c, at) => {
    if (c && isHome(BUILDINGS.get(cellId(c))!) && !waiting.has(at) && t.queue.length < 20 && (t.cards.get(B.apartment * 8) ?? 0) > 0) go({ type: "place", id: B.apartment, grade: 0, cells: [at] });
  });
  if (spare < 6 + t.people.length / 15) for (const id of [B.apartment, B.house, B.stoneHouse, B.floatHouse]) put(id, 4);
  // Nâng ruộng và trại trước, rồi tới phần còn lại, mỗi lần vài việc.
  if (t.queue.length < 12) {
    const rows = t.cells.map((c, at) => ({ c, at })).filter(({ c, at }) => c && !waiting.has(at) && !isHome(BUILDINGS.get(cellId(c))!) && cellLevel(c) <= t.tier && cellLevel(c) < R.MAX_LEVEL);
    const key = ({ c }: { c: number }) => { const b = BUILDINGS.get(cellId(c))!; return (b.makes === RICE ? (hungry > 0 ? -10 : 0) : b.makes === WOOD || b.makes === STONE ? -5 : b.path ? 1 : 3) + cellLevel(c) * 2; };
    for (const { at } of rows.sort((a, b) => key(a) - key(b)).slice(0, 6)) go({ type: "upgrade", cells: [at] });
  }
  for (const id of [B.pillHall, B.pillRoom, B.herbGarden]) put(id, Math.max(0, (id === B.pillRoom ? Math.max(1, t.tier - 1) : 1) - have(id)));
  if (t.queue.length < 20) for (const key of [...t.cards.keys()]) { const b = BUILDINGS.get(key >> 3)!; if (!isHome(b) && b.makes !== RICE && allowed(t, b) && free.length > 15) put(b.id, 1); }
}
function tend(t: Clan, go: (a: ClanAction) => unknown): void {
  for (const [a, b] of [...t.proposals]) go({ type: "proposal", a, b, accept: true });
  for (const id of [...t.asks]) go({ type: "ask", id, accept: true, guard: 0 }); // máy cho đi lịch luyện, không cử hộ đạo
  const year = t.year, rooted = t.people.filter((p) => p.roots).sort((a, b) => speedOf(b) - speedOf(a));
  for (const p of rooted) if (!has(p, FLAG.PINNED) && pinned(t) < R.PINS[t.tier]!) go({ type: "pin", id: p.id, on: true });
  const worst = [...rooted].reverse().find((p) => has(p, FLAG.PINNED) && p.realm < 2), best = rooted.find((p) => !has(p, FLAG.PINNED));
  if (worst && best && speedOf(best) > speedOf(worst) * 1.2 && !t.secluded.includes(worst.id)) { go({ type: "pin", id: worst.id, on: false }); go({ type: "pin", id: best.id, on: true }); }
  const open = PATHS.map((_, i) => i).filter((i) => sumOf(t).open[i]);
  for (const p of rooted) if (has(p, FLAG.PINNED) && ageOf(p, year) >= R.WAY_FROM) {
    if (p.known & KNOWN.PATH) { const way = open.find((w) => suits(p, w)); if (way !== undefined && !suits(p, p.way)) go({ type: "way", id: p.id, way }); }
    else if (p.way < 0) { go({ type: "hold", id: p.id, on: true }); const way = open.find((w) => !tried(p, w)); if (way !== undefined) go({ type: "trial", id: p.id, way }); }
  }
  // Sách trong túi truyền cho người cảnh giới cao nhất nhận được.
  for (const id of new Set(t.books)) { const a = ARTS.get(id)!, to = rooted.filter((p) => !cannotTeach(p, a)).sort((x, y) => y.realm - x.realm || y.layer - x.layer)[0]; if (to) go({ type: "teach", id: to.id, art: id }); }
  // Người Trúc Cơ sắp già mà hết đường lên thì để lại sách cho đời sau.
  for (const p of t.people) if (p.realm >= 2 && !t.secluded.includes(p.id) && yearsLeft(t, p) < 60 && yearsLeft(t, p) > 26) go({ type: "write", id: p.id, grade: 2 });
  // Chỗ tu trong công trình: xếp người cảnh giới cao, hợp hệ, chưa bế quan vào cho đủ chỗ.
  t.cells.forEach((_, at) => {
    const free = hallSeats(t, at) - sitters(t, at).length; if (free <= 0) return;
    rooted.filter((p) => !isClosed(t, p.id) && !cannotSit(t, p, at)).sort((x, y) => y.realm - x.realm || y.layer - x.layer).slice(0, free).forEach((p) => go({ type: "sit", cell: at, id: p.id, on: true }));
  });
  const able = rooted.filter((p) => has(p, FLAG.PINNED) && p.realm > 0 && p.realm < 5 && suits(p, p.way) && !(isMaxed(p) && p.realm >= realmCap(p)));
  const next = nextTier(t), short = next && next.have < next.need && next.realm <= 2 ? next.realm : 0;
  // Thiếu người Trúc Cơ để lên cấp thì ưu tiên người gần tới nhất, đủ rồi mới dồn cho người cao nhất.
  const value = (p: Person) => (short ? (p.realm < short ? 1e7 : 0) : 0) + p.realm * 1e6 + (yearsLeft(t, p) > 40 || p.realm > 2 ? 5e5 : 0) + speedOf(p) + p.layer * 500, pick = able.sort((a, b) => value(b) - value(a))[0];
  if (!pick) return;
  if (!t.secluded.includes(pick.id) && seatOfId(t, pick.id) < 0) { for (const id of t.secluded) go({ type: "seclude", id, on: false }); go({ type: "seclude", id: pick.id, on: true }); }
  brewFor(t, pick, go);
  for (const trait of [...t.traitCards]) go({ type: "trait", id: pick.id, trait });
  for (const [k, years] of R.SPEED_YEARS.entries()) while (t.speed[k] && person(t, pick.id)) if (!go({ type: "speed", id: pick.id, years, count: 1 })) break;
}

/** Đan Phòng luyện đan kinh nghiệm cho người đang được dồn, Đan Các luyện đan đột phá; có viên nào uống viên đó. */
function brewFor(t: Clan, pick: Person, go: (a: ClanAction) => unknown): void {
  const sites = t.cells.flatMap((c, cell) => c && FURNACES.has(cellId(c)) && cellId(c) !== B.pillWater ? [{ cell, id: cellId(c) }] : []), hall = sites.find((s) => s.id === B.pillHall);
  if (hall && !t.brews.some((b) => b.cell === hall.cell)) for (const b of t.brews.slice(R.ALCHEMISTS[t.tier]! - 1)) go({ type: "brew", cell: b.cell, pill: -1 });
  sites.sort((a, b) => b.id - a.id).forEach(({ cell, id }) => {
    go({ type: "brew", cell, pill: PILLS.findIndex((x) => x.at === id && (x.kind === "break" || (x.kind === "exp" && x.realm === Math.min(4, pick.realm)))) });
  });
  for (const b of t.brews) for (const [good, count] of lacking(t, PILLS[b.pill]!)) go({ type: "buy", good, count: count * 2 });
  PILLS.forEach((x, pill) => { if (t.pills[pill] && (x.kind !== "exp" || x.realm === pick.realm) && !cannotTake(pick, x)) go({ type: "pill", id: pick.id, pill, count: t.pills[pill]! }); });
}

// ── Bộ lạc máy trong game thật ──
/** Bốn kiểu chơi: cứ mấy năm game (2 giờ thật) thì vào một lần. Kiểu chăm mạnh ngang người chơi đều tay, kiểu lười thì lớn chậm. */
export const NPC_PACE = [3, 6, 12, 24] as const;
/** Mỗi lượt tính nhiều nhất bấy nhiêu năm, để một việc không giữ luồng quá lâu. */
export const NPC_STEP_YEARS = 36;
export interface NpcTurn { years: number; /** Lệnh chợ đen muốn đặt. */ trades: TradeInput[]; /** Còn nợ năm chưa tính. */ behind: boolean }
export function npcTurn(s: StoredClan, pace: number, now: number): NpcTurn {
  const owed = Math.max(0, Math.floor((now - s.lastYearAt) / YEAR_MS)), years = Math.min(owed, NPC_STEP_YEARS), every = NPC_PACE[pace] ?? NPC_PACE[0];
  for (let k = 0; k < years; k++) { if (s.clan.year % every === 0) visit(s.clan); runYears(s, 1); }
  s.lastYearAt += years * YEAR_MS;
  return { years, trades: years === owed ? npcTrades(s.clan) : [], behind: years < owed };
}
/** Bán một món thừa, mua một món thiếu. Giá xoay quanh giá gốc nên chợ có người mua kẻ bán mà không phá giá. */
export function npcTrades(t: Clan): TradeInput[] {
  if (closed(t)) return [];
  const rng = stream(t, 0x6e7063), sum = sumOf(t), out: TradeInput[] = [], stock = (g: number) => Math.floor(t.goods[g]! / R.CENT), room = (g: number) => Math.floor(storeCap(t, g, sum) / R.CENT);
  const quota = Math.floor(quotaLeft(t) / 4), price = (g: number, low: number, high: number) => { const [a, b] = band(g); return Math.max(a, Math.min(b, Math.round((GOODS[g]!.price * rng.range(low, high)) / 100))); };
  const keep = (g: number) => g === RICE ? Math.ceil((foodNeed(t) / R.CENT) * 2) : Math.floor(room(g) / 2), goods = GOODS.map((_, g) => g).filter(tradable);
  const extra = goods.filter((g) => stock(g) - keep(g) >= 5); if (extra.length) { const g = rng.pick(extra), p = price(g, 85, 150), n = Math.min(Math.floor((stock(g) - keep(g)) / 2), Math.floor(quota / p)); if (n > 0) out.push({ side: "sell", good: g, count: n, price: p, post: true }); }
  const short = goods.filter((g) => stock(g) < room(g) / 5 && (g === RICE || g === WOOD || g === STONE || g === 14 || g === 15)); if (short.length) { const g = rng.pick(short), p = price(g, 60, 115), n = Math.min(Math.floor(room(g) / 4) - stock(g), Math.floor(quota / p), Math.floor(t.silver / R.CENT / 4 / p)); if (n > 0) out.push({ side: "buy", good: g, count: n, price: p, post: true }); }
  return out.sort((a, b) => a.good - b.good);
}
const FIRST = ["Thanh", "Huyền", "Bạch", "Xích", "Kim", "Lạc", "Vân", "Hàn", "Thiên", "Địa", "Linh", "Tử", "Hắc", "Ngọc", "Phong", "Lôi", "Cửu", "Long", "Phượng", "Nguyệt", "Nhật", "Trường", "Cổ", "Minh"];
const LAST = ["Vân", "Sơn", "Hà", "Lâm", "Phong", "Cốc", "Khê", "Nguyên", "Hải", "Đàm", "Lĩnh", "Châu", "Trạch", "Nhai", "Tuyền", "Động", "Giang", "Dã", "Thạch", "Tùng", "Trúc", "Liên", "Hoa", "Kiếm"];
export const NPC_NAMES = FIRST.length * LAST.length;
export const npcName = (n: number): string => { const k = Math.imul(n % NPC_NAMES, 245) % NPC_NAMES, a = FIRST[Math.floor(k / LAST.length)]!, b = LAST[k % LAST.length]!; return n < NPC_NAMES ? `${a} ${b === a ? "Thủy" : b}` : `${a} ${b === a ? "Thủy" : b} ${Math.floor(n / NPC_NAMES) + 1}`; };

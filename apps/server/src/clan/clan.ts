import { fresh, harvest, type Adventure } from "./adventure.js";
import { initialRelics, emptyOwners } from "./relic.js";
import { starter, returnGear } from "./gear.js";
/**
 * Một năm của bộ lạc. Mỗi người dân là một người thật, công trình và hàng hóa tính theo từng ô.
 * Hàm thuần, chỉ dùng số nguyên và Rng theo (seed, năm) nên cùng seed và cùng thao tác thì cùng kết quả.
 */
import { Rng } from "@gameque/shared";
import { B, BUILDINGS, FURNACES, GOODS, PILLS, PATHS, RICE, STONE, WOOD, isHome, vocationOf, type BuildingRow } from "./catalog.js";
import { brewYear, reserved } from "./alchemy.js";
import { writeYear } from "./books.js";
import { healYear, trainYear } from "./army.js";
import { afterCultivate, cultivateYear, discover } from "./cultivate.js";
import { cellFacing, cellGrade, cellId, cellLevel, costOf, pack, strengths, tally, terrainAt, type Tally } from "./land.js";
import { FLAG, activeFx, ageOf, child, has, hasFx, lifeOf, newcomer, related, rootKind, setFlag, type Person } from "./people.js";
import * as R from "./rules.js";
import { cannotSit, hallAt, hallSeats, isClosed, isHall, sitters, tidyHalls } from "./hall.js";
import { isAway, tidyTrips, tripYear, type Trip } from "./trip.js";

/** Tỉ lệ nghề người chơi đặt, tổng 100. */
export interface Jobs { farm: number; gather: number; build: number; guard: number }
/** level: cấp sẽ đạt; left: công còn thiếu, −1 là chưa bắt đầu nên chưa trả vật liệu. */
export interface QueueItem { cell: number; id: number; grade: number; level: number; left: number }

/** Bộ đếm lưu trong DB: chỉ thêm vào cuối. */
export const COUNTERS = ["built", "pulls", "homeChests", "weddings", "raids", "breakthroughs", "fights", "stages", "pills"] as const;
export type Counter = (typeof COUNTERS)[number];

export interface Clan {
  seed: number; year: number; tier: number;
  nextId: number; nextFamily: number;
  people: Person[];
  cells: number[];
  /** % đang chạy của từng ô trong năm vừa qua. */
  runs: number[];
  /** Người quản lý từng ô, 0 là chưa có. */
  keepers: number[];
  queue: QueueItem[];
  /** Thẻ trong kho: mã × 8 + phẩm → số thẻ. */
  cards: Map<number, number>;
  /** Mọi hàng ×100, theo vị trí trong GOODS. Ba món đầu là lương thực, gỗ, đá. */
  goods: number[];
  silver: number; // ×100
  gold: number;
  morale: number;
  paths: number[];
  secluded: number[];
  /** Chỗ tu trong công trình: từng cặp [ô, mã người] (hall.ts). */
  halls: number[];
  /** Ra ngoài (bản 17): người đang đi xa, lời xin lịch luyện chờ duyệt, bảng nhiệm vụ năm nay. */
  trips: Trip[]; asks: number[]; board: number[];
  /** Người được ghim xin cưới, chờ người chơi quyết. */
  proposals: [number, number][];
  jobs?: Jobs;
  /** Nhận người ngoài; tự đổi bạc lấy linh thạch khi bế quan; tự mua lúa khi thiếu ăn. */
  doors: boolean; autoStone: boolean; autoRice: boolean;
  freePulls: number; pity: number[]; speed: number[]; traitCards: number[]; extra: Adventure; essence: number; relics: number[]; owners: number[]; gear: number[]; worn: Map<number, number[]>;
  homeChests: number; tradeChests: number;
  /** Số lần người chơi đã gieo, để mỗi lần quay ra khác nhau mà vẫn tính lại được. */
  nonce: number;
  /** Trong ngày game hiện tại (12 năm): vàng đã mua, nhiệm vụ ngày đã nhận, mốc bộ đếm đầu ngày. */
  goldBought: number; dailyClaimed: number; dayStart: number[];
  questClaimed: number;
  counters: number[];
  /** Số ải đã thắng, cũng là mã ải đang chờ đánh. */
  stage: number;
  /** Số lần đánh lại ải trong ngày. */
  replays: number;
  /** Đội dùng lần trước và mức máu tự lui. */
  team: { id: number; row: number }[]; retreat: number;
  /** Mã các cuốn công pháp bộ lạc có, ngoài phẩm Phàm. */
  books: number[];
  /** Đan trong kho theo PILLS. */
  pills: number[];
  /** Lò đang dùng. left: số năm còn lại của mẻ, −1 là chờ nguyên liệu. */
  brews: { cell: number; pill: number; left: number }[];
  /** Ai đang viết sách phẩm nào, còn bao nhiêu năm. */
  writings: { id: number; grade: number; left: number }[];
  /** Chợ đen trong ngày: bạc đã mua bán, số món đã mua và bán với thương nhân. */
  traded: number; bought: number[]; sold: number[];
}

/** Loại sự kiện lưu trong DB: chỉ thêm vào cuối. */
export const EVENTS = ["tier", "realm", "death", "failed", "hunger", "drought", "raid", "wedding", "genius", "sign", "found", "lapse", "fallen", "stage", "book", "birth", "summon", "propose", "ask", "back", "fell", "luck"] as const;
export type EventKind = (typeof EVENTS)[number];
export interface ClanEvent { kind: EventKind; /** Người liên quan và số kèm theo. */ who?: Person; n: number }
export interface YearLog { births: number; deaths: number; starved: number; settlers: number; weddings: number; built: number; fed: number; /** Đan luyện được, số mẻ hỏng. */ pills: number; burst: number; events: ClanEvent[] }

export const share = (n: number, pct: number): number => Math.floor((n * pct) / 100);
export const stream = (t: Clan, salt: number): Rng => new Rng((t.seed ^ Math.imul(t.year + 1, 0x9e3779b1) ^ salt) >>> 0);
/** Dãy số cho một thao tác của người chơi. */
export const actionRng = (t: Clan): Rng => new Rng((t.seed ^ Math.imul(++t.nonce, 0x85ebca6b) ^ 0x51ed270b) >>> 0);
export const isAdult = (p: Person, year: number): boolean => { const a = ageOf(p, year); return a >= R.WORK_FROM && (a < R.WORK_TO || p.realm > 0); };
export const byId = (t: Clan): Map<number, Person> => new Map(t.people.map((p) => [p.id, p]));
/** Danh sách luôn xếp theo mã tăng dần nên tìm bằng chia đôi. */
export function person(t: Clan, id: number): Person | undefined {
  let lo = 0, hi = t.people.length - 1;
  while (lo <= hi) { const mid = (lo + hi) >> 1, p = t.people[mid]!; if (p.id === id) return p; if (p.id < id) lo = mid + 1; else hi = mid - 1; }
  return undefined;
}
export const count = (t: Clan, key: Counter, n = 1): void => { const i = COUNTERS.indexOf(key); t.counters[i] = t.counters[i]! + n; };
export const addCard = (t: Clan, id: number, grade = 0, n = 1): void => { const key = id * 8 + grade, left = (t.cards.get(key) ?? 0) + n; if (left > 0) t.cards.set(key, left); else t.cards.delete(key); };

export function newClan(seed: number): Clan {
  const s = seed >>> 0, size = R.TIERS[0].parcels * R.PARCEL_CELLS;
  const t: Clan = {
    seed: s, year: 0, tier: 0, nextId: 1, nextFamily: 1, people: [], cells: Array<number>(size).fill(0), runs: Array<number>(size).fill(0), keepers: Array<number>(size).fill(0), queue: [], cards: new Map(),
    goods: GOODS.map(() => 0), silver: R.START_SILVER * R.CENT, gold: 0, morale: R.MORALE_START, paths: [], secluded: [], halls: [], trips: [], asks: [], board: [], proposals: [], doors: true, autoStone: true, autoRice: true,
    freePulls: 1, pity: R.PITY.map(() => 0), speed: R.SPEED_YEARS.map(() => 0), traitCards: [], extra: fresh(), essence: 0, relics: initialRelics(), owners: emptyOwners(), gear: starter(), worn: new Map(), homeChests: 1, tradeChests: 0, nonce: 0, goldBought: 0, dailyClaimed: 0, dayStart: COUNTERS.map(() => 0), questClaimed: 0, counters: COUNTERS.map(() => 0),
    stage: 0, replays: 0, team: [], retreat: R.RETREAT_DEFAULT, books: [], pills: PILLS.map(() => 0), brews: [], writings: [], traded: 0, bought: GOODS.map(() => 0), sold: GOODS.map(() => 0),
  };
  t.goods[RICE] = R.START_FOOD * R.CENT; t.goods[WOOD] = R.START_WOOD * R.CENT; t.goods[STONE] = R.START_STONE * R.CENT;
  const rng = stream(t, 0x1b873593), families: number[] = [];
  for (let k = 0; k < R.START_FAMILIES; k++) {
    const m = newcomer(rng, t.nextId++, 0, [], { age: rng.range(20, 28), sex: 1, rootPct: 0 }), f = newcomer(rng, t.nextId++, 0, [], { age: rng.range(20, 28), sex: 0, rootPct: 0 });
    t.people.push(m, f); wed(t, rng, m, f, 0); families.push(m.family);
  }
  // Luôn có hai đứa trẻ có linh căn, sắp đủ tuổi tu, để người mới thấy tu luyện ngay ngày đầu.
  for (let k = 0; k < R.START_CHILDREN; k++) {
    const rooted = k < 2, p = newcomer(rng, t.nextId++, 0, [], { age: rooted ? rng.range(12, 14) : rng.range(2, 15), rootPct: rooted ? 100 : 0 });
    p.family = families[k % families.length]!; p.surname = t.people.find((x) => x.family === p.family)!.surname; t.people.push(p);
  }
  t.counters[COUNTERS.indexOf("weddings")] = 0;
  // Năm mái nhà có sẵn, dựng liền nhau trên đồng bằng ở nửa dưới mảnh đất.
  for (let at = size - 1, left = R.START_FAMILIES; at >= 0 && left; at--) if (terrainAt(s, at) === 0) { t.cells[at] = pack(B.house, 0, 1); left--; }
  addCard(t, B.house, 0, 6); addCard(t, B.stoneHouse, 0, 2); addCard(t, B.floatHouse, 0, 2);
  addCard(t, B.field, 0, 3); addCard(t, B.store); addCard(t, B.logging); addCard(t, B.quarry); addCard(t, B.chief);
  return t;
}

// ── Gia đình ──
function kidGoal(rng: Rng, m: Person, f: Person, extraPct: number): number {
  let x = rng.int(100), n = 0;
  while (n < R.KID_GOAL_PCT.length - 1 && (x -= R.KID_GOAL_PCT[n]!) >= 0) n++;
  let max = 4;
  for (const p of [m, f]) for (const fx of p.traits.length ? activeFx(p) : []) if (fx.maxKids) max = fx.maxKids > 4 && max >= 4 ? fx.maxKids : Math.min(max, fx.maxKids);
  if (max > 4 && n === 4) n = max;
  if (rng.int(100) < extraPct) n++;
  return Math.min(n, max);
}
/** Cho hai người cưới và dọn vào một nhà riêng. */
export function wed(t: Clan, rng: Rng, a: Person, b: Person, extraPct: number): void {
  const [m, f] = a.sex ? [a, b] : [b, a], family = t.nextFamily++;
  m.spouse = f.id; f.spouse = m.id; m.family = f.family = family;
  f.kidGoal = kidGoal(rng, m, f, extraPct); f.kids = 0; f.nextKid = t.year + 1;
  t.proposals = t.proposals.filter((x) => !x.includes(a.id) && !x.includes(b.id));
  count(t, "weddings");
}
export const families = (t: Clan): number => { const set = new Set<number>(); for (const p of t.people) if (p.family) set.add(p.family); return set.size; };
export const lodgers = (t: Clan): number => t.people.reduce((n, p) => n + (p.family ? 0 : 1), 0);
export function canWed(t: Clan, a: Person, b: Person): string | undefined {
  if (a.sex === b.sex) return "Hai người phải là một nam một nữ mới sinh con được.";
  for (const p of [a, b]) {
    if (p.spouse) return "Có người đã có gia đình.";
    if (ageOf(p, t.year) < R.WED_FROM) return `Phải từ ${R.WED_FROM} tuổi mới cưới.`;
    if (hasFx(p, "noMarry")) return "Có người mang thể chất không ai chịu cưới.";
  }
  if (related(a, b)) return "Hai người có họ trong 4 đời.";
  if (sumOf(t).homes <= families(t)) return "Hết nhà trống. Dựng thêm nhà rồi cưới.";
  return undefined;
}
/** Người có linh căn hoặc nhân vật quay được: không cưới vội, từ MATCH_FROM tuổi mới tự tìm người hợp và xin cưới (Duc 29/12). */
export const seeksMatch = (p: Person): boolean => p.roots > 0 || p.hero > 0;
/** Điểm hợp nhau, ẩn với người chơi, 0–100: cùng phẩm, linh căn gần nhau, ngộ tính gần nhau, tuổi không lệch nhiều. −1 là lệch tuổi quá xa. */
export function matchScore(t: Clan, a: Person, b: Person): number {
  const age = Math.abs(ageOf(a, t.year) - ageOf(b, t.year));
  if (age > R.MATCH_AGE_GAP) return -1;
  const grade = Math.max(0, 30 - 15 * Math.abs(a.hero - b.hero));
  const roots = a.roots && b.roots ? 20 + (Math.abs(rootKind(a.roots) - rootKind(b.roots)) <= 1 ? 10 : 0) : !a.roots && !b.roots ? 15 : 5;
  const wit = Math.max(0, 20 - Math.abs(a.attrs[4]! - b.attrs[4]!));
  return grade + roots + wit + Math.max(0, 20 - 2 * age);
}
/** Người tới tuổi tìm bạn đời: chọn người độc thân hợp nhất, đủ điểm thì gửi lời xin cưới cho người chơi duyệt. */
function seekMatches(t: Clan, log: YearLog): void {
  const rng = stream(t, 0x6d617463), busy = new Set(t.proposals.flat()), singles: Person[] = [];
  for (const p of t.people) { const a = ageOf(p, t.year); if (!p.spouse && a >= R.WED_FROM && a <= R.WED_TO && !hasFx(p, "noMarry")) singles.push(p); }
  for (const p of singles) {
    if (t.proposals.length >= R.MAX_PROPOSALS) return;
    const age = ageOf(p, t.year);
    if (!seeksMatch(p) || age < R.MATCH_FROM || busy.has(p.id) || rng.int(100) >= R.MATCH_SEEK_PCT) continue;
    let best: Person | undefined, top = R.MATCH_MIN - 1;
    for (let k = 0; k < Math.min(singles.length, R.MATCH_LOOK); k++) {
      const q = singles.length <= R.MATCH_LOOK ? singles[k]! : singles[rng.int(singles.length)]!;
      if (q.sex === p.sex || busy.has(q.id) || related(p, q)) continue;
      const s = matchScore(t, p, q); if (s > top) { top = s; best = q; }
    }
    if (!best) continue;
    t.proposals.push(p.sex ? [p.id, best.id] : [best.id, p.id]); busy.add(p.id); busy.add(best.id);
    log.events.push({ kind: "propose", who: p, n: top });
  }
}
function weddings(t: Clan, homes: number, log: YearLog): void {
  // Để lâu quá tuổi cưới thì lời xin tự hết.
  if (t.proposals.length) t.proposals = t.proposals.filter((x) => x.every((id) => ageOf(person(t, id)!, t.year) <= R.WED_TO));
  seekMatches(t, log);
  let free = homes - families(t);
  if (free <= 0) return;
  const rng = stream(t, 0x2f0b4c47), busy = new Set(t.proposals.flat()), men: Person[] = [], women: Person[] = [], extra = bonusOf(t, sumOf(t), "sinh", t.people.length);
  // Người có linh căn hoặc nhân vật không vào ghép ngẫu nhiên: họ tự tìm người hợp ở seekMatches.
  for (const p of t.people) { const a = ageOf(p, t.year); if (!p.spouse && a >= R.WED_FROM && a <= R.WED_TO && !busy.has(p.id) && !hasFx(p, "noMarry") && !seeksMatch(p)) (p.sex ? men : women).push(p); }
  for (let k = women.length - 1; k > 0; k--) { const j = rng.int(k + 1); [women[k], women[j]] = [women[j]!, women[k]!]; }
  for (const m of men) {
    if (free <= 0 || !women.length) break;
    let at = -1;
    for (let j = women.length - 1; j >= Math.max(0, women.length - 60); j--) if (!related(m, women[j]!)) { at = j; break; }
    if (at < 0) continue;
    const f = women[at]!; women[at] = women.at(-1)!; women.pop();
    // Chỉ hỏi người chơi khi có người được ghim (Duc chốt).
    if (has(m, FLAG.PINNED) || has(f, FLAG.PINNED)) { if (t.proposals.length < R.MAX_PROPOSALS) t.proposals.push([m.id, f.id]); continue; }
    wed(t, rng, m, f, extra); log.weddings++; free--;
  }
}

// ── Tác dụng công trình ──
const sums = new WeakMap<readonly number[], { runs: string; sum: Tally }>();
/** Tổng tác dụng, nhớ theo mảng ô và % đang chạy nên chỉ tính lại khi có gì đổi. */
export function sumOf(t: Clan): Tally {
  const runs = t.runs.join(), old = sums.get(t.cells);
  if (old && old.runs === runs) return old.sum;
  const sum = tally(t.seed, t.cells, t.runs,strengths(t.cells,t.extra.lots),t.extra.lots);
  sums.set(t.cells, { runs, sum });
  return sum;
}
export type BonusKey = Exclude<keyof typeof R.MAX_BONUS, "dot_pha" | "toc_do_tu">;
export const bonusOf = (t: Clan, sum: Tally, key: BonusKey, need: number): number => need > 0 ? Math.floor((R.MAX_BONUS[key] * Math.min(need, sum.served[key] ?? 0)) / need) : 0;

/** Sức quản lý, %: 50 điểm nghề là 100%, 100 điểm là 150%, từ đó cứ gấp đôi điểm thì thêm 25%. */
export function keeperPct(b: BuildingRow, p: Person | undefined): number {
  if (!p) return 0;
  const k = vocationOf(b);
  if (k < 0) return 100;
  const v = p.voc[k]!;
  if (v <= 100) return 50 + v;
  let pct = 150, base = 100;
  while (v >= base * 2) { pct += 25; base *= 2; }
  return pct + Math.floor(((v - base) * 25) / base);
}
/** Công trình quan trọng được xếp người trước. */
const urgency = (b: BuildingRow): number => FURNACES.has(b.id) ? -1 : b.makes === RICE ? 0 : b.makes === WOOD || b.makes === STONE ? 1 : b.effect === "cho_tu" ? 2 : 3;
export const canKeep = (t: Clan, p: Person): boolean => isAdult(p, t.year) && !isClosed(t, p.id) && !isAway(t, p.id) && !t.writings.some((x) => x.id === p.id);
export function fillKeepers(t: Clan): void {
  const alive = byId(t), busy = new Set<number>();
  tidyHalls(t, alive);
  // Duc 29/12: công trình tốc độ tu và chỗ tu không còn người quản lý. Ai đang quản lý thì được cho vào tu nếu hợp hệ và còn chỗ, không thì về làm việc khác.
  t.keepers.forEach((id, at) => { if (!id || !hallAt(t, at)) return; const p = alive.get(id); t.keepers[at] = 0; if (p && !cannotSit(t, p, at) && sitters(t, at).length < hallSeats(t, at)) { t.halls = t.halls.filter((_, k, a) => k % 2 === 0 ? a[k + 1] !== id : a[k] !== id); t.halls.push(at, id); } });
  t.keepers.forEach((id, at) => { const p = alive.get(id); if (!id) return; if (!p || !t.cells[at] || !canKeep(t, p) || (!p.realm && FURNACES.has(cellId(t.cells[at]!)))) t.keepers[at] = 0; else busy.add(id); });
  const empty = t.cells.map((cell, at) => at).filter((at) => t.cells[at] && !t.keepers[at] && !isHome(BUILDINGS.get(cellId(t.cells[at]!))!) && !isHall(BUILDINGS.get(cellId(t.cells[at]!))));
  if (!empty.length) return;
  const free = t.people.filter((p) => !busy.has(p.id) && canKeep(t, p));
  empty.sort((a, b) => urgency(BUILDINGS.get(cellId(t.cells[a]!))!) - urgency(BUILDINGS.get(cellId(t.cells[b]!))!) || a - b);
  for (const at of empty) {
    // Lò đan cần người tu: lấy người cảnh giới cao nhất chưa giữ lò nào, việc đang làm thì năm sau có người khác thay.
    if (FURNACES.has(cellId(t.cells[at]!))) {
      const taken = new Set(t.keepers.filter((id, k) => id && FURNACES.has(cellId(t.cells[k]!))));
      const p = t.people.reduce<Person | undefined>((a, x) => x.realm > (a?.realm ?? 0) && !taken.has(x.id) && canKeep(t, x) ? x : a, undefined); if (!p) continue;
      t.keepers = t.keepers.map((id) => id === p.id ? 0 : id); t.keepers[at] = p.id;
      const k = free.indexOf(p); if (k >= 0) free.splice(k, 1); continue;
    }
    if (!free.length) return;
    const k = vocationOf(BUILDINGS.get(cellId(t.cells[at]!))!);
    // Việc nghề nào cũng làm được thì giao cho người ít tài nhất, để dành người giỏi.
    const score = (p: Person) => k < 0 ? -Math.max(...p.voc) : p.voc[k]!;
    let best = 0; for (let i = 1; i < free.length; i++) if (score(free[i]!) > score(free[best]!)) best = i;
    t.keepers[at] = free[best]!.id; free[best] = free.at(-1)!; free.pop();
  }
}

// ── Lao động ──
export function foodNeed(t: Clan): number {
  let n = 0;
  for (const p of t.people) n += ageOf(p, t.year) < R.FOOD_CHILD_TO ? R.CENT / 2 : R.CENT;
  return n;
}
export const storeCap = (t: Clan, good: number, sum: Tally = sumOf(t)): number =>
  (R.STORE_BASE + R.TIERS[t.tier]!.cap * R.STORE_PER_CAP + (sum.served.kho ?? 0) * R.STORE_PER_SERVED) * R.CENT + (good === RICE ? foodNeed(t) * R.FOOD_STORE_YEARS : 0);
/** Thêm hàng nhưng không vượt sức chứa; hàng đang vượt sẵn thì giữ nguyên. */
export function gain(t: Clan, good: number, n: number, cap = storeCap(t, good)): void { t.goods[good] = Math.max(t.goods[good]!, Math.min(cap, t.goods[good]! + n)); }

interface Site { at: number; b: BuildingRow; level: number }
const sitesOf = (t: Clan): Site[] => t.cells.flatMap((cell, at) => cell ? [{ at, b: BUILDINGS.get(cellId(cell))!, level: cellLevel(cell) - 1 }] : []);
const crewSum = (sites: readonly Site[], good: number, crew: readonly number[]) => sites.reduce((n, s) => n + (s.b.makes === good ? crew[s.level]! : 0), 0);
export interface Hands { all: number; farm: number; gather: number; build: number; guard: number }
export const workforce = (t: Clan): number => t.people.reduce((n, p) => n + (isAdult(p, t.year) && !isClosed(t, p.id) && !isAway(t, p.id) ? 1 : 0), 0);
/** Số người mỗi nghề: theo tỉ lệ người chơi đặt, hoặc tự chia: đủ ăn trước, đủ canh gác, còn lại xây và khai thác. */
export function handsOf(t: Clan, sites: readonly Site[] = sitesOf(t)): Hands {
  const all = workforce(t), j = t.jobs;
  if (j) { const farm = share(all, j.farm), build = share(all, j.build), guard = share(all, j.guard); return { all, farm, build, guard, gather: all - farm - build - guard }; }
  // Lính cũng là người canh gác, và không làm việc khác.
  const guard = Math.min(all, Math.ceil((all * R.GUARD_SAFE) / 100)), need = foodNeed(t), years = t.goods[RICE]!, crew = crewSum(sites, RICE, R.FIELD_CREW);
  const goal = years < need ? 140 : years < need * 2 ? 115 : 90, each = Math.floor((R.FIELD_OUT[0] * R.CENT) / R.FIELD_CREW[0]);
  const farm = Math.min(all - guard, crew, Math.ceil(share(need, goal) / each)), rest = all - guard - farm;
  const todo = t.queue.reduce((n, q) => n + (q.left < 0 ? costOf(BUILDINGS.get(q.id)!, q.level).work : q.left), 0);
  const camps = crewSum(sites, WOOD, R.CAMP_CREW) + crewSum(sites, STONE, R.CAMP_CREW);
  // Còn thiếu vật liệu cho việc đầu danh sách thì khai thác trước, ngược lại dồn người đi xây.
  const next = t.queue[0], cost = next && next.left < 0 ? costOf(BUILDINGS.get(next.id)!, next.level) : undefined, short = !!cost && (cost.wood * R.CENT > t.goods[WOOD]! || cost.stone * R.CENT > t.goods[STONE]!);
  const build = Math.min(rest, Math.ceil(todo / R.BUILD_OUT), short ? Math.floor(rest / 3) : Math.max(rest - camps, Math.ceil(rest / 2)));
  return { all, farm, build, guard, gather: rest - build };
}

const valueQty = (value: number, good: number) => Math.floor((value * R.CENT) / GOODS[good]!.price);
/** Mỗi công trình sản xuất: lấy hàng vào, làm hàng ra, thu bạc. Nơi làm nguyên liệu chạy trước để xưởng có hàng ngay trong năm. */
function produce(t: Clan, rng: Rng, hands: Hands, sites: Site[], sum: Tally, log: YearLog): void {
  const alive = byId(t), power = strengths(t.cells,t.extra.lots), pop = t.people.length, need = foodNeed(t);
  const raw = bonusOf(t, sum, "san_luong", pop), craft = bonusOf(t, sum, "che_bien", pop), trade = bonusOf(t, sum, "buon_ban", pop), mood = t.morale >= 70 ? 10 : t.morale < 20 ? -30 : t.morale < 40 ? -15 : 0;
  const drought = rng.int(100) < R.DROUGHT_PCT, harvest = drought ? R.DROUGHT_YIELD : rng.range(...R.HARVEST);
  if (drought) log.events.push({ kind: "drought", n: 0 });
  const farmCrew = crewSum(sites, RICE, R.FIELD_CREW), campCrew = crewSum(sites, WOOD, R.CAMP_CREW) + crewSum(sites, STONE, R.CAMP_CREW);
  const farmPct = farmCrew ? Math.min(100, Math.floor((hands.farm * 100) / farmCrew)) : 0, campPct = campCrew ? Math.min(100, Math.floor((hands.gather * 100) / campCrew)) : 0;
  const cap = storeCap(t, WOOD, sum), foodCap = cap + need * R.FOOD_STORE_YEARS, room = (g: number) => g === RICE ? foodCap : cap;
  const idle = Math.max(0, hands.farm - farmCrew) + Math.max(0, hands.gather - campCrew);
  gain(t, RICE, idle * R.FORAGE * R.CENT, foodCap); gain(t, WOOD, idle * R.FORAGE * R.CENT, cap);
  const keep = reserved(t); let silver = 0;
  const step = (s: Site) => (s.b.needs ? (s.b.makes !== undefined ? 1 : 2) : 0);
  for (const s of [...sites].sort((a, b) => step(a) - step(b) || a.at - b.at)) {
    const { b, at, level } = s;
    if (isHome(b)) { t.runs[at] = 100; continue; }
    if (FURNACES.has(b.id)) continue; // brewYear lo
    // Chỗ tu chạy khi có người ngồi tu (Duc 29/12), không cần người quản lý.
    let run = isHall(b) ? (sitters(t, at).length ? 100 : 0) : keeperPct(b, alive.get(t.keepers[at]!));
    const scale = (n: number) => share(share(Math.floor((n * R.SCALE[level]!) / 10), power[at]!), run);
    if (b.needs && run) {
      const each = Math.floor(R.INPUT_VALUE / b.needs.length); let ratio = 100;
      const spare = (g: number) => Math.max(0, t.goods[g]! - keep[g]! - (g === RICE ? need * R.RICE_KEEP_YEARS : 0));
      for (const g of b.needs) { const want = scale(valueQty(each, g)); if (want) ratio = Math.min(ratio, Math.floor((spare(g) * 100) / want)); }
      run = share(run, ratio);
      for (const g of b.needs) t.goods[g] = t.goods[g]! - Math.min(spare(g), scale(valueQty(each, g)));
    }
    t.runs[at] = run;
    if (!run) continue;
    if (b.makes === RICE) gain(t, RICE, share(share(share(share(R.FIELD_OUT[level]! * R.CENT, power[at]!), run), farmPct), Math.floor((harvest * (100 + raw + mood)) / 100)), foodCap);
    else if (b.makes === WOOD || b.makes === STONE) gain(t, b.makes, share(share(share(share(R.CAMP_OUT[level]! * R.CENT, power[at]!), run), campPct), 100 + raw + mood), cap);
    else if (b.makes !== undefined) gain(t, b.makes, share(scale(valueQty(b.needs ? R.MADE_VALUE : R.RAW_VALUE, b.makes)), 100 + mood + (b.needs ? craft : raw)), room(b.makes));
    if (b.silver) {
      silver += scale((b.makes === undefined ? (b.needs ? R.SHOP_SILVER : R.IDLE_SHOP_SILVER) : b.needs ? R.CRAFT_SILVER : R.RAW_SILVER) * R.CENT);
      if (rng.int(100) < R.GOLD_LUCK_PCT) t.gold += rng.range(...R.GOLD_LUCK);
    }
  }
  const tax = share(pop * R.TAX_PER_HEAD, 100 + Math.min(R.MANSION_TAX_MAX, sum.mansions * R.MANSION_TAX_PCT));
  t.silver += share(silver, 100 + trade + mood) + tax;
}

/** Bên gọi sao chép mảng ô một lần trước khi hoàn tất cả lượt. */
export function finishBuilding(t: Clan, q: { cell: number; id: number; grade: number; level: number }, log: YearLog, facing?: number): void {
  const old = t.cells[q.cell]!;
  if (old && q.level === 1) addCard(t, cellId(old), cellGrade(old));
  t.cells[q.cell] = pack(q.id, q.grade, q.level, facing ?? cellFacing(old));
  if (q.level === 1) t.runs[q.cell] = isHome(BUILDINGS.get(q.id)!) ? 100 : 0;
  log.built++; count(t, "built");
}

function build(t: Clan, hands: Hands, sum: Tally, log: YearLog): void {
  let work = share(hands.build * R.BUILD_OUT, 100 + bonusOf(t, sum, "xay", t.people.length));
  while (t.queue.length) {
    const q = t.queue[0]!, b = BUILDINGS.get(q.id)!;
    if (q.left < 0) {
      const c = costOf(b, q.level);
      if (c.wood * R.CENT > t.goods[WOOD]! || c.stone * R.CENT > t.goods[STONE]!) break;
      t.goods[WOOD] = t.goods[WOOD]! - c.wood * R.CENT; t.goods[STONE] = t.goods[STONE]! - c.stone * R.CENT; q.left = c.work;
    }
    const n = Math.min(work, q.left); q.left -= n; work -= n;
    if (q.left > 0) break;
    t.cells = t.cells.slice();
    finishBuilding(t, q, log);
    t.queue.shift();
  }
}

/** Khả năng bị cướp một năm, %. */
export const raidPct = (t: Clan, hands: Hands, sum: Tally): number => hands.all ? share(Math.max(0, R.GUARD_SAFE - Math.floor((hands.guard * 100) / hands.all)) * R.RAID_PCT_PER_MISSING, 100 - bonusOf(t, sum, "phong_thu", t.people.length)) : 0;

function moraleGoal(t: Clan, sum: Tally, fed: number): number {
  const free = sum.homes - families(t);
  return 55 + bonusOf(t, sum, "dan_tam", t.people.length) + Math.min(10, sum.tuSites) + (fed >= 100 ? 5 : -30) + (free > 0 ? 5 : -5);
}

export function stepYear(t: Clan): YearLog {
  const log: YearLog = { births: 0, deaths: 0, starved: 0, settlers: 0, weddings: 0, built: 0, fed: 100, pills: 0, burst: 0, events: [] }, rng = stream(t, 0);
  fillKeepers(t);
  // 1. Lao động, sản xuất, thi công
  const sites = sitesOf(t), hands = handsOf(t, sites), before = sumOf(t);
  for (const s of sites) if (FURNACES.has(s.b.id)) t.runs[s.at] = 0;
  brewYear(t, log);
  produce(t, rng, hands, sites, before, log);
  build(t, hands, before, log);
  const sum = sumOf(t);
  if (stream(t, 0x27d4eb2f).int(100) < raidPct(t, hands, sum)) {
    for (const g of [RICE, WOOD, STONE]) t.goods[g] = t.goods[g]! - share(t.goods[g]!, R.RAID_LOSS_PCT);
    t.morale = Math.max(0, t.morale - 8); count(t, "raids"); log.events.push({ kind: "raid", n: R.RAID_LOSS_PCT });
  }

  // 2. Ăn. Thiếu thì mua lúa ở cửa hàng chung bằng bạc đang có.
  const need = foodNeed(t);
  if (t.autoRice && t.goods[RICE]! < need) {
    const price = share(GOODS[RICE]!.price, R.STORE_BUY_PCT), n = Math.min(need - t.goods[RICE]!, Math.floor(t.silver / price));
    t.goods[RICE] = t.goods[RICE]! + n; t.silver -= n * price;
  }
  const eaten = Math.min(need, t.goods[RICE]!); t.goods[RICE] = t.goods[RICE]! - eaten;
  log.fed = need ? Math.floor((eaten * 100) / need) : 100;
  if (log.fed < 100) log.events.push({ kind: "hunger", n: log.fed });

  t.year++;
  harvest(t);
  const year = t.year, cap = R.TIERS[t.tier]!.cap, alive = byId(t);
  // 3. Chết già, chết đói
  const gone = new Set<number>(), hunger = Math.floor((R.STARVE_DEATH_PCT * (100 - log.fed) * 10) / 100);
  for (const p of t.people) {
    if (ageOf(p, year) >= lifeOf(p)) {
      if (hasFx(p, "rebirth") && !has(p, FLAG.REBORN)) { setFlag(p, FLAG.REBORN, true); p.born = year - 20; continue; }
      gone.add(p.id);
    } else if (hunger && rng.int(1000) < hunger) { gone.add(p.id); log.starved++; }
  }
  if (gone.size) remove(t, gone, alive, log);

  // 4. Sinh con
  let pop = t.people.length;
  if (log.fed >= 50 && pop < cap) {
    const frail = share(R.FRAIL_PCT, 100 - bonusOf(t, sum, "tu_vong", pop)), n = t.people.length;
    for (let k = 0; k < n && pop < cap; k++) {
      const m = t.people[k]!;
      if (m.sex || !m.spouse || m.kids >= m.kidGoal || year < m.nextKid || ageOf(m, year) > R.MOTHER_TO) continue;
      const c = child(rng, t.nextId++, year, alive.get(m.spouse)!, m, t.paths, frail);
      m.kids++; m.nextKid = year + rng.range(...R.KID_GAP); t.people.push(c); pop++; log.births++; log.events.push({ kind: "birth", who: c, n: c.sex + 2 * (rootKind(c.roots) + 1) }); // gắn với đứa trẻ để bấm tin mở hồ sơ
    }
  }
  // 5. Cưới, người mới, trả nhà trống
  releaseHomes(t);
  weddings(t, sum.homes, log);
  settlers(t, sum.homes, cap, log);
  // 6. Tu luyện, phát hiện
  cultivateYear(t, sum, log);
  discover(t, sum, log);
  writeYear(t, log);
  // Người đi xa về, xin đi, bảng nhiệm vụ mới. Mất ngoài đường thì không thêm tin "qua đời" (đã có tin gặp nạn).
  const lost = tripYear(t, log);
  if (lost.size) { remove(t, lost, byId(t)); log.deaths += lost.size; }
  healYear(t); trainYear(t);
  afterCultivate(t);
  // 7. Dân tâm
  const goal = Math.max(0, Math.min(100, moraleGoal(t, sum, log.fed)));
  t.morale += Math.max(-R.MORALE_STEP, Math.min(R.MORALE_STEP, goal - t.morale));
  if (t.morale < 20) leave(t, rng, log);
  // 8. Rương, ngày mới, lên cấp
  if (year % R.HOME_CHEST_YEARS === 0) t.homeChests = Math.min(R.HOME_CHEST_MAX, t.homeChests + 1);
  if (year % R.TRADE_CHEST_YEARS === 0) t.tradeChests = Math.min(R.TRADE_CHEST_MAX, t.tradeChests + 1);
  if (year % R.YEARS_PER_DAY === 0) { t.goldBought = 0; t.dailyClaimed = 0; t.replays = 0; t.traded = 0; t.bought = GOODS.map(() => 0); t.sold = GOODS.map(() => 0); t.dayStart = [...t.counters]; }
  tierUp(t, log);
  return log;
}

/** Đưa người khỏi bộ lạc: chết, bỏ đi, hoặc cho rời đi. */
export function remove(t: Clan, gone: ReadonlySet<number>, alive: ReadonlyMap<number, Person>, log?: YearLog): void {
  for (const id of gone) {
    const p = alive.get(id)!, spouse = alive.get(p.spouse);
    if (spouse) spouse.spouse = 0;
    if (log) { log.deaths++; if (has(p, FLAG.PINNED) || p.realm >= 2) log.events.push({ kind: "death", who: p, n: p.realm }); }
  }
  for (const id of gone) returnGear(t, id);
  t.owners = t.owners.map(id => gone.has(id) ? 0 : id);
  t.people = t.people.filter((p) => !gone.has(p.id));
  t.secluded = t.secluded.filter((id) => !gone.has(id));
  t.halls = t.halls.filter((_, k, a) => !gone.has(k % 2 ? a[k]! : a[k + 1]!));
  tidyTrips(t, gone);
  t.proposals = t.proposals.filter((x) => !x.some((id) => gone.has(id)));
  t.writings = t.writings.filter((x) => !gone.has(x.id));
  t.team = t.team.filter((s) => !gone.has(s.id));
  t.keepers = t.keepers.map((id) => gone.has(id) ? 0 : id);
}
/** Dân tâm quá thấp thì mỗi năm 2% dân bỏ đi. */
function leave(t: Clan, rng: Rng, log: YearLog): void {
  const gone = new Set(t.people.filter((p) => !has(p, FLAG.PINNED) && rng.int(100) < 2).map((p) => p.id));
  if (gone.size) { remove(t, gone, byId(t)); log.deaths += gone.size; }
}
function releaseHomes(t: Clan): void {
  const home = new Map<number, Person[]>();
  for (const p of t.people) if (p.family) { const list = home.get(p.family); if (list) list.push(p); else home.set(p.family, [p]); }
  for (const list of home.values()) if (list.length <= 2 && list.every((p) => !p.spouse && ageOf(p, t.year) >= R.LONE_FROM)) for (const p of list) p.family = 0;
}
function settlers(t: Clan, homes: number, cap: number, log: YearLog): void {
  const rng = stream(t, 0x165667b1);
  let n = Math.floor(R.SETTLERS_PER_DAY / R.YEARS_PER_DAY) + (rng.int(R.YEARS_PER_DAY) < R.SETTLERS_PER_DAY % R.YEARS_PER_DAY ? 1 : 0);
  if (!t.doors) n = 0;
  if (t.people.length < R.RESCUE_BELOW) n = Math.max(n, 2);
  // Người mới ở nhờ, mỗi nhà nhận một người.
  for (let room = homes - lodgers(t); n > 0 && room > 0 && t.people.length < cap; n--, room--) { t.people.push(newcomer(rng, t.nextId++, t.year, t.paths)); log.settlers++; }
}

export interface TierCheck { pop: number; popNeed: number; realm: number; have: number; need: number; cost: number; /** Đã thắng ải thăng cấp chưa. */ trial: boolean }
/** Điều kiện lên cấp tiếp theo; undefined khi đã ở cấp cuối. */
export function nextTier(t: Clan): TierCheck | undefined {
  const next = R.TIERS[t.tier + 1];
  return next && { pop: t.people.length, popNeed: Math.ceil((R.TIERS[t.tier]!.cap * R.TIER_POP_PCT) / 100), realm: next.realm, have: t.people.reduce((n, p) => n + (p.realm >= next.realm ? 1 : 0), 0), need: next.need, cost: next.cost, trial: !R.TIER_NEEDS_TRIAL || t.stage >= (t.tier + 1) * R.STAGES_PER_CHAPTER };
}
function tierUp(t: Clan, log: YearLog): void {
  const c = nextTier(t);
  if (!c || !c.trial || c.pop < c.popNeed || c.have < c.need || t.goods[WOOD]! < c.cost * R.CENT || t.goods[STONE]! < c.cost * R.CENT) return;
  t.goods[WOOD] = t.goods[WOOD]! - c.cost * R.CENT; t.goods[STONE] = t.goods[STONE]! - c.cost * R.CENT;
  t.tier++;
  // Duc 29/12: lên cấp tặng thẻ mở đất cho người chơi tự chọn chỗ, không tự mở đất nữa.
  t.extra.items[3] = t.extra.items[3]! + R.TIER_LAND_CARDS;
  log.events.push({ kind: "tier", n: t.tier });
}

/** Số hệ còn được chọn thêm. */
/** Bộ lạc không còn chọn hệ tu (Duc chốt 25/12). Giữ hàm cho bản lưu cũ và màn hình. */
export const pathsLeft = (_t: Clan): number => 0;

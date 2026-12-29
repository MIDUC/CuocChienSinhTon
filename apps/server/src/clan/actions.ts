import { summon, type Summon } from "./summon.js";
import { extend, ground, MILESTONES, plot, spin, YIELDS, type Special } from "./adventure.js";
import { changeRelic, type RelicAction } from "./relic.js";
import { changeGear, type GearAction } from "./gear.js";
/** Mọi thao tác của người chơi. Sai điều kiện thì báo lỗi và không đổi gì; đúng thì đổi trạng thái và trả kết quả để màn hình diễn. */
import { GameError } from "../game/model.js";
import { B, BUILDINGS, FIRST_SITE, FURNACES, GOODS, WOOD, STONE, PATHS, SPIRIT_STONE, TERRAINS, TIER_NAMES, TRAITS, isHome } from "./catalog.js";
import { setBrew, takePills } from "./alchemy.js";
import { seatOfId, sit } from "./hall.js";
import { answerAsk, isAway, takeMission } from "./trip.js";
import { chooseArt, setWriting, teach, writing } from "./books.js";
import { runStage, type Seat, type StageResult } from "./army.js";
import { actionRng, addCard, finishBuilding, bonusOf, byId, canKeep, canWed, families, gain, pathsLeft, person, remove, storeCap, sumOf, wed, type Clan, type Jobs, type YearLog } from "./clan.js";
import { peopleByWay, placeBonus, realmCap, report, speedUp, trial, tried, tryBreak, yearsLeft, type BreakResult } from "./cultivate.js";
import { addHero, allowed, openHomeChest, openTradeChest, pinned, pull, type Prize } from "./gacha.js";
import { cellFacing, pack, cellGrade, cellId, cellLevel, costOf, fits, strengths, tally } from "./land.js";
import { FLAG, KNOWN, ageOf, has, isMaxed, setFlag, weighted, type Person } from "./people.js";
import { dailyQuests, quests } from "./quests.js";
import * as R from "./rules.js";

export type ClanAction = Summon | Special | RelicAction | GearAction
  | { type: "place"; facing?: number; id: number; grade: number; cells: number[] } | { type: "upgrade"; cells: number[] } | { type: "rotate"; cell: number } | { type: "move"; from: number; to: number } | { type: "demolish"; cells: number[] }
  | { type: "cancel"; cell: number } | { type: "reorder"; cell: number; to: number } | { type: "keeper"; cell: number; id: number }
  | { type: "fuse"; cards: { id: number; grade: number; count: number }[]; want: number }
  | { type: "jobs"; jobs: Jobs | null } | { type: "settings"; doors?: boolean; autoStone?: boolean; autoRice?: boolean }
  | { type: "paths"; paths: number[] } | { type: "way"; id: number; way: number } | { type: "hold"; id: number; on: boolean } | { type: "trial"; id: number; way: number }
  | { type: "seclude"; id: number; on: boolean } | { type: "sit"; cell: number; id: number; on: boolean } | { type: "break"; id: number } | { type: "manual"; id: number; on: boolean }
  | { type: "pin"; id: number; on: boolean } | { type: "wed"; a: number; b: number } | { type: "proposal"; a: number; b: number; accept: boolean } | { type: "dismiss"; id: number }
  | { type: "pull"; times: number } | { type: "homeChest" } | { type: "tradeChest"; good: number } | { type: "speed"; id: number; years: number; count: number } | { type: "trait"; id: number; trait: number }
  | { type: "buyGold"; count: number } | { type: "buyStone"; count: number } | { type: "buy"; good: number; count: number } | { type: "sell"; good: number; count: number }
  | { type: "daily"; index: number } | { type: "quest"; index: number }
  | { type: "ask"; id: number; accept: boolean; guard: number } | { type: "mission"; slot: number; id: number; guard: number }
  | { type: "brew"; cell: number; pill: number } | { type: "pill"; id: number; pill: number; count: number }
  | { type: "art"; id: number; kind: number; art: number } | { type: "write"; id: number; grade: number } | { type: "teach"; id: number; art: number }
  | { type: "fight"; stage: number; team: Seat[]; retreat: number };
export interface ActionResult { sectors?: number[]; prizes?: Prize[][]; match?: boolean; broke?: BreakResult; battle?: StageResult; /** Số viên đan đã uống. */ used?: number }

const fail = (why: string): never => { throw new GameError(why); };
const who = (t: Clan, id: number): Person => person(t, id) ?? fail("Không tìm thấy người này trong bộ lạc.");
const buildingAt = (t: Clan, at: number) => BUILDINGS.get(cellId(t.cells[at] || fail("Ô này chưa có công trình.")))!;
const inside = (t: Clan, at: number) => { if (!Number.isInteger(at) || at < 0 || at >= t.cells.length) fail("Ô này chưa thuộc bộ lạc."); };
const waiting = (t: Clan, at: number) => t.queue.some((q) => q.cell === at);
const spend = (t: Clan, silver: number) => { if (t.silver < silver) fail(`Chưa đủ bạc: cần ${Math.ceil(silver / R.CENT)}, đang có ${Math.floor(t.silver / R.CENT)}.`); t.silver -= silver; };
const distinct = (cells: readonly number[]) => { if (!cells.length || new Set(cells).size !== cells.length) fail("Danh sách ô bị trống hoặc trùng."); };

function place(t: Clan, id: number, grade: number, cells: number[], log: YearLog, facing?: number): void {
  const b = BUILDINGS.get(id) ?? fail("Không có công trình này."); distinct(cells);
  if (b.tier > t.tier) fail(`Cần lên ${TIER_NAMES[b.tier]} để xây ${b.name}.`);
  if ((t.cards.get(id * 8 + grade) ?? 0) < cells.length) fail(`Trong kho không đủ thẻ ${b.name}.`);
  for (const at of cells) {
    inside(t, at);
    // Chung cư được thay nhà thường ngay trên ô đang ở.
    const over = id === B.apartment && t.cells[at] && isHome(buildingAt(t, at)) && cellId(t.cells[at]!) !== B.apartment;
    if (t.extra.plots.has(at) || (t.cells[at] && !over) || waiting(t, at)) fail("Ô này đã có công trình hoặc đang chờ xây.");
    if (!fits(b, ground(t, at))) fail(`${b.name} phải xây trên ${TERRAINS[b.site! - 1]!.toLowerCase()}.`);
  }
  // Kiểm tra cả lượt quét trước khi trừ thẻ và vật liệu.
  const cost = costOf(b, 1), wood = cost.wood * cells.length, stone = cost.stone * cells.length;
  if (t.goods[WOOD]! < wood * R.CENT || t.goods[STONE]! < stone * R.CENT)
    fail(`Không đủ vật liệu để đặt ${cells.length} ${b.name}. Cần ${wood} gỗ và ${stone} đá.`);
  addCard(t, id, grade, -cells.length);
  t.goods[WOOD] = t.goods[WOOD]! - wood * R.CENT;
  t.goods[STONE] = t.goods[STONE]! - stone * R.CENT;
  t.cells = t.cells.slice();
  for (const cell of cells) finishBuilding(t, { cell, id, grade, level: 1 }, log, facing);
}
function upgrade(t: Clan, cells: number[]): void {
  distinct(cells);
  if (t.queue.length + cells.length > R.MAX_QUEUE) fail(`Danh sách chờ xây chỉ chứa ${R.MAX_QUEUE} việc.`);
  for (const at of cells) {
    inside(t, at); const b = buildingAt(t, at), level = cellLevel(t.cells[at]!);
    if (isHome(b)) fail("Nhà ở không nâng cấp.");
    if (waiting(t, at)) fail("Công trình này đang chờ nâng cấp.");
    if (level >= R.MAX_LEVEL) fail("Công trình đã đạt cấp tối đa.");
    if (level > t.tier) fail(`Cần lên ${TIER_NAMES[level]} để nâng tiếp.`);
  }
  for (const at of cells) { const cell = t.cells[at]!; t.queue.push({ cell: at, id: cellId(cell), grade: cellGrade(cell), level: cellLevel(cell) + 1, left: -1 }); }
}
function move(t: Clan, from: number, to: number): void {
  inside(t, from); inside(t, to);
  const a = buildingAt(t, from), b = t.cells[to] ? buildingAt(t, to) : undefined;
  if (t.extra.plots.has(to)) fail("Hãy thu hồi vườn hoặc cầu trước.");
  if (from === to) fail("Chọn một ô khác.");
  if (waiting(t, from) || waiting(t, to)) fail("Ô này đang có việc trong danh sách chờ xây.");
  if (!fits(a, ground(t, to)) || (b && !fits(b, ground(t, from)))) fail("Địa hình ô mới không hợp với công trình.");
  t.cells = t.cells.slice();
  for (const list of [t.cells, t.runs, t.keepers]) [list[from], list[to]] = [list[to]!, list[from]!];
  t.halls = t.halls.map((x, k) => k % 2 ? x : x === from ? to : x === to ? from : x);
  t.brews = t.brews.map((x) => ({ ...x, cell: x.cell === from ? to : x.cell === to ? from : x.cell }));
}
function demolish(t: Clan, cells: number[]): void {
  distinct(cells); const next = t.cells.slice();
  for (const at of cells) { inside(t, at); buildingAt(t, at); if (waiting(t, at)) fail("Hủy việc đang chờ ở ô này trước đã."); next[at] = 0; }
  if (cells.some((at) => isHome(buildingAt(t, at))) && tally(t.seed, next, t.runs, strengths(next)).homes < families(t)) fail("Các gia đình đang ở hết nhà. Dựng thêm nhà rồi mới dỡ.");
  const cap = storeCap(t, 1);
  for (const at of cells) {
    if (t.brews.some((x) => x.cell === at)) setBrew(t, at, -1);
    const cell = t.cells[at]!, b = BUILDINGS.get(cellId(cell))!;
    for (let k = 1; k <= cellLevel(cell); k++) { const c = costOf(b, k); gain(t, 1, c.wood * R.REFUND_PCT, cap); gain(t, 2, c.stone * R.REFUND_PCT, cap); }
    addCard(t, b.id, cellGrade(cell)); t.runs[at] = 0; t.keepers[at] = 0; t.halls = t.halls.filter((_, k, l) => (k % 2 ? l[k - 1] : l[k]) !== at);
  }
  t.cells = next;
}
function cancel(t: Clan, cell: number): void {
  const at = t.queue.findIndex((q) => q.cell === cell); if (at < 0) fail("Ô này không có việc đang chờ.");
  const q = t.queue[at]!, c = costOf(BUILDINGS.get(q.id)!, q.level);
  if (q.left >= 0) { const cap = storeCap(t, 1); gain(t, 1, c.wood * R.CENT, cap); gain(t, 2, c.stone * R.CENT, cap); }
  if (q.level === 1) addCard(t, q.id, q.grade);
  t.queue.splice(at, 1);
}
/** Ghép thẻ thừa: 3 thẻ cùng phẩm đổi 1 thẻ cùng phẩm, tự chọn loại. */
function fuse(t: Clan, cards: { id: number; grade: number; count: number }[], want: number): void {
  const b = BUILDINGS.get(want) ?? fail("Không có công trình này."), grade = cards[0]?.grade ?? 0, use = new Map<number, number>();
  for (const c of cards) { if (c.grade !== grade) fail("Các thẻ phải cùng phẩm."); const key = c.id * 8 + c.grade; use.set(key, (use.get(key) ?? 0) + c.count); }
  if ([...use.values()].reduce((a, n) => a + n, 0) !== R.FUSE_CARDS) fail(`Cần đúng ${R.FUSE_CARDS} thẻ.`);
  for (const [key, n] of use) if ((t.cards.get(key) ?? 0) < n) fail("Trong kho không đủ thẻ.");
  if (!allowed(t, b)) fail(`Chưa đổi được ${b.name} ở cấp này.`);
  for (const [key, n] of use) addCard(t, key >> 3, key & 7, -n);
  addCard(t, want, grade);
}
function setJobs(t: Clan, jobs: Jobs | null): void {
  if (jobs && jobs.farm + jobs.gather + jobs.build + jobs.guard !== 100) fail("Tổng tỉ lệ nghề phải bằng 100%.");
  t.jobs = jobs ? { farm: jobs.farm, gather: jobs.gather, build: jobs.build, guard: jobs.guard } : undefined;
}
function choosePaths(_t: Clan, _paths: number[]): void {
  fail("Bộ lạc không cần chọn hệ tu nữa. Chọn hệ cho từng người trong hồ sơ của họ.");
}
/** Chỉ đường, hoặc tán công đổi hệ: về Luyện Khí tầng 1, nghỉ một năm. */
function setWay(t: Clan, p: Person, way: number): void {
  if (!p.roots) fail("Người này không có linh căn nên không tu được.");
  if (ageOf(p, t.year) < R.WAY_FROM) fail(`Từ ${R.WAY_FROM} tuổi mới chọn hệ được.`);
  if (!sumOf(t).open[way]) fail(`Bộ lạc chưa có chỗ tu hệ ${PATHS[way]} đang hoạt động.`);
  if (p.way === way) fail("Người này đang tu hệ đó rồi.");
  if (p.realm > 0 && p.way >= 0) { p.realm = 1; p.layer = 1; p.exp = 0; p.fails = 0; p.rest = 1; }
  p.way = way; setFlag(p, FLAG.HOLD, false);
}
function seclude(t: Clan, p: Person, on: boolean): void {
  if (!on) { t.secluded = t.secluded.filter((id) => id !== p.id); return; }
  if (t.secluded.includes(p.id)) return;
  if (seatOfId(t, p.id) >= 0) fail("Người này đang tu trong một công trình. Cho ra trước.");
  if (isAway(t, p.id)) fail("Người này đang đi xa.");
  if (p.realm < 1 || p.way < 0) fail("Người này chưa bước vào con đường tu luyện.");
  if (writing(t, p.id)) fail("Người này đang viết sách. Cho dừng viết trước.");
  if (isMaxed(p) && p.realm >= realmCap(p)) fail("Người này không lên cao hơn được nữa.");
  if (t.secluded.length >= R.SECLUSION_SLOTS) fail("Chỗ bế quan đang có người. Cho người đó ra trước.");
  t.secluded = [...t.secluded, p.id]; t.keepers = t.keepers.map((id) => id === p.id ? 0 : id);
}
function pinOne(t: Clan, p: Person, on: boolean): void {
  if (on && !has(p, FLAG.PINNED) && pinned(t) >= R.PINS[t.tier]!) fail(`Cấp này ghim được ${R.PINS[t.tier]} người.`);
  setFlag(p, FLAG.PINNED, on);
}
function marry(t: Clan, a: number, b: number): void {
  const x = who(t, a), y = who(t, b), why = canWed(t, x, y); if (why) fail(why);
  wed(t, actionRng(t), x, y, bonusOf(t, sumOf(t), "sinh", t.people.length));
}
function breakNow(t: Clan, p: Person, log: YearLog): BreakResult {
  if (!isMaxed(p)) fail("Chưa đầy tầng 10 nên chưa đột phá được.");
  if (p.rest > 0) fail(`Đang nghỉ, còn ${p.rest} năm nữa mới thử lại được.`);
  if (p.hurt) fail(`Máu mới còn ${100 - p.hurt}%, chờ hồi đầy rồi hãy đột phá.`);
  if (p.realm >= realmCap(p)) fail("Người này không lên cao hơn được nữa.");
  const r = tryBreak(actionRng(t), p, placeBonus(sumOf(t), "breaks", p.way, peopleByWay(t)));
  report(t, p, r, log); if (r === "death") remove(t, new Set([p.id]), byId(t), log);
  return r;
}
function useSpeed(t: Clan, p: Person, years: number, count: number, log: YearLog): void {
  const kind = (R.SPEED_YEARS as readonly number[]).indexOf(years);
  if (kind < 0 || t.speed[kind]! < count) fail("Không đủ thẻ tăng tốc.");
  if (p.realm < 1 || p.way < 0 || !sumOf(t).open[p.way]) fail("Người này chưa tu được nên thẻ không có tác dụng.");
  if (p.realm >= R.EXP_UNIT.length || (isMaxed(p) && (p.realm >= realmCap(p) || has(p, FLAG.MANUAL)) && !p.rest)) fail("Người này đang ở đỉnh, tua thêm không có ích.");
  if (writing(t, p.id)) fail("Người này đang viết sách. Cho dừng viết trước.");
  if (yearsLeft(t, p) <= years * count) fail("Tua chừng đó năm thì người này chết già. Dùng ít thẻ hơn.");
  t.speed[kind] = t.speed[kind]! - count; speedUp(t, p, years * count, sumOf(t), log);
}
function useTrait(t: Clan, p: Person, trait: number): void {
  const at = t.traitCards.indexOf(trait); if (at < 0) fail("Không có thẻ thể chất này.");
  if (p.traits.some((x) => x >> 1 === trait)) fail(`Người này đã có ${TRAITS.get(trait)!.name}.`);
  t.traitCards.splice(at, 1); p.traits.push(trait * 2 + 1);
}

/** Ghi vào báo cáo những nhân vật vừa quay hoặc triệu hồi được. */
function heroes(t: Clan, prizes: readonly (readonly Prize[])[], log: YearLog): void {
  for (const list of prizes) for (const x of list) if (x.kind === "hero") { const p = person(t, x.id); if (p) log.events.push({ kind: "summon", who: p, n: x.grade }); }
}
/** Sự kiện sinh ra ngay lúc bấm được ghi vào `log`, để cộng vào báo cáo như chuyện trong năm. */
export function act(t: Clan, a: ClanAction, log: YearLog): ActionResult {
  switch (a.type) {
    case "place": place(t, a.id, a.grade, a.cells, log, a.facing); return {};
    case "upgrade": upgrade(t, a.cells); return {};
    case "rotate": {
      inside(t, a.cell);
      const b = buildingAt(t, a.cell), old = t.cells[a.cell]!;
      t.cells = t.cells.slice();
      t.cells[a.cell] = pack(b.id, cellGrade(old), cellLevel(old), cellFacing(old) + 1);
      return {};
    }
    case "move": move(t, a.from, a.to); return {};
    case "demolish": demolish(t, a.cells); return {};
    case "cancel": cancel(t, a.cell); return {};
    case "reorder": { const at = t.queue.findIndex((q) => q.cell === a.cell); if (at < 0) fail("Ô này không có việc đang chờ."); const [q] = t.queue.splice(at, 1); t.queue.splice(Math.min(a.to, t.queue.length), 0, q!); return {}; }
    case "keeper": {
      inside(t, a.cell); if (isHome(buildingAt(t, a.cell))) fail("Nhà ở không cần người quản lý.");
      if (a.id) { const p = who(t, a.id); if (!canKeep(t, p)) fail("Người này còn nhỏ, đã già, hoặc đang bế quan."); if (!p.realm && FURNACES.has(cellId(t.cells[a.cell]!))) fail("Đan sư phải là người đã bước vào tu luyện."); t.keepers = t.keepers.map((id) => id === a.id ? 0 : id); }
      t.keepers[a.cell] = a.id; return {};
    }
    case "fuse": fuse(t, a.cards, a.want); return {};
    case "jobs": setJobs(t, a.jobs); return {};
    case "settings": t.doors = a.doors ?? t.doors; t.autoStone = a.autoStone ?? t.autoStone; t.autoRice = a.autoRice ?? t.autoRice; return {};
    case "paths": choosePaths(t, a.paths); return {};
    case "way": setWay(t, who(t, a.id), a.way); return {};
    case "hold": setFlag(who(t, a.id), FLAG.HOLD, a.on); return {};
    case "trial": {
      const p = who(t, a.id);
      if (!p.roots || ageOf(p, t.year) < R.WAY_FROM) fail(`Chỉ người có linh căn, từ ${R.WAY_FROM} tuổi mới tu thử được.`);
      if (p.known & KNOWN.PATH) fail("Đã biết người này hợp hệ nào."); if (tried(p, a.way)) fail("Đã tu thử hệ này rồi."); if (p.rest) fail("Người này đang nghỉ.");
      if (!sumOf(t).open[a.way]) fail(`Bộ lạc chưa có chỗ tu hệ ${PATHS[a.way]} đang hoạt động.`);
      return { match: trial(p, a.way) };
    }
    case "seclude": seclude(t, who(t, a.id), a.on); return {};
    case "sit": if (a.on && isAway(t, a.id)) fail("Người này đang đi xa."); inside(t, a.cell); sit(t, a.cell, who(t, a.id), a.on); return {};
    case "ask": answerAsk(t, a.id, a.accept, a.guard); return {};
    case "mission": takeMission(t, a.slot, a.id, a.guard); return {};
    case "break": return { broke: breakNow(t, who(t, a.id), log) };
    case "manual": setFlag(who(t, a.id), FLAG.MANUAL, a.on); return {};
    case "pin": pinOne(t, who(t, a.id), a.on); return {};
    case "wed": marry(t, a.a, a.b); return {};
    case "proposal": {
      const at = t.proposals.findIndex(([x, y]) => x === a.a && y === a.b); if (at < 0) fail("Lời xin cưới này không còn nữa.");
      if (a.accept) marry(t, a.a, a.b); else t.proposals.splice(at, 1); return {};
    }
    case "dismiss": { const p = who(t, a.id); if (!p.hero) fail("Chỉ cho nhân vật quay ra rời đi được."); if (p.spouse) fail("Người này đã có gia đình ở đây."); remove(t, new Set([p.id]), byId(t)); return {}; }
    case "festival": {
      if (t.stage < (MILESTONES[t.extra.event] ?? Infinity)) fail("Chưa đạt mốc sự kiện.");
      t.extra.event++; t.extra.items[2]!++; return {};
    }
    case "expand": extend(t,a.x,a.y); return {};
    case "plot": plot(t,a.cell,a.mode); return {};
    case "processHerb": {
      const amount = YIELDS[a.herb];
      if (!amount || !t.extra.items[a.herb+7]) throw new GameError("Không có dược liệu.");
      const sum = sumOf(t);
      if (amount.some((n,i)=>n && t.goods[14+i]! + n*R.CENT > storeCap(t,14+i,sum))) fail("Kho thuốc đã đầy.");
      t.extra.items[a.herb+7]!--;
      amount.forEach((n,i)=>gain(t,14+i,n*R.CENT,storeCap(t,14+i,sum))); return {};
    }
    case "summon": { const prizes = summon(t, a); heroes(t, prizes, log); return { prizes }; }
    case "chest": {
      if (a.tier < 1 || a.tier > 3 || !t.extra.items[a.tier-1]) fail("Thiếu chìa khóa.");
      t.extra.items[a.tier-1]!--;
      return {sectors:[spin(t,a.tier,weighted(actionRng(t),R.WHEEL_PERMILLE[a.tier]!))]};
    }
    case "pull": {
      const free = Math.min(t.freePulls, a.times), cost = (a.times - free) * R.PULL_GOLD; if (t.gold < cost) fail(`Chưa đủ vàng: cần ${cost}, đang có ${t.gold}.`);
      t.freePulls -= free; t.gold -= cost; const prizes = Array.from({ length: a.times }, () => pull(t));
      heroes(t, prizes, log); return { prizes };
    }
    case "homeChest": if (!t.homeChests) fail("Chưa có rương dân sinh."); return { prizes: [openHomeChest(t)] };
    case "tradeChest": if (!t.tradeChests) fail("Chưa có rương nghề."); if (!GOODS[a.good]) fail("Chọn một món hàng."); return { prizes: [openTradeChest(t, a.good)] };
    case "speed": useSpeed(t, who(t, a.id), a.years, a.count, log); return {};
    case "relic": changeRelic(t, who(t, a.id), a); return {};
    case "gear": changeGear(t, who(t, a.id), a); return {};
    case "trait": useTrait(t, who(t, a.id), a.trait); return {};
    case "buyGold": {
      const left = R.GOLD_PER_DAY - t.goldBought; if (a.count > left) fail(`Hôm nay chỉ mua được thêm ${left} vàng.`);
      spend(t, a.count * R.SILVER_PER_GOLD[t.tier]! * R.CENT); t.goldBought += a.count; t.gold += a.count; return {};
    }
    case "buyStone": spend(t, a.count * GOODS[SPIRIT_STONE]!.price * R.CENT); t.goods[SPIRIT_STONE] = t.goods[SPIRIT_STONE]! + a.count * R.CENT; return {};
    case "buy": {
      const g = GOODS[a.good] ?? fail("Không có món hàng này."); if (t.goods[a.good]! + a.count * R.CENT > storeCap(t, a.good)) fail("Kho không đủ chỗ.");
      spend(t, a.count * g.price * R.STORE_BUY_PCT); t.goods[a.good] = t.goods[a.good]! + a.count * R.CENT; return {};
    }
    case "sell": {
      const g = GOODS[a.good] ?? fail("Không có món hàng này."); if (t.goods[a.good]! < a.count * R.CENT) fail("Trong kho không đủ hàng.");
      t.goods[a.good] = t.goods[a.good]! - a.count * R.CENT; t.silver += a.count * g.price * R.STORE_SELL_PCT; return {};
    }
    case "art": chooseArt(t, who(t, a.id), a.kind, a.art); return {};
    case "write": setWriting(t, who(t, a.id), a.grade); return {};
    case "teach": teach(t, who(t, a.id), a.art); return {};
    case "brew": inside(t, a.cell); setBrew(t, a.cell, a.pill); return {};
    case "pill": return { used: takePills(t, who(t, a.id), a.pill, a.count) };
    case "fight": { const r = runStage(t, a.stage, a.team, a.retreat, log); return { battle: r.battle, prizes: [r.prizes] }; }
    case "daily": {
      const q = dailyQuests(t)[a.index] ?? fail("Không có nhiệm vụ này."); if (q.claimed) fail("Đã nhận thưởng rồi."); if (!q.done) fail("Chưa xong nhiệm vụ.");
      t.dailyClaimed |= 1 << a.index; t.gold += R.DAILY_GOLD; return {};
    }
    case "quest": {
      const q = quests(t)[a.index] ?? fail("Không có nhiệm vụ này."); if (q.claimed) fail("Đã nhận thưởng rồi."); if (!q.done) fail("Chưa xong nhiệm vụ.");
      t.questClaimed |= 1 << a.index; t.gold += q.reward.gold ?? 0; t.freePulls += q.reward.pulls ?? 0;
      if (q.reward.cards) { for (const id of q.reward.cards) addCard(t, id); return { prizes: [q.reward.cards.map((id) => ({ kind: "building" as const, id, grade: 0 }))] }; }
      if (q.reward.hero === undefined) return {};
      const p = addHero(t, actionRng(t), q.reward.hero); return { prizes: [[{ kind: "hero", id: p.id, grade: q.reward.hero }]] };
    }
  }
}

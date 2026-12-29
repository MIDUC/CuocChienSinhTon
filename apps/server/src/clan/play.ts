/** Phần chơi không đụng DB hay Node: tính bù, dữ liệu màn hình. Điều người chơi chưa biết (hệ hợp, tên thể chất, tư chất chưa đo) không bao giờ có trong dữ liệu trả về. */
import { MAX_CATCHUP_TICKS, TICK_MS } from "@gameque/shared";
import { GameError } from "../game/model.js";
import { ARMS, ARTS, ATTRS, BUILDINGS, FURNACES, GOODS, HERO_GRADES, PATHS, PILLS, REALMS, ROOTS, SPIRIT_STONE, TIER_NAMES, TRAITS, VOCATIONS, isHome } from "./catalog.js";
import { alchemistOf, brewChance, brewSlots, cannotTake, lacking } from "./alchemy.js";
import { canWrite, cannotTeach, heartExp, learned, writable, writeSpeed } from "./books.js";
import { armoury, cannotFight, muster, seatOf, shownFighter, soldiers } from "./army.js";
import { act, type ActionResult, type ClanAction } from "./actions.js";
import { EVENTS, families, foodNeed, handsOf, lodgers, nextTier, pathsLeft, person, raidPct, stepYear, storeCap, sumOf, type Clan, type YearLog } from "./clan.js";
import { breakChance, peopleByWay, placeBonus, realmCap, speedBonus, signsOf, tried, yearExp } from "./cultivate.js";
import { activeArt, grown, layerStats, powerParts, skillLevel, skillOf } from "./fighters.js";
import { pinned } from "./gacha.js";
import { cellId, parcelAt, parcelOf } from "./land.js";
import { FLAG, KNOWN, ROOT_KINDS, ageOf, expNeed, has, heavy, isMaxed, lifeOf, nameOf, realmText, rootKind, suits, type Person } from "./people.js";
import { dailyQuests, quests } from "./quests.js";
import { eventText, record, startReport, type Report } from "./report.js";
import { STAGES } from "./stages.js";
import * as R from "./rules.js";
import { hallBonus, isClosed, seatOfId } from "./hall.js";
import { cannotGo, elderOf, kidCultivates, missionOf, tripOf, tripRisk } from "./trip.js";
import { giftText } from "./report.js";
import { kidExp } from "./cultivate.js";
const nm2 = (t: Clan, p: Person) => nameOf(t.seed, p.id, p.sex, p.surname);
/** Câu ngắn người này đang đi đâu, null là ở nhà. */
function awayText(t: Clan, p: Person): string | null {
  const x = tripOf(t, p.id); if (!x) return null;
  const what = x.kind ? `nhiệm vụ ${missionOf(x.job).name.toLowerCase()}` : "lịch luyện", g = x.guard ? person(t, x.guard) : undefined, o = person(t, x.id);
  return x.id === p.id ? `Đang ${what}${g ? `, hộ đạo ${nm2(t, g)}` : ""}, còn ${x.left} năm` : `Hộ đạo cho ${o ? nm2(t, o) : "người khác"} (${what}), còn ${x.left} năm`;
}

export const YEAR_MS = R.TICKS_PER_YEAR * TICK_MS;
export const MAX_CATCHUP_YEARS = Math.floor(MAX_CATCHUP_TICKS / R.TICKS_PER_YEAR);
export interface StoredClan { name: string; clan: Clan; report: Report; lastYearAt: number; version: number }

const blankLog = (): YearLog => ({ births: 0, deaths: 0, starved: 0, settlers: 0, weddings: 0, built: 0, fed: 100, pills: 0, burst: 0, events: [] });
export function runYears(s: StoredClan, years: number): void { for (let k = 0; k < years; k++) record(s.report, s.clan, stepYear(s.clan)); }
/** Tính những năm đã trôi; vắng quá 7 ngày thật thì phần dư bị bỏ. Trả về số năm vừa tính. */
export function catchUp(s: StoredClan, now: number): number {
  const passed = Math.max(0, Math.floor((now - s.lastYearAt) / YEAR_MS)), years = Math.min(passed, MAX_CATCHUP_YEARS);
  runYears(s, years); s.lastYearAt += passed * YEAR_MS;
  return years;
}
export function perform(s: StoredClan, a: ClanAction): ActionResult {
  const log = blankLog(), out = act(s.clan, a, log);
  record(s.report, s.clan, log, 0);
  return out;
}
/** Chỉ xóa báo cáo khi người chơi đã xem tới đúng năm mới nhất. */
export function markSeen(s: StoredClan, year: number): boolean { if (year !== s.clan.year) return false; s.report = startReport(s.clan); return true; }

// ── Người ──
const know = (p: Person, bit: number) => (p.known & bit) !== 0;
export function personRow(t: Clan, p: Person) {
  // Linh căn, tư chất và thể chất hiện luôn, không cần đo (Duc chốt 25/12).
  const seen = p.roots > 0, keeps = t.keepers.indexOf(p.id);
  return {
    id: p.id, name: nameOf(t.seed, p.id, p.sex, p.surname), sex: p.sex, age: ageOf(p, t.year), hero: p.hero ? HERO_GRADES[p.hero - 1]! : null,
    rooted: p.roots > 0, root: seen ? ROOT_KINDS[rootKind(p.roots)]! : null, apt: seen ? p.apt : null,
    realm: p.realm, realmText: realmText(p), way: p.way, pathKnown: p.roots > 0, pinned: has(p, FLAG.PINNED), secluded: isClosed(t, p.id), hall: seatOfId(t, p.id), away: awayText(t, p), rest: p.rest, keeps: keeps < 0 ? null : keeps,
    hurt: p.hurt, writes: t.writings.find((x) => x.id === p.id)?.grade ?? 0, soldier: has(p, FLAG.SOLDIER) ? ARMS[p.arm]! : null, drill: p.drill,
  };
}
const card = (id: number) => { const x = TRAITS.get(id)!; return { id, name: x.name, path: x.path, kind: x.kind, holy: !!x.holy, note: x.note }; };
export function personView(t: Clan, id: number) {
  const p = person(t, id); if (!p) throw new GameError("Không tìm thấy người này trong bộ lạc.", 404);
  const row = personRow(t, p), seen = row.root !== null, sum = sumOf(t), ways = peopleByWay(t), closed = row.secluded, m = muster(t), books = learned(p);
  const link = (x: number) => { const o = x ? person(t, x) : undefined; return o ? { id: o.id, name: nameOf(t.seed, o.id, o.sex, o.surname) } : null; };
  const kid = kidCultivates(t, p), elder = p.roots && p.way < 0 && row.age < R.WAY_AUTO ? elderOf(t, p) : undefined;
  const active = p.roots > 0 && p.realm < R.EXP_UNIT.length && (p.way >= 0 ? p.realm > 0 || row.age >= R.WAY_FROM : kid), sure = active && row.pathKnown;
  return {
    ...row, essence: t.essence, relics: t.relics.slice(), owners: t.owners.map(link), gear: t.gear.slice(), worn: t.worn.get(id)?.slice() ?? [], power: seatOf(t, p, m).power, stats: (() => { const f = shownFighter(t, p, m), parts = powerParts(f), up = layerStats(p.attrs[0]!, p.way < 0 ? 0 : p.realm, p.layer); return { hp: f.hp, hpNow: Math.floor((f.hp * (100 - p.hurt)) / 100), atk: f.atk, def: f.def, eva: f.eva, acc: f.acc, haste: f.haste, parts, up: { hp: up[0], atk: up[1], def: up[2] } }; })(), attrs: grown(p.attrs, p.way, p.way < 0 ? 0 : p.realm, p.layer).map((value, k) => ({ name: ATTRS[k]!, value })),
    /** Công pháp đã học. on: tâm pháp, bộ pháp đang vận; points là điểm thuần thục của chiêu. */
    arts: books.map((a) => { const points = skillOf(p.skills, a.id); return { id: a.id, on: a.kind === 0 || a.kind === 2 ? activeArt(books, a.kind, a.kind ? p.feet : p.heart) === a : null, points, level: skillLevel(points) }; }),
    /** Cuốn đã được truyền nhưng chưa đủ cảnh giới để tu. */
    waiting: p.arts.filter((id) => !books.some((a) => a.id === id)),
    /** Cuốn trong túi truyền được cho người này. */
    teachable: [...new Set(t.books)].filter((id) => !cannotTeach(p, ARTS.get(id)!)),
    /** Viết sách: các phẩm viết được, hoặc số năm còn lại. */
    canWrite: canWrite(p) ? R.WRITE_YEARS.map((_, g) => g).filter((g) => g && g <= p.realm && writable(p.way, g).length > 0) : [], writeYears: Math.ceil((t.writings.find((x) => x.id === p.id)?.left ?? 0) / writeSpeed(t)),
    vocations: VOCATIONS.map((name, k) => ({ name, value: p.voc[k]! })),
    spouse: link(p.spouse), father: link(p.anc[0]!), mother: link(p.anc[1]!), children: t.people.filter((c) => c.anc[0] === p.id || c.anc[1] === p.id).map((c) => link(c.id)!), housed: p.family > 0,
    /** Trẻ có linh căn chưa tu được vì chưa có trưởng bối, hoặc chưa đủ tuổi. */
    kidNote: p.roots && p.way < 0 && row.age < R.WAY_AUTO && !kid ? (row.age < R.KID_TU_FROM ? `Từ ${R.KID_TU_FROM} tuổi tu được nếu có trưởng bối hỗ trợ.` : `Chưa có trưởng bối hỗ trợ (cha mẹ, ông bà đã tu, hoặc trưởng lão từ ${REALMS[R.ELDER_KID_REALM]}) nên chưa tu được.`) : null,
    /** Vì sao chưa ra ngoài được; null là đi được. */
    cannotGo: cannotGo(t, p) ?? null,
    roots: seen ? ROOTS.filter((_, k) => p.roots & (1 << k)) : null,
    // Dấu hiệu là câu tả gián tiếp, chưa phải tên thể chất. Thẻ người chơi tự ban thì đương nhiên biết.
    signs: p.roots && row.age >= R.SIGN_FROM && !row.pathKnown ? signsOf(p) : [], traitCount: seen ? p.traits.length : null,
    traits: p.traits.filter((x) => row.pathKnown || x & 1).map((x) => ({ ...card(x >> 1), given: (x & 1) === 1 })),
    suits: row.pathKnown ? PATHS.map((_, k) => k).filter((k) => suits(p, k)) : null, tried: PATHS.map((_, k) => k).filter((k) => tried(p, k)), hold: has(p, FLAG.HOLD), manual: has(p, FLAG.MANUAL),
    cultivation: active ? { layer: p.layer, exp: p.exp, need: expNeed(p), ready: isMaxed(p), canRise: p.realm < realmCap(p), fails: p.fails, /** % chết nếu đột phá hỏng. */ deathPct: p.realm >= R.TRIBULATION_FROM && !has(p, FLAG.SUMMONED) ? R.TRIBULATION_DEATH_PCT : 0,
      // Tốc độ và tỉ lệ sẽ lộ ra có đúng hệ hay không nên chỉ báo khi đã biết hệ hợp.
      /** Trẻ chưa chọn hệ: đang tu nhờ trưởng bối, chậm hơn và chưa đột phá được. */
      kid: kid ? { elder: link(elder!.id)!, pct: R.KID_EXP_PCT } : null,
      perYear: kid ? kidExp(p) : sure ? yearExp(p, { speed: hallBonus(t, p), closed, stonePct: t.secluded.includes(p.id) ? R.STONE_PCT : 0, art: heartExp(p) }) : null, chance: sure && p.realm > 0 ? breakChance(p, placeBonus(sum, "breaks", p.way, ways)) : null } : null,
    /** Đan trong kho uống được ngay, và số Phá Cảnh Đan đã uống sẵn. */
    pills: PILLS.flatMap((x, k) => t.pills[k] && !cannotTake(p, x) ? [k] : []), aid: p.aid,
    // Tuổi thọ còn lại chỉ là ước chừng: người ghim thì biết còn khoảng mấy chục năm.
    lifeLeft: !p.realm ? null : lifeOf(p) >= R.IMMORTAL ? "Không chết già" : `Khoảng ${Math.max(10, Math.round((lifeOf(p) - row.age) / 10) * 10)} năm`,
  };
}
export const PEOPLE_FILTERS = ["all", "pinned", "rooted", "cultivators", "adults", "children", "single", "free", "fighters", "soldiers"] as const;
export const PEOPLE_SORTS = ["id", "realm", "apt", "age", "voc", "power"] as const;
export interface PeopleQuery { filter: (typeof PEOPLE_FILTERS)[number]; sort: (typeof PEOPLE_SORTS)[number]; voc: number; page: number; /** Xếp nhỏ đến lớn; mặc định lớn đến nhỏ. */ asc?: boolean; /** Chỉ những người truyền được cuốn công pháp này. */ art?: number }
export const PAGE = 50;
export function peopleView(t: Clan, q: PeopleQuery) {
  const m = muster(t), keepers = new Set(t.keepers), adult = (p: Person) => ageOf(p, t.year) >= R.WORK_FROM;
  const ok: Record<PeopleQuery["filter"], (p: Person) => boolean> = {
    all: () => true, pinned: (p) => has(p, FLAG.PINNED), rooted: (p) => p.roots > 0, cultivators: (p) => p.realm > 0, adults: adult, children: (p) => !adult(p),
    single: (p) => !p.spouse && ageOf(p, t.year) >= R.WED_FROM, free: (p) => adult(p) && !keepers.has(p.id) && !isClosed(t, p.id),
    fighters: (p) => !cannotFight(t, p), soldiers: (p) => has(p, FLAG.SOLDIER),
  };
  // Người chưa đo thì xếp như chưa rõ, để thứ tự không làm lộ tư chất.
  const key: Record<PeopleQuery["sort"], (p: Person) => number> = {
    id: (p) => -p.id, realm: (p) => p.realm * 100 + p.layer, apt: (p) => p.roots ? p.apt : -1, age: (p) => ageOf(p, t.year), voc: (p) => p.voc[q.voc]!, power: (p) => seatOf(t, p, m).power,
  };
  const book = q.art ? ARTS.get(q.art) : undefined;
  const list = t.people.filter((p) => ok[q.filter](p) && (!book || !cannotTeach(p, book))).map((p) => ({ p, n: key[q.sort](p) })).sort((a, b) => (q.asc ? a.n - b.n : b.n - a.n) || a.p.id - b.p.id).map((x) => x.p);
  return { total: list.length, page: q.page, pages: Math.max(1, Math.ceil(list.length / PAGE)), people: list.slice(q.page * PAGE, (q.page + 1) * PAGE).map((p) => ({ ...personRow(t, p), voc: p.voc, ...seatOf(t, p, m) })) };
}

// ── Màn hình chính ──
const furnaces = (t: Clan): number[] => t.cells.flatMap((c, at) => c && FURNACES.has(cellId(c)) ? [at] : []);
const units = (n: number) => Math.floor(n / R.CENT);
/** Những việc đang chờ người chơi, việc gấp trước. Mã để màn hình biết mở chỗ nào. */
function todo(t: Clan) {
  const out: { code: string; text: string; id?: number }[] = [], sum = sumOf(t), next = nextTier(t), add = (code: string, text: string, id?: number) => { out.push(id === undefined ? { code, text } : { code, text, id }); };
  const nm = (p: Person) => nameOf(t.seed, p.id, p.sex, p.surname);
  if (t.goods[0]! < foodNeed(t)) add("food", "Lương thực không đủ ăn một năm. Đặt thêm ruộng.");
  for (const id of t.asks) add("ask", `${nm(person(t, id)!)} xin ra ngoài lịch luyện.`, id);
  for (const [a, b] of t.proposals) add("proposal", `${nm(person(t, a)!)} và ${nm(person(t, b)!)} xin cưới.`, a);
  for (const p of t.people) if (has(p, FLAG.MANUAL) && isMaxed(p) && !p.rest && !p.hurt && p.realm < realmCap(p)) add("break", `${nm(p)} đã tới bình cảnh, chờ bạn cho đột phá.`, p.id);
  if (sum.homes <= families(t) && !t.queue.some((q) => isHome(BUILDINGS.get(q.id)!))) add("homes", "Hết nhà trống nên chưa ai cưới được.");
  if (!t.queue.length && t.cards.size) add("build", "Có thẻ trong kho. Đủ vật liệu là đặt được ngay.");
  if (t.homeChests || t.tradeChests) add("chest", `Có ${t.homeChests + t.tradeChests} rương chưa mở.`);
  if (t.freePulls) add("pull", `Còn ${t.freePulls} lượt quay miễn phí.`);
  if (!t.secluded.length && t.people.some((p) => p.realm > 0 && p.way >= 0)) add("seclude", "Chỗ bế quan đang trống.");
  const idle = furnaces(t).filter((at) => !t.brews.some((b) => b.cell === at));
  if (idle.length && t.brews.length < brewSlots(t)) add("brew", "Có lò đan chưa luyện gì. Chọn loại đan để luyện.");
  if (t.brews.some((b) => !alchemistOf(t, b.cell))) add("brew", "Lò đan thiếu đan sư. Cần một người đã tu luyện, không bế quan.");
  else if (t.brews.some((b) => b.left < 0 && lacking(t, PILLS[b.pill]!).length)) add("brew", "Lò đan thiếu nguyên liệu.");
  const eater = t.people.find((p) => t.secluded.includes(p.id) && PILLS.some((x, k) => x.kind === "exp" && t.pills[k]! > 0 && x.realm === p.realm && !cannotTake(p, x)));
  if (eater) add("pill", `Có đan kinh nghiệm hợp với ${nm(eater)}.`, eater.id);
  if ([...quests(t), ...dailyQuests(t)].some((q) => q.done && !q.claimed)) add("reward", "Có thưởng nhiệm vụ chưa nhận.");
  if (next && !next.trial && next.pop >= next.popNeed && next.have >= next.need) add("stage", `Thắng ải thăng cấp để lên ${TIER_NAMES[t.tier + 1]}.`);
  else if (t.stage === 0) add("stage", "Cử một đội đi đánh ải đầu tiên.");
  if (next && next.pop >= next.popNeed && next.have < next.need) add("realm", `Đủ dân lên ${TIER_NAMES[t.tier + 1]}, còn thiếu ${next.need - next.have} người ${REALMS[next.realm]}.`);
  return out;
}
export function clanView(s: StoredClan, now: number) {
  const t = s.clan, tier = R.TIERS[t.tier]!, sum = sumOf(t), hands = handsOf(t), next = nextTier(t), x = s.report.totals, realms = REALMS.map(() => 0), m = muster(t);
  // Bản đồ vẽ đúng người có pháp thân, tối đa sáu người mỗi bậc: Nguyên Anh rồi Hóa Thần.
  const masters: { id: number; sex: number; age: number; way: number }[][] = [[], []];
  let children = 0, rooted = 0;
  for (const p of t.people) {
    realms[p.realm]!++;
    const sample = masters[p.realm - 4];
    if (sample && sample.length < 6) sample.push({ id: p.id, sex: p.sex, age: ageOf(p, t.year), way: p.way });
    if (ageOf(p, t.year) < R.WORK_FROM) children++;
    if (p.roots) rooted++;
  }
  const parcels = Array.from({ length: Math.ceil(t.cells.length / R.PARCEL_CELLS) }, (_, n) => ({ at: parcelAt(n), ...parcelOf(t.seed, n), terrain: parcelOf(t.seed,n).terrain.slice() }));
  const original=t.cells.length-t.extra.lots.length*25;
  for(let at=original;at<t.cells.length;at++){
    if(!t.extra.lots[Math.floor((at-original)/25)]![2]){
      const p=parcels[Math.floor(at/100)]!;p.terrain[at%100]=0;p.veins=p.veins.filter(i=>i!==at%100);
    }
  }
  const last=parcels.at(-1)!;
  if(t.cells.length%100)last.terrain.length=t.cells.length%100;
  for (const at of t.extra.cleared) parcels[Math.floor(at / R.PARCEL_CELLS)]!.terrain[at % R.PARCEL_CELLS] = 0;
  return {
    name: s.name, version: s.version, year: t.year, now, nextYearAt: s.lastYearAt + YEAR_MS,
    tier: { index: t.tier, name: TIER_NAMES[t.tier]!, cap: tier.cap, pins: { used: pinned(t), max: R.PINS[t.tier]! } },
    next: next ? { name: TIER_NAMES[t.tier + 1]!, population: next.popNeed, realm: REALMS[next.realm]!, realmHave: next.have, realmNeed: next.need, wood: next.cost, stone: next.cost, trial: next.trial } : null,
    population: { total: t.people.length, children, rooted, realms, masters, families: families(t), homes: sum.homes, lodgers: lodgers(t) },
    money: { silver: units(t.silver), gold: t.gold, goldPrice: R.SILVER_PER_GOLD[t.tier]!, goldLeftToday: R.GOLD_PER_DAY - t.goldBought },
    goods: t.goods.map((n, k) => ({ have: units(n), cap: units(storeCap(t, k, sum)) })), foodPerYear: units(foodNeed(t)), stoneSilver: GOODS[SPIRIT_STONE]!.price,
    morale: t.morale, hands, autoJobs: !t.jobs, jobs: t.jobs ?? null, raidPct: raidPct(t, hands, sum), settings: { doors: t.doors, autoStone: t.autoStone, autoRice: t.autoRice },
    /** Mỗi ô một số: 0 trống, còn lại là mã × 64 + phẩm × 8 + cấp. runs là % đang chạy. */
    bag: { draws:t.extra.draws.slice(), dry:t.extra.dry.slice(), items: t.extra.items.slice(), event: t.extra.event, stage:t.stage, gear:t.gear.slice(), relics:t.relics.slice(), essence:t.essence },
    land: { lots:t.extra.lots.slice(), plots: Object.fromEntries(t.extra.plots), cleared: t.extra.cleared.length, cells: t.cells, runs: t.runs, keepers: t.keepers, halls: t.halls, parcels },
    queue: t.queue, cards: [...t.cards].map(([key, count]) => ({ id: key >> 3, grade: key & 7, count })), traitCards: t.traitCards.map(card), speedCards: R.SPEED_YEARS.map((years, k) => ({ years, count: t.speed[k]! })),
    paths: { chosen: PATHS.map((_, k) => k), left: pathsLeft(t), open: PATHS.map((_, k) => k).filter((k) => sum.open[k]), slots: sum.slots },
    gacha: { cost: R.PULL_GOLD, items: R.PULL_ITEMS, free: t.freePulls }, chests: { home: t.homeChests, trade: t.tradeChests },
    secluded: t.secluded, seclusionSlots: R.SECLUSION_SLOTS, proposals: t.proposals.map(([a, b]) => ({ a: personRow(t, person(t, a)!), b: personRow(t, person(t, b)!) })),
    pinned: t.people.filter((p) => has(p, FLAG.PINNED)).map((p) => personRow(t, p)),
    /** Ra ngoài: lời xin lịch luyện, người đang đi xa, bảng nhiệm vụ năm nay. */
    travel: {
      asks: t.asks.map((id) => { const p = person(t, id)!, [death, hurt] = tripRisk(0, 0, false); return { ...personRow(t, p), death, hurt }; }),
      trips: t.trips.map((x) => { const p = person(t, x.id)!, g = x.guard ? person(t, x.guard) : undefined; return { kind: x.kind, name: x.kind ? missionOf(x.job).name : "Lịch luyện", left: x.left, who: personRow(t, p), guard: g ? personRow(t, g) : null }; }),
      board: t.board.map((job, slot) => { const m = missionOf(job), [death, hurt] = tripRisk(1, job, false); return { slot, job, name: m.name, need: m.need, needText: REALMS[m.need]!, years: m.years, danger: m.danger, reward: giftText(job), death, hurt }; }),
      rules: { from: R.TRIP_FROM, years: R.TRIP_YEARS, exp: R.TRIP_EXP_PCT, luck: R.TRIP_LUCK_PCT, guardSuccess: R.GUARD_SUCCESS_PCT, guardExp: R.GUARD_EXP_PCT, base: R.MISSION_BASE_PCT, perRealm: R.MISSION_REALM_PCT, perDanger: R.MISSION_DANGER_PCT },
    },
    army: { soldiers: soldiers(t), armoury: armoury(t, sum), hurt: t.people.reduce((n, p) => n + (heavy(p) ? 1 : 0), 0), stage: t.stage, open: STAGES, retreat: t.retreat, books: t.books,
      /** Đội lần trước, bỏ người chưa ra trận được. */
      team: t.team.flatMap((s) => { const p = person(t, s.id)!; return cannotFight(t, p) ? [] : [{ ...personRow(t, p), ...seatOf(t, p, m), row: s.row }]; }) },
    alchemy: {
      slots: brewSlots(t), pills: t.pills,
      /** Loại đan kho đang đủ dược liệu cho một mẻ (Duc 29/12: chỉ hiện những loại này). */
      ready: PILLS.flatMap((x, k) => lacking(t, x).length ? [] : [k]),
      furnaces: furnaces(t).map((cell) => {
        const b = t.brews.find((x) => x.cell === cell), who = alchemistOf(t, cell);
        return { cell, id: cellId(t.cells[cell]!), alchemist: who ? personRow(t, who) : null, chance: who ? brewChance(t, cell, who) : 0, brew: b ? { pill: b.pill, left: b.left } : null, lacking: b && b.left < 0 ? lacking(t, PILLS[b.pill]!).map(([good, count]) => ({ good, count })) : [] };
      }),
    },
    writers: { max: R.WRITERS[t.tier]!, speed: writeSpeed(t), list: t.writings.map((x) => ({ grade: x.grade, years: Math.ceil(x.left / writeSpeed(t)), who: personRow(t, person(t, x.id)!) })) },
    quests: quests(t), daily: dailyQuests(t), todo: todo(t),
    report: x.toYear > x.fromYear || s.report.events.length ? {
      years: x.toYear - x.fromYear, fromYear: x.fromYear, toYear: x.toYear, population: { from: x.fromPop, to: t.people.length }, tier: { from: TIER_NAMES[x.fromTier]!, to: TIER_NAMES[t.tier]! },
      births: x.births, deaths: x.deaths, starved: x.starved, settlers: x.settlers, weddings: x.weddings, built: x.built, pills: x.pills, burst: x.burst, market: units(x.market), hungryYears: x.hungryYears,
      change: { food: units(t.goods[0]!) - units(x.fromFood), wood: units(t.goods[1]!) - units(x.fromWood), stone: units(t.goods[2]!) - units(x.fromStone), silver: units(t.silver) - units(x.fromSilver), gold: t.gold - x.fromGold },
      events: s.report.events.map((e) => ({ year: e.year, kind: EVENTS[e.kind]!, id: e.id || null, text: eventText(t.seed, e) })),
    } : null,
  };
}
export type ClanView = ReturnType<typeof clanView>;

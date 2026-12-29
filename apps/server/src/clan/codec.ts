import { fresh } from "./adventure.js";
import { initialRelics, emptyOwners, RELICS } from "./relic.js";
import { starter, SLOTS } from "./gear.js";
/**
 * Lưu bộ lạc thành một dãy byte: mọi trạng thái là số nguyên, ghi kiểu độ dài thay đổi nên 5.000 dân chỉ tốn vài trăm KB.
 * Đổi cấu trúc thì tăng VERSION và đọc được bản cũ. Không đổi thứ tự các trường đã phát hành.
 */
import { Rng } from "@gameque/shared";
import { ARTS, ATTRS, GOODS, PILLS, VOCATIONS } from "./catalog.js";
import { COUNTERS, type Clan } from "./clan.js";
import { rollAttrs, type Person } from "./people.js";
import { REPORT_FIELDS, type Report } from "./report.js";
import * as R from "./rules.js";

// Bản 6 thêm hướng trong số nguyên của ô. Ô bản 1–5 mặc nhiên có hướng 0.
// Bản 8 thêm kho trang bị và các ô đang mặc.
const VERSION = 17;
/** Trước bản 5 mỗi cảnh giới cần nhiều kinh nghiệm hơn: đổi theo tỉ lệ để người chơi giữ nguyên phần tầng đã tu. */
const OLD_EXP_UNIT = [0, 250, 1500, 6000, 30000];

class Writer {
  private buf = new Uint8Array(1 << 14); private at = 0;
  /** Số nguyên an toàn bất kỳ, âm hay dương. Dùng phép chia vì số có thể vượt 32 bit. */
  int(n: number): void {
    if (!Number.isSafeInteger(n)) throw new Error(`Không lưu được số ${n}`);
    let x = n < 0 ? -n * 2 - 1 : n * 2;
    if (this.at + 10 > this.buf.length) { const next = new Uint8Array(this.buf.length * 2); next.set(this.buf); this.buf = next; }
    while (x >= 128) { this.buf[this.at++] = (x % 128) | 128; x = Math.floor(x / 128); }
    this.buf[this.at++] = x;
  }
  list(a: readonly number[]): void { this.int(a.length); for (const n of a) this.int(n); }
  done(): Uint8Array { return this.buf.slice(0, this.at); }
}
class Reader {
  private at = 0;
  constructor(private readonly buf: Uint8Array) {}
  int(): number {
    let x = 0, k = 1;
    for (;;) { const b = this.buf[this.at++]; if (b === undefined) throw new Error("Dữ liệu bộ lạc bị cụt"); x += (b & 127) * k; if (b < 128) break; k *= 128; }
    return x % 2 ? -(x + 1) / 2 : x / 2;
  }
  list(): number[] { return Array.from({ length: this.int() }, () => this.int()); }
  /** Mảng theo danh sách tĩnh có thể dài thêm ở bản sau. */
  fit(length: number): number[] { const a = this.list(); while (a.length < length) a.push(0); return a; }
}

function writePerson(w: Writer, p: Person, before: number): void {
  w.int(p.id - before); w.int(p.sex + p.hero * 2); w.int(p.born); w.int(p.life);
  // Tổ tiên ghi theo khoảng cách tới mã của mình cho ngắn; 0 là không rõ.
  if (p.anc[0]) { w.int(1); for (const a of p.anc) w.int(a && p.id - a); } else w.int(0);
  for (const n of [p.spouse && p.id - p.spouse, p.family, p.kids, p.kidGoal, p.nextKid && p.nextKid - p.born, p.surname, p.roots, p.apt, ...p.voc, p.gift, p.way, p.flags, p.known]) w.int(n);
  w.list(p.traits);
  for (const n of [...p.attrs, p.drill, p.arm, p.hurt, p.aptUp, p.aid]) w.int(n);
  if (p.roots) { for (const n of [p.realm, p.layer, p.exp, p.rest, p.fails, p.heart, p.feet]) w.int(n); w.list(p.skills); w.list(p.arts); }
}
function readPerson(r: Reader, before: number, version: number, seed: number): Person {
  const id = before + r.int(), kind = r.int(), born = r.int(), life = r.int(), anc = Array<number>(14).fill(0);
  if (r.int()) for (let i = 0; i < 14; i++) { const d = r.int(); anc[i] = d && id - d; }
  const mate = r.int(), family = r.int(), kids = r.int(), kidGoal = r.int(), next = r.int(), surname = r.int(), roots = r.int(), apt = r.int(), voc = VOCATIONS.map(() => r.int());
  const p: Person = { id, sex: kind % 2, hero: Math.floor(kind / 2), born, life, anc, spouse: mate && id - mate, family, kids, kidGoal, nextKid: next && next + born, surname, roots, apt, voc, gift: r.int(), way: r.int(), flags: r.int(), known: r.int(), traits: r.list(), realm: 0, layer: 0, exp: 0, rest: 0, fails: 0, attrs: [], drill: 0, arm: 0, hurt: 0, aptUp: 0, aid: 0, skills: [], heart: 0, feet: 0, arts: [] };
  // Bản 1 chưa có thuộc tính: rút theo seed và mã người nên đọc lại lần nào cũng như nhau.
  if (version < 2) p.attrs = rollAttrs(new Rng((seed ^ Math.imul(id, 0x2c1b3c6d)) >>> 0));
  else { p.attrs = ATTRS.map(() => r.int()); p.drill = r.int(); p.arm = r.int(); p.hurt = r.int(); }
  if (version < 7) p.hurt = Math.min(R.HURT_MAX, p.hurt * 30); // bản cũ lưu số năm dưỡng thương, giờ là % máu đang mất
  if (version >= 3) { p.aptUp = r.int(); p.aid = r.int(); }
  if (roots) { p.realm = r.int(); p.layer = r.int(); p.exp = r.int(); p.rest = r.int(); if (version < 7) p.rest = 0; p.fails = r.int(); if (version < 5) p.exp = Math.floor((p.exp * (R.EXP_UNIT[p.realm] ?? 0)) / (OLD_EXP_UNIT[p.realm] || 1)); if (version >= 4) { p.heart = r.int(); p.feet = r.int(); p.skills = r.list(); } if (version >= 13) p.arts = r.list(); }
  return p;
}

export function encode(t: Clan, report: Report): Uint8Array {
  const w = new Writer();
  for (const n of [VERSION, t.seed, t.year, t.tier, t.nextId, t.nextFamily, t.silver, t.gold, t.morale, Number(t.doors) + Number(t.autoStone) * 2 + Number(t.autoRice) * 4, t.freePulls, t.homeChests, t.tradeChests, t.nonce, t.goldBought, t.dailyClaimed, t.questClaimed]) w.int(n);
  for (const a of [t.cells, t.runs, t.keepers, t.queue.flatMap((q) => [q.cell, q.id, q.grade, q.level, q.left]), [...t.cards].flat(), t.goods, t.paths, t.secluded, t.proposals.flat(), t.jobs ? [t.jobs.farm, t.jobs.gather, t.jobs.build, t.jobs.guard] : [], t.pity, t.speed, t.traitCards, t.dayStart, t.counters]) w.list(a);
  w.list(REPORT_FIELDS.map((k) => report.totals[k])); w.list(report.events.flatMap((e) => [e.year, e.kind, e.id, e.sex, e.surname, e.n]));
  w.int(t.stage); w.int(t.replays); w.int(t.retreat); w.list(t.team.flatMap((s) => [s.id, s.row])); w.list(t.books); w.list(t.pills); w.list(t.brews.flatMap((b) => [b.cell, b.pill, b.left])); w.list(t.writings.flatMap((x) => [x.id, x.grade, x.left])); w.int(t.traded); w.list(t.bought); w.list(t.sold);
  w.list(t.gear); w.int(t.worn.size);
  for (const [id, items] of t.worn) { w.int(id); w.list(items); }
  w.int(t.essence); w.list(t.relics); w.list(t.owners);
  w.list(t.extra.items); w.list(t.extra.cleared); w.list([...t.extra.plots].flat()); w.int(t.extra.event);
  w.list(t.extra.draws); w.list(t.extra.dry); w.list(t.extra.lots.flat());
  w.list(t.halls); // bản 16: chỗ tu trong công trình
  w.list(t.trips.flatMap((x) => [x.id, x.kind, x.job, x.left, x.guard])); w.list(t.asks); w.list(t.board); // bản 17: ra ngoài
  w.int(t.people.length); let before = 0;
  for (const p of t.people) { writePerson(w, p, before); before = p.id; }
  return w.done();
}

const chunk = (a: number[], n: number): number[][] => Array.from({ length: Math.floor(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
export function decode(bytes: Uint8Array): { clan: Clan; report: Report } {
  const r = new Reader(bytes), version = r.int();
  if (version < 1 || version > VERSION) throw new Error(`Chưa đọc được dữ liệu bộ lạc bản ${version}`);
  const seed = r.int(), year = r.int(), tier = r.int(), nextId = r.int(), nextFamily = r.int(), silver = r.int(), gold = r.int(), morale = r.int(), bits = r.int();
  const freePulls = r.int(), homeChests = r.int(), tradeChests = r.int(), nonce = r.int(), goldBought = r.int(), dailyClaimed = r.int(), questClaimed = r.int();
  const cells = r.list(), runs = r.list(), keepers = r.list(), queue = chunk(r.list(), 5).map(([cell, id, grade, level, left]) => ({ cell: cell!, id: id!, grade: grade!, level: level!, left: left! }));
  const cards = new Map(chunk(r.list(), 2) as [number, number][]), goods = r.fit(GOODS.length), paths = r.list(), secluded = r.list(), proposals = chunk(r.list(), 2) as [number, number][], [farm, gather, build, guard] = r.list();
  const pity = r.fit(R.PITY.length), speed = r.fit(R.SPEED_YEARS.length), traitCards = r.list(), dayStart = r.fit(COUNTERS.length), counters = r.fit(COUNTERS.length);
  const totals = r.fit(REPORT_FIELDS.length), events = chunk(r.list(), 6).map(([y, kind, id, sex, surname, n]) => ({ year: y!, kind: kind!, id: id!, sex: sex!, surname: surname!, n: n! }));
  // Bản 1 chưa có ải: coi như đã qua các chương của những cấp đã lên.
  const [stage, replays, retreat] = version < 2 ? [tier * R.STAGES_PER_CHAPTER, 0, R.RETREAT_DEFAULT] : [r.int(), r.int(), r.int()], team = version < 2 ? [] : chunk(r.list(), 2).map(([id, row]) => ({ id: id!, row: row! })), books = version < 2 ? [] : r.list();
  const pills = version < 3 ? PILLS.map(() => 0) : r.fit(PILLS.length), brews = version < 3 ? [] : chunk(r.list(), 3).map(([cell, pill, left]) => ({ cell: cell!, pill: pill!, left: left! }));
  // Bản 4 thêm viết sách và chợ đen.
  const writings = version < 4 ? [] : chunk(r.list(), 3).map(([id, grade, left]) => ({ id: id!, grade: grade!, left: left! })), traded = version < 4 ? 0 : r.int(), bought = version < 4 ? GOODS.map(() => 0) : r.fit(GOODS.length), sold = version < 4 ? GOODS.map(() => 0) : r.fit(GOODS.length);
  const gear = version >= 8 ? r.fit(SLOTS.length * 2) : starter(), worn = new Map<number, number[]>();
  if (version >= 8) for (let n = r.int(); n > 0; n--) worn.set(r.int(), r.fit(SLOTS.length));
  const essence = version >= 9 ? r.int() : 0, relics = version >= 9 ? r.fit(RELICS.length) : initialRelics(), owners = version >= 9 ? r.fit(RELICS.length) : emptyOwners();
  const extra = fresh();
  if (version >= 10) {
    extra.items = r.fit(extra.items.length); extra.cleared = r.list();
    for (const [at, kind] of chunk(r.list(), 2)) extra.plots.set(at!,kind!);
    extra.event = r.int();
    if (version >= 11) { extra.draws=r.fit(2); extra.dry=r.fit(2); }
    if (version>=12) extra.lots=chunk(r.list(),3).map(([x,y,a])=>[x!,y!,a!]);
  }
  const halls = version >= 16 ? r.list() : [];
  const trips = version >= 17 ? chunk(r.list(), 5).map(([id, kind, job, left, guard]) => ({ id: id!, kind: kind!, job: job!, left: left!, guard: guard! })) : [], asks = version >= 17 ? r.list() : [], board = version >= 17 ? r.list() : [];
  const people: Person[] = [], count = r.int(); let before = 0;
  for (let k = 0; k < count; k++) { const p = readPerson(r, before, version, seed); before = p.id; people.push(p); }
  // Bản 14: mỗi lượt quay ra 1 món thay vì 5, lượt miễn phí còn dư nhân 5 (giữ ở bản 15). Bản 14 từng nhân mốc đảm bảo lên 5, bản 15 chia lại.
  // Bản 13: sách thôi là thư viện chung. Ai đang dùng được cuốn nào (đúng hệ, hợp linh căn) thì giữ cuốn đó; túi vẫn còn một cuốn mỗi loại để truyền tiếp.
  if (version < 13) for (const p of people) if (p.roots && p.way >= 0) p.arts = books.filter((id) => { const a = ARTS.get(id); return !!a && a.grade > 0 && a.path === p.way && (!a.roots || (a.roots & p.roots) !== 0); });
  return {
    clan: { extra, essence, relics, owners, gear, worn, seed, year, tier, nextId, nextFamily, people, cells, runs, keepers, queue, cards, goods, silver, gold, morale, paths, secluded, halls, trips, asks, board, proposals, jobs: farm === undefined ? undefined : { farm, gather: gather!, build: build!, guard: guard! },
      doors: (bits & 1) !== 0, autoStone: (bits & 2) !== 0, autoRice: (bits & 4) !== 0, freePulls: version < 14 ? freePulls * R.PULL_SCALE : freePulls, pity: version === 14 ? pity.map((n) => Math.floor(n / R.PULL_SCALE)) : pity, speed, traitCards, homeChests, tradeChests, nonce, goldBought, dailyClaimed, dayStart, questClaimed, counters, stage: stage!, replays: replays!, retreat: retreat!, team, books, pills, brews, writings, traded, bought, sold },
    report: { totals: Object.fromEntries(REPORT_FIELDS.map((k, i) => [k, totals[i]!])) as Report["totals"], events },
  };
}

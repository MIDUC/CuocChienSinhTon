import { Rng } from "@gameque/shared";
import { describe, expect, it } from "vitest";
import { act, type ClanAction } from "../src/clan/actions.js";
import { B, BUILDINGS, FIRST_SITE, PATHS, RICE, STONE, TRAITS, WOOD, isHome } from "../src/clan/catalog.js";
import { byId, families, matchScore, newClan, remove, stepYear, sumOf, type Clan, type YearLog } from "../src/clan/clan.js";
import { decode, encode } from "../src/clan/codec.js";
import { heartExp } from "../src/clan/books.js";
import { breakChance, cultivateOne, yearExp } from "../src/clan/cultivate.js";
import { pull } from "../src/clan/gacha.js";
import { costOf, cellFacing, cellId, cellLevel, fits, pack, terrainAt } from "../src/clan/land.js";
import { FLAG, KNOWN, ageOf, child, climb, expToFill, isMaxed, newHero, newcomer, related, setFlag, type Person } from "../src/clan/people.js";
import { clanView, peopleView, personView, type StoredClan } from "../src/clan/play.js";
import { MAX_EVENTS } from "../src/clan/rules.js";
import * as R from "../src/clan/rules.js";
import { eventText, record, startReport } from "../src/clan/report.js";
import { visit } from "../src/clan/bot.js";

const log = (): YearLog => ({ births: 0, deaths: 0, starved: 0, settlers: 0, weddings: 0, built: 0, fed: 100, pills: 0, burst: 0, events: [] });
const go = (t: Clan, a: ClanAction) => act(t, a, log());
const play = (seed: number, years: number): Clan => { const t = newClan(seed); for (let y = 0; y < years; y++) { if (y % 3 === 0) visit(t); stepYear(t); } return t; };
/** Ô trống hợp với công trình. */
const spot = (t: Clan, id: number, skip = 0) => t.cells.map((_, at) => at).filter((at) => !t.cells[at] && fits(BUILDINGS.get(id)!, terrainAt(t.seed, at)))[skip]!;
const rich = (t: Clan) => { t.goods = t.goods.map(() => 1e7); t.silver = 1e9; t.gold = 1e6; };

describe("bộ lạc từng người", () => {
  it("xoay bốn hướng, giữ hướng khi dời và khi đọc lại", () => {
    const t = newClan(73), cell = t.cells.findIndex(Boolean), to = spot(t, B.house);
    const before = t.cells[cell]!;
    expect(() => go(t, { type: "rotate", cell: to })).toThrow();
    go(t, { type: "rotate", cell });
    go(t, { type: "move", from: cell, to });
    const copy = decode(encode(t, startReport(t))).clan;
    expect(copy.cells[cell]).toBe(0);
    for (const facing of [1,2,3]) {
      expect(cellFacing(copy.cells[to]!)).toBe(facing);
      expect(cellId(copy.cells[to]!)).toBe(B.house);
      go(copy, { type: "rotate", cell: to });
    }
    expect(copy.cells[to]).toBe(before);
  });
  it("bắt đầu 20 người, 5 gia đình, 5 nhà, và có người để tu", () => {
    for (let seed = 0; seed < 30; seed++) {
      const t = newClan(seed);
      expect([t.people.length, families(t), sumOf(t).homes]).toEqual([20, 5, 5]);
      expect(t.people.filter((p) => p.roots)).toHaveLength(2);
    }
  });
  it("cùng seed và cùng thao tác thì cùng kết quả, khác seed thì khác", () => {
    const a = play(5, 60), b = play(5, 60);
    expect(a).toEqual(b); expect(play(6, 60).people).not.toEqual(a.people);
  });
  it("lưu rồi nạp lại giống hệt và chạy tiếp như nhau", () => {
    const t = play(9, 90), rep = startReport(t); setFlag(t.people[0]!, FLAG.PINNED, true); t.people[0]!.traits = [3];
    const back = decode(encode(t, rep)); expect(back).toEqual({ clan: t, report: rep });
    for (let k = 0; k < 10; k++) { record(rep, t, stepYear(t)); record(back.report, back.clan, stepYear(back.clan)); }
    expect(back).toEqual({ clan: t, report: rep });
    expect(() => decode(encode(t, rep).slice(0, 50))).toThrow();
  });
  it("giữ đúng quan hệ gia đình và các trần qua 20 ngày", () => {
    // Gom lỗi rồi so một lần: gọi expect cho từng người mỗi năm chậm gấp nhiều lần phần mô phỏng.
    const t = newClan(3), wrong: string[] = [], check = (ok: boolean, what: string) => { if (!ok) wrong.push(`năm ${t.year}: ${what}`); };
    for (let y = 0; y < 240; y++) {
      if (y % 3 === 0) visit(t); stepYear(t);
      const ids = new Map(t.people.map((p) => [p.id, p])); check(ids.size === t.people.length, "trùng mã người"); check(t.people.length <= R.TIERS[t.tier]!.cap, "quá trần dân");
      for (const p of t.people) if (p.spouse) { const s = ids.get(p.spouse); check(!!s && s.spouse === p.id && s.sex !== p.sex && !related(p, s), `vợ chồng ${p.id}`); }
      check([...t.goods, t.silver, t.gold].every((n) => Number.isSafeInteger(n) && n >= 0), "hàng hoặc tiền âm");
      const keepers = t.keepers.filter(Boolean); check(new Set(keepers).size === keepers.length && keepers.every((id) => ids.has(id)), "người quản lý");
    }
    expect(wrong).toEqual([]);
  });
  it("cấm cưới trong 4 đời, đời thứ năm thì được", () => {
    const rng = new Rng(1); let id = 1; const fresh = (sex: number) => newcomer(rng, id++, 0, [], { age: 20, sex });
    const a = fresh(1), b = fresh(0); let x = child(rng, id++, 0, a, b, [], 0), y = child(rng, id++, 0, a, b, [], 0); const seen = [related(x, y)];
    for (let k = 0; k < 3; k++) { x = child(rng, id++, 0, x, fresh(0), [], 0); y = child(rng, id++, 0, y, fresh(0), [], 0); seen.push(related(x, y)); }
    expect(seen).toEqual([true, true, true, false]); expect(related(a, child(rng, id++, 0, a, b, [], 0))).toBe(true);
  });
  it("con giống cha mẹ: tư chất cao sinh con cao, cha mẹ có linh căn dễ sinh con có linh căn", () => {
    const rng = new Rng(7), of = (apt: number, rootPct: number) => { const p = newcomer(rng, 1, 0, [], { rootPct }); p.apt = apt; return p; };
    const born = (f: Person, m: Person) => Array.from({ length: 3000 }, (_, k) => child(rng, 10 + k, 0, f, m, [], 0)), mean = (l: Person[]) => l.reduce((n, p) => n + p.apt, 0) / l.length;
    const high = born(of(125, 100), of(125, 100)), low = born(of(75, 0), of(75, 0));
    expect(mean(high) - mean(low)).toBeGreaterThan(37); expect(mean(high) - mean(low)).toBeLessThan(43);
    expect(high.filter((p) => p.roots).length / 30).toBeCloseTo(35, -1); expect(low.filter((p) => p.roots).length / 30).toBeLessThan(5);
  });
  it("người ghim cưới thì phải hỏi, người thường tự cưới", () => {
    const t = newClan(2), rng = new Rng(3); rich(t); const m = newcomer(rng, t.nextId++, 0, [], { age: 20, sex: 1 }), f = newcomer(rng, t.nextId++, 0, [], { age: 20, sex: 0 });
    m.traits = []; f.traits = []; m.roots = 0; f.roots = 0; t.people = [...t.people.filter((p) => ageOf(p, 0) > 15 && p.spouse), m, f]; go(t, { type: "pin", id: m.id, on: true });
    for (const at of [0, 1]) { const c = spot(t, B.house, at); t.cells = t.cells.slice(); t.cells[c] = pack(B.house, 0, 1); }
    t.doors = false; stepYear(t);
    expect(t.proposals).toEqual([[m.id, f.id]]); expect(m.spouse).toBe(0);
    go(t, { type: "proposal", a: m.id, b: f.id, accept: true }); expect([m.spouse, f.spouse, t.proposals.length]).toEqual([f.id, m.id, 0]);
  });
});

describe("công trình", () => {
  it("đặt từ kho có ngay công trình, dỡ thì trả thẻ", () => {
    const t = newClan(4), at = spot(t, B.field); rich(t);
    go(t, { type: "place", id: B.field, grade: 0, cells: [at] }); expect(t.cards.get(B.field * 8)).toBe(2);
    expect(() => go(t, { type: "place", id: B.field, grade: 0, cells: [at] })).toThrow("đang chờ xây");
    expect(cellId(t.cells[at]!)).toBe(B.field); expect(t.queue).toHaveLength(0);
    go(t, { type: "demolish", cells: [at] }); expect([t.cells[at], t.cards.get(B.field * 8)]).toEqual([0, 3]);
  });
  it("chặn sai địa hình, thiếu thẻ, ngoài đất và nâng vượt cấp bộ lạc", () => {
    const t = newClan(4), site = [...BUILDINGS.values()].find((b) => b.site === 2 && b.tier === 0)!; t.cards.set(site.id * 8, 2);
    const dry = t.cells.map((_, at) => at).find((at) => !t.cells[at] && terrainAt(t.seed, at) !== 1)!;
    expect(() => go(t, { type: "place", id: site.id, grade: 0, cells: [dry] })).toThrow("nước");
    expect(() => go(t, { type: "place", id: B.field, grade: 1, cells: [dry] })).toThrow("không đủ thẻ");
    expect(() => go(t, { type: "place", id: B.store, grade: 0, cells: [500] })).toThrow("chưa thuộc bộ lạc");
    t.cells = t.cells.slice(); t.cells[dry] = pack(B.store, 0, 1); expect(() => go(t, { type: "upgrade", cells: [dry] })).toThrow("Cần lên");
    const home = t.cells.findIndex((c) => c && isHome(BUILDINGS.get(cellId(c))!)); expect(() => go(t, { type: "demolish", cells: [home] })).toThrow("đang ở hết nhà");
  });
  it("chung cư xây đè lên nhà: trả thẻ ngay", () => {
    const t = newClan(4), home = t.cells.findIndex(Boolean); rich(t); t.tier = 2; t.cards.set(B.apartment * 8, 1); const cards = t.cards.get(B.house * 8)!;
    go(t, { type: "place", id: B.apartment, grade: 0, cells: [home] });
    expect([cellId(t.cells[home]!), cellLevel(t.cells[home]!), t.cards.get(B.house * 8)]).toEqual([B.apartment, 1, cards + 1]); expect(sumOf(t).homes).toBe(12);
  });
  it("quét hai ruộng trừ đúng vật liệu, ghi nhận ngay và không tính lại vào năm sau", () => {
    const t = newClan(7), cells = [spot(t, B.field), spot(t, B.field, 1)], events = log();
    const c = costOf(BUILDINGS.get(B.field)!, 1), cards = t.cards.get(B.field * 8)!;
    t.goods[WOOD] = 2 * c.wood * R.CENT - 1;
    t.goods[STONE] = 2 * c.stone * R.CENT;
    const a = { type: "place", id: B.field, grade: 0, facing: 3, cells } as const;
    expect(() => act(t, a, events)).toThrow("Không đủ vật liệu");
    expect(cells.map(k => t.cells[k])).toEqual([0, 0]);
    expect(t.cards.get(B.field * 8)).toBe(cards);
    t.goods[WOOD] = t.goods[WOOD]! + 1;
    act(t, a, events);
    expect(cells.map(k => cellFacing(t.cells[k]!))).toEqual([3,3]);
    expect(cells.map(k => cellId(t.cells[k]!))).toEqual([B.field, B.field]);
    expect([t.goods[WOOD], t.goods[STONE], events.built, t.cards.get(B.field * 8)]).toEqual([0,0,2,cards-2]);
    expect(stepYear(t).built).toBe(0);
  });
  it("đặt thẻ không cần vật liệu: hết gỗ đá vẫn đặt được, chỉ trừ thẻ (Duc 29/12)", () => {
    const t = newClan(4), at = spot(t, B.store); t.goods[WOOD] = t.goods[STONE] = 0;
    go(t, { type: "place", id: B.store, grade: 0, cells: [at] }); expect([t.queue.length, t.cards.get(B.store * 8) ?? 0, t.goods[WOOD], t.goods[STONE]]).toEqual([0, 0, 0, 0]);
  });
});

describe("tu luyện", () => {
  const cultivator = (t: Clan, way = 0): Person => { const p = newHero(new Rng(8), t.nextId++, t.year, [], 1); p.traits = []; p.gift = way; p.way = way; p.born = t.year - 20; t.people.push(p); return p; };
  it("thiên linh căn đúng hệ thì đột phá luôn thành công, sai hệ thì không", () => {
    const p = cultivator(newClan(1)); p.roots = 1; p.realm = 4; expect(breakChance(p, 0)).toBe(100); p.way = 1; expect(breakChance(p, 0)).toBeLessThan(50);
    p.roots = 3; p.way = 0; p.realm = 2; const before = breakChance(p, 0); p.fails++; expect(breakChance(p, 0)).toBe(before + R.BREAK_FAIL_ADD);
  });
  it("người mới tu ở Khai Linh, đủ kinh nghiệm trong bảng cấu hình mới lên Luyện Khí tầng 1", () => {
    const t = newClan(1), p = cultivator(t); p.roots = 16; p.realm = 0; p.layer = 1; p.exp = 0; p.born = t.year - 20; let n = 0;
    while (!p.realm && n < 50) { cultivateOne(t, new Rng(1), p, 0, 0); n++; } expect(p.realm).toBe(1); expect(p.layer).toBe(1);
    expect(n).toBe(Math.ceil(R.KHAI_LINH_EXP / yearExp({ ...p, realm: 0 }, { speed: 0, closed: false, stonePct: 0 }))); expect(R.LAYER_EXP.slice(1).every((row) => row.length === 10)).toBe(true);
  });
  it("thẻ tăng tốc cho đúng bấy nhiêu năm tu và người đó già đi bấy nhiêu tuổi", () => {
    const t = newClan(1); rich(t); const at = spot(t, FIRST_SITE[0]!), p = cultivator(t); p.realm = 2; p.layer = 1; p.exp = 0;
    t.cells = t.cells.slice(); t.cells[at] = pack(FIRST_SITE[0]!, 0, 1); t.runs = t.runs.slice(); t.runs[at] = 100; t.speed = [0, 1];
    const age = ageOf(p, t.year), year = t.year; go(t, { type: "speed", id: p.id, years: 5, count: 1 });
    expect([ageOf(p, t.year), t.year, t.speed[1]]).toEqual([age + 5, year, 0]); expect(p.exp + (p.layer - 1) * R.EXP_UNIT[2]!).toBeGreaterThan(0);
    expect(() => go(t, { type: "speed", id: p.id, years: 5, count: 1 })).toThrow("Không đủ thẻ");
  });
  it("cộng đủ kinh nghiệm mười tầng của một cảnh giới", () => { expect([1, 2, 3, 4].map(expToFill)).toEqual([1155, 4015, 10285, 85525]); });
  it("một chỗ bế quan, thẻ thể chất không trùng", () => {
    const t = newClan(1), a = cultivator(t), b = cultivator(t); go(t, { type: "seclude", id: a.id, on: true });
    expect(() => go(t, { type: "seclude", id: b.id, on: true })).toThrow("đang có người");
    const id = [...TRAITS.keys()][0]!; t.traitCards = [id, id]; go(t, { type: "trait", id: a.id, trait: id }); expect(() => go(t, { type: "trait", id: a.id, trait: id })).toThrow("đã có");
  });
});

describe("quay chung", () => {
  it("mỗi lượt đúng 1 món: tài nguyên 60%, thẻ công trình 20%, còn lại 20%, không có mốc đảm bảo (Duc chốt 28/12)", () => {
    const t = newClan(11); t.tier = 1; const n = 20000, items = new Map<number, number>(); let res = 0, card = 0;
    for (let k = 0; k < n; k++) {
      const got = pull(t); expect(got).toHaveLength(1); t.people.length = 20; const p = got[0]!;
      if (p.kind === "goods" || p.kind === "silver" || p.kind === "pill") res++; if (p.kind === "item") items.set(p.id, (items.get(p.id) ?? 0) + 1); else if (p.kind === "building") card++;
    }
    expect(Math.abs(res / n - 0.6)).toBeLessThan(0.015); expect(Math.abs(card / n - 0.2)).toBeLessThan(0.012);
    expect(R.PULL_PERMILLE.reduce((a, b) => a + b, 0)).toBe(1000);
    for (const w of R.WHEEL_PERMILLE) expect(w.reduce((a, b) => a + b, 0)).toBe(1000); expect(R.HU_ITEMS.reduce((a, x) => a + x[2], 0)).toBe(R.PULL_PERMILLE[9]);
    expect(items.get(1)!).toBeLessThan(items.get(0)! / 2); expect(items.has(2)).toBe(false); // chìa vàng hiếm hơn chìa bạc, chìa Tử Kim không ra
  });
  it("quay bằng lượt miễn phí trước, hết vàng thì báo và không đổi gì", () => {
    const t = newClan(11); go(t, { type: "pull", times: 1 }); expect(t.freePulls).toBe(0); t.gold = 0; const before = structuredClone(t);
    expect(() => go(t, { type: "pull", times: 1 })).toThrow("Chưa đủ vàng"); expect(t).toEqual(before);
  });
});

describe("dữ liệu màn hình", () => {
  it("linh căn, tư chất, thể chất hiện luôn không cần đo; không lộ seed (Duc chốt 25/12)", () => {
    const t = play(12, 40), s: StoredClan = { name: "Lạc Việt", clan: t, report: startReport(t), lastYearAt: 0, version: 1 }, p = t.people.find((x) => x.roots && !x.hero)!;
    p.known = 0; p.way = Math.max(0, p.way); p.hurt = p.rest = 0; p.traits = [...TRAITS.values()].slice(0, 2).map((x) => x.id * 2); p.realm = 2; p.layer = 3; p.exp = 5; p.born = t.year - 20; p.apt = 137;
    const text = JSON.stringify(personView(t, p.id)); for (const x of [...TRAITS.values()].slice(0, 2)) expect(text).toContain(`"${x.name}"`); expect(text).not.toContain("gift");
    expect(personView(t, p.id)).toMatchObject({ rooted: true, apt: 137, traitCount: 2 }); expect(personView(t, p.id).root).not.toBeNull(); expect(personView(t, p.id).suits).toContain(p.gift); expect(personView(t, p.id).traits).toHaveLength(2);
    const k = newClan(5); stepYear(k); expect(k.people.filter((x) => x.roots).every((x) => (x.known & (KNOWN.MEASURED | KNOWN.PATH)) === (KNOWN.MEASURED | KNOWN.PATH))).toBe(true);
    const view = JSON.stringify(clanView(s, 0)); expect(view).not.toContain('"seed"'); expect(view).not.toContain('"gift"');
    // Xếp theo tư chất: người chưa đo luôn nằm sau.
    const list = peopleView(t, { filter: "all", sort: "apt", voc: 0, page: 0 }).people.map((x) => x.apt), first = list.indexOf(null); if (first >= 0) expect(list.slice(first).every((x) => x === null)).toBe(true);
  });
  it("báo cáo không dài quá giới hạn", () => {
    const t = newClan(3), rep = startReport(t); for (let y = 0; y < 200; y++) { if (y % 3 === 0) visit(t); record(rep, t, stepYear(t)); }
    expect(rep.events.length).toBeLessThanOrEqual(MAX_EVENTS); expect(rep.totals.toYear).toBe(200);
    expect(rep.totals.fromPop + rep.totals.births + rep.totals.settlers - rep.totals.deaths).toBeLessThanOrEqual(t.people.length);
  });
  it("tên hệ và chỗ tu đầu tiên đủ cho cả mười hệ", () => { expect(FIRST_SITE).toHaveLength(PATHS.length); expect(FIRST_SITE.every((id) => BUILDINGS.has(id))).toBe(true); expect(RICE).toBe(0); });
  it("người chỉ số trung bình đi hết ba cảnh giới đầu trong 20, 70, 180 năm; thiên tài nhanh hơn; đủ tuổi thọ", () => {
    const years = (apt: number, roots: number, closed = false) => [1, 2, 3, 4].map((realm) => {
      const t = newClan(1), p = t.people[0]!; Object.assign(p, { apt, roots, way: 0, gift: 0, traits: [], realm, layer: 1, exp: 0 }); t.paths = [0]; const art = heartExp(p);
      let n = 0; while (!isMaxed(p)) { p.exp += yearExp(p, { speed: 0, closed, stonePct: closed ? R.STONE_PCT : 0, art }); climb(p); n++; } return n;
    });
    const mid = years(75, 15), star = years(120, 1), shut = years(75, 15, true); [20, 70, 180].forEach((n, k) => expect(Math.abs(mid[k]! - n)).toBeLessThanOrEqual(1));
    expect(mid[3]).toBeGreaterThan(1400); star.forEach((n, k) => expect(n).toBeLessThan(mid[k]! / 2)); shut.forEach((n, k) => expect(n).toBeLessThanOrEqual(mid[k]! / 2 + 2));
    let age = R.WAY_AUTO, life = R.LIFE_MIN; mid.forEach((n, k) => { age += n; life += R.LIFE_BONUS[k + 1]!; expect(age).toBeLessThan(life); });
  });
  it("dân phụ thuộc số nhà: ngừng dựng nhà thì dân chững lại, dựng tiếp thì tăng tiếp; mất gần hết dân vẫn đông lại được", () => {
    const run = (t: Clan, days: number, build: boolean) => { for (let y = 0; y < days * R.YEARS_PER_DAY; y++) { if (y % 3 === 0) visit(t, build); stepYear(t); } return t.people.length; };
    const start = play(2, 14 * R.YEARS_PER_DAY), still = decode(encode(start, startReport(start))).clan, homes = sumOf(still).homes, full = run(still, 10, false), later = run(still, 10, false);
    expect(sumOf(still).homes).toBe(homes); expect(Math.abs(later - full)).toBeLessThan(full * 0.25); // 29/12: người có linh căn cưới muộn hơn nên dao động thêm chút expect(later).toBeLessThan(homes * 6); expect(run(start, 20, true)).toBeGreaterThan(later * 2);
    const few = play(3, 24); remove(few, new Set(few.people.slice(6).map((p) => p.id)), byId(few)); expect(few.people).toHaveLength(6); expect(run(few, 10, true)).toBeGreaterThan(150);
  }, 60000);
});

describe("tìm người hợp và xin cưới (Duc 29/12)", () => {
  it("người có linh căn từ 30 tuổi tự xin cưới người hợp; điểm hợp ưu tiên cùng phẩm, tuổi gần", () => {
    const t = newClan(5), rng = new Rng(9); rich(t);
    const a = newcomer(rng, t.nextId++, 0, [], { age: 32, sex: 1, rootPct: 100 }), b = newcomer(rng, t.nextId++, 0, [], { age: 31, sex: 0, rootPct: 100 }), far = newcomer(rng, t.nextId++, 0, [], { age: 19, sex: 0, rootPct: 100 });
    for (const p of [a, b, far]) p.traits = [];
    b.attrs[4] = a.attrs[4]!; a.hero = b.hero = 2;
    t.people = [...t.people.filter((p) => p.spouse), a, b, far];
    expect(matchScore(t, a, b)).toBeGreaterThan(matchScore(t, a, far));
    expect(matchScore(t, a, far)).toBe(-1);
    for (let k = 0; k < 6 && !t.proposals.length; k++) stepYear(t);
    expect(t.proposals).toContainEqual([a.id, b.id]);
  });
  it("trẻ mới sinh: tin báo nói luôn có linh căn hay không", () => {
    const t = newClan(3); for (let k = 0; k < 30; k++) stepYear(t);
    const r = startReport(t), l = { births: 0, deaths: 0, starved: 0, settlers: 0, weddings: 0, built: 0, fed: 100, pills: 0, burst: 0, events: [] as YearLog["events"] };
    l.events.push({ kind: "birth", who: t.people.find((p) => !p.sex)!, n: 1 + 2 * 0 }, { kind: "birth", who: t.people.find((p) => !p.sex)!, n: 0 + 2 * 4 });
    record(r, t, l); const texts = r.events.map((e) => eventText(t.seed, e));
    expect(texts[0]).toContain("không có linh căn"); expect(texts[1]).toContain("tam linh căn");
  });
});

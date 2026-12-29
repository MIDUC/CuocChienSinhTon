import { describe, expect, it } from "vitest";
import { act, type ClanAction } from "../src/clan/actions.js";
import { alchemistOf, brewChance, brewYear, pillExp, reserved } from "../src/clan/alchemy.js";
import { B, BUILDINGS, FURNACES, GOODS, PILLS } from "../src/clan/catalog.js";
import { fillKeepers, newClan, stepYear, type Clan, type YearLog } from "../src/clan/clan.js";
import { decode, encode } from "../src/clan/codec.js";
import { breakChance } from "../src/clan/cultivate.js";
import { pack } from "../src/clan/land.js";
import { child, expToFill, lifeOf } from "../src/clan/people.js";
import { clanView, personView } from "../src/clan/play.js";
import { startReport } from "../src/clan/report.js";
import * as R from "../src/clan/rules.js";
import { visit } from "../src/clan/bot.js";
import { Rng } from "@gameque/shared";

const log = (): YearLog => ({ births: 0, deaths: 0, starved: 0, settlers: 0, weddings: 0, built: 0, fed: 100, pills: 0, burst: 0, events: [] });
const go = (t: Clan, a: ClanAction) => act(t, a, log());
/** Bộ lạc cấp 1 có một lò và một đan sư. */
function shop(id: number = B.pillRoom, seed = 3) {
  const t = newClan(seed), p = t.people[0]!; t.tier = 1; t.goods = t.goods.map(() => 1000 * R.CENT); t.silver = 1e9;
  p.roots = 3; p.way = p.gift; p.realm = 1; p.layer = 1;
  const cell = t.cells.findIndex((c) => !c); t.cells = t.cells.slice(); t.cells[cell] = pack(id, 0, 1); fillKeepers(t);
  return { t, p, cell };
}
const brewOf = (kind: string) => PILLS.findIndex((x) => x.kind === kind);

describe("luyện đan", () => {
  it("mỗi loại đan có lò và nguyên liệu đúng; lò không làm hàng như xưởng", () => { for (const x of PILLS) { if (x.kind === "wit") { expect(x.at).toBe(0); continue; } expect(FURNACES.has(x.at)).toBe(true); expect(x.needs.every(([g, n]) => GOODS[g] && n > 0)).toBe(true); expect(BUILDINGS.get(x.at)!.makes).toBeUndefined(); } });
  it("đủ năm thì xong mẻ, trừ đúng nguyên liệu, lò tự luyện tiếp", () => {
    const { t, cell } = shop(), x = PILLS[0]!; go(t, { type: "brew", cell, pill: 0 }); expect(alchemistOf(t, cell)).toBeDefined();
    const before = [...t.goods]; let ok = 0, bad = 0;
    for (let k = 0; k < 400 * x.years; k++) { t.year++; const l = log(); brewYear(t, l); ok += l.pills; bad += l.burst; }
    expect(ok + bad).toBe(400); expect(t.pills[0]).toBe(ok); expect(ok).toBeGreaterThan(400 * 0.62); expect(ok).toBeLessThan(400 * 0.78);
    for (const [g, n] of x.needs) expect(before[g]! - t.goods[g]!).toBe(ok * n * R.CENT + bad * Math.ceil((n * R.CENT) / 2));
  });
  it("thiếu nguyên liệu hoặc đan sư thì lò nghỉ, không mất gì", () => {
    const { t, p, cell } = shop(); go(t, { type: "brew", cell, pill: 0 }); t.goods[15] = 0; const goods = [...t.goods]; for (let k = 0; k < 9; k++) brewYear(t, log()); expect([t.goods, t.pills[0], t.runs[cell]]).toEqual([goods, 0, 0]);
    t.goods[15] = 1000; t.keepers[cell] = 0; brewYear(t, log()); expect(t.brews[0]!.left).toBe(-1); expect(p.realm).toBe(1);
    expect(() => go(t, { type: "keeper", cell, id: t.people.find((x) => !x.realm && t.year - x.born >= 20)!.id })).toThrow("Đan sư");
  });
  it("số lò theo số đan sư; đổi loại thì lấy lại nguyên liệu; dỡ lò thì thôi", () => {
    const { t, cell } = shop(), other = t.cells.findIndex((c) => !c); t.cells = t.cells.slice(); t.cells[other] = pack(B.pillWater, 0, 1);
    go(t, { type: "brew", cell, pill: 0 }); expect(() => go(t, { type: "brew", cell: other, pill: brewOf("heal") })).toThrow("đan sư"); expect(() => go(t, { type: "brew", cell, pill: brewOf("break") })).toThrow("không luyện được");
    const goods = [...t.goods]; brewYear(t, log()); expect(t.goods).not.toEqual(goods); go(t, { type: "brew", cell, pill: 1 }); expect(t.goods).toEqual(goods); expect(t.brews).toEqual([{ cell, pill: 1, left: -1 }]);
    expect(reserved(t)[15]).toBe(2 * R.CENT); const to = t.cells.findIndex((c) => !c); go(t, { type: "move", from: cell, to }); expect(t.brews[0]!.cell).toBe(to); go(t, { type: "demolish", cells: [to] }); expect(t.brews).toEqual([]);
  });
  it("đan sư cao, lò tốt, Hộ Đan Trận thì ít hỏng hơn", () => {
    const { t, p, cell } = shop(), base = brewChance(t, cell, p, false); expect(base).toBe(R.BREW_PCT[1]); expect(brewChance(t, cell, p, true)).toBe(85);
    p.realm = 3; expect(brewChance(t, cell, p, false)).toBe(90); t.cells[cell] = pack(B.pillRoom, 4, 5); expect(brewChance(t, cell, p, false)).toBe(R.BREW_MAX);
  });
  it("uống đan: kinh nghiệm, tư chất, tuổi thọ, đột phá, chữa thương", () => {
    const { t, p } = shop(); t.pills = PILLS.map(() => 200); const eat = (pill: number, count = 1) => go(t, { type: "pill", id: p.id, pill, count });
    eat(0); expect(p.exp).toBe(pillExp(PILLS[0]!)); expect(pillExp(PILLS[0]!)).toBe(Math.floor(expToFill(1) / 100)); expect(() => eat(1)).toThrow("trở lên");
    expect(eat(0, 199).used).toBeLessThan(120); expect(() => eat(0)).toThrow("đầy tầng 10");
    const apt = p.apt, life = lifeOf(p); eat(brewOf("apt"), 3); eat(brewOf("life"), 2); expect([p.apt - apt, p.aptUp, lifeOf(p) - life]).toEqual([15, 15, 60]);
    const chance = breakChance(p, 0); eat(brewOf("break")); expect(breakChance(p, 0)).toBe(Math.min(95, chance + 10));
    expect(() => eat(brewOf("heal"))).toThrow("không bị thương"); p.hurt = 3; eat(brewOf("heal"), 5); expect([p.hurt, t.pills[brewOf("heal")]]).toEqual([0, 199]);
    expect(() => go(t, { type: "pill", id: p.id, pill: 4, count: 999 })).toThrow("không đủ");
  });
  it("tư chất nhờ đan không truyền cho con", () => {
    const t = newClan(8), [m, f] = [t.people[0]!, t.people[1]!], a = child(new Rng(5), 900, 0, m, f, [], 0); m.apt += 500; m.aptUp += 500; expect(child(new Rng(5), 900, 0, m, f, [], 0).apt).toBe(a.apt);
  });
  it("cùng seed cùng kết quả qua 15 ngày, lưu và đọc lại giống hệt", () => {
    const play = () => { const t = newClan(11); for (let y = 0; y < 180; y++) { if (y % 3 === 0) visit(t); stepYear(t); } return t; }, a = play();
    expect(play()).toEqual(a); expect(a.counters[8]).toBeGreaterThan(5); expect(decode(encode(a, startReport(a))).clan).toEqual(a);
  });
  it("màn hình: lò, đan uống được, và không lộ hệ hợp qua đan đột phá", () => {
    const { t, p, cell } = shop(); go(t, { type: "brew", cell, pill: 0 }); t.pills = PILLS.map(() => 1);
    expect(clanView({ name: "A", clan: t, report: startReport(t), lastYearAt: 0, version: 1 }, 0).alchemy).toMatchObject({ slots: 1, furnaces: [{ cell, id: B.pillRoom, chance: 70, brew: { pill: 0, left: -1 }, lacking: [] }] });
    p.known = 0; p.way = p.gift; const right = personView(t, p.id).pills; p.way = (p.gift + 1) % 10; expect(personView(t, p.id).pills).toEqual(right); expect(right).toContain(brewOf("break"));
  });
});

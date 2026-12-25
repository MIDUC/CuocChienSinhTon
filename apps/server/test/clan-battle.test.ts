import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { act, type ClanAction } from "../src/clan/actions.js";
import { bestTeam, cannotFight, prepare, soldiers, teamMax, trainYear } from "../src/clan/army.js";
import { Battle, fight, type BattleSetup, type Fighter } from "../src/clan/battle.js";
import { ARTS, BUILDINGS, PATHS } from "../src/clan/catalog.js";
import { newClan, nextTier, stepYear, type Clan, type YearLog } from "../src/clan/clan.js";
import { decode, encode } from "../src/clan/codec.js";
import { expNeed } from "../src/clan/people.js";
import { canLearn, makeFighter, power } from "../src/clan/fighters.js";
import { pack, terrainAt, fits } from "../src/clan/land.js";
import { FLAG, has } from "../src/clan/people.js";
import * as R from "../src/clan/rules.js";
import { startReport } from "../src/clan/report.js";
import { STAGES, foePower, foesOf, isBoss } from "../src/clan/stages.js";

const log = (): YearLog => ({ births: 0, deaths: 0, starved: 0, settlers: 0, weddings: 0, built: 0, fed: 100, pills: 0, burst: 0, events: [] });
const go = (t: Clan, a: ClanAction, l = log()) => act(t, a, l);
const man = (path: number, realm = 0, layer = realm ? 5 : 0, more: Partial<Parameters<typeof makeFighter>[0]> = {}): Fighter =>
  makeFighter({ name: "Thử", attrs: Array(7).fill(50), path, realm, layer, roots: 31, arts: [...ARTS.values()], ...more });
const setup = (mine: Fighter[], foes: Fighter[], seed = 1, retreat = 0): BattleSetup => ({ seed, mine, foes, retreat });
/** Bộ lạc có đội cực mạnh, thắng chắc các ải đầu. */
const strong = (seed = 5): Clan => { const t = newClan(seed); for (const p of t.people.slice(0, 5)) { p.born = t.year - 25; p.roots = 1; p.way = 0; p.realm = 3; p.layer = 5; } return t; };

describe("trận đánh", () => {
  it("cùng seed cùng kết quả từng bước, không sửa dữ liệu đầu vào", () => {
    const mine = PATHS.map((_, k) => man(k, 2)), foes = PATHS.map((_, k) => man((k + 3) % 10, 2)), s = setup(mine, foes, 77, 30), copy = structuredClone(s), a = new Battle(s), b = new Battle(structuredClone(s));
    while (!a.over) { a.step(); b.step(); expect(b.units.map((u) => [u.x, u.y, u.hp, u.state])).toEqual(a.units.map((u) => [u.x, u.y, u.hp, u.state])); }
    expect(b.result()).toEqual(a.result()); expect(fight(s)).toEqual(a.result()); expect(s).toEqual(copy);
    expect(a.units.every((u) => Number.isInteger(u.x) && Number.isInteger(u.y) && Number.isInteger(u.hp))).toBe(true);
  });
  it("công không hơn thủ thì không mất máu", () => {
    const wall = { ...man(-1), def: 100000 }, b = new Battle(setup([man(-1)], [wall])); while (!b.over) b.step();
    expect(b.units[1]!.hp).toBe(b.units[1]!.max); expect(b.result().win).toBe(false);
  });
  it("mọi trận đều kết thúc trong giới hạn", () => { for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) { const r = fight(setup([man(a, 3), man(a, 3)], [man(b, 3), man(b, 3)], a * 10 + b)); expect(r.ms).toBeLessThanOrEqual(R.BATTLE_MS); } });
  it("đặt mức tự lui thì người thua chủ yếu lui chứ không gục; không lui thì gục hết", () => {
    const weak = () => Array.from({ length: 10 }, () => man(-1)), foes = Array.from({ length: 10 }, () => man(-1, 0, 0, { drill: 20 })); let left = 0, down = 0;
    for (let s = 0; s < 10; s++) { for (const x of fight(setup(weak(), foes, s, 50)).mine) if (x === 1) left++; else if (x === 2) down++; const r = fight(setup(weak(), foes, s, 0)); expect(r.mine).not.toContain(1); if (!r.win) expect(r.mine.every((x) => x === 2)).toBe(true); }
    expect(left).toBeGreaterThan(down * 3);
  });
  it("hơn một cảnh giới lớn thì thắng", () => { for (let way = 0; way < 10; way++) if (PATHS[way] !== "Nho") for (let realm = 1; realm < 5; realm++) expect(fight(setup([man(way, realm + 1)], [man(0, realm)], realm)).win).toBe(true); });
  it("học chiêu cần đúng hệ, đủ cảnh giới", () => { for (const a of ARTS.values()) { expect(canLearn(a, (a.path + 1) % 10, 31, 5, 9)).toBe(false); if (a.realm > 1) expect(canLearn(a, a.path, 31, a.realm - 1, 9)).toBe(false); } });
});

describe("ải", () => {
  it("50 ải mạnh dần theo chương, địch cố định", () => {
    expect(STAGES).toBe(50); for (let s = 0; s < STAGES; s++) { expect(foesOf(s).length).toBeGreaterThan(0); expect(foePower(s)).toBe(foePower(s)); }
    for (let c = 1; c < R.CHAPTERS; c++) expect(foePower(c * 10 + 9)).toBeGreaterThan(foePower(c * 10 - 1));
  });
  it("thắng lần đầu mở ải sau và có thưởng; đánh lại có giới hạn mỗi ngày", () => {
    const t = strong(), gold = t.gold; const team = bestTeam(t, 5), r = go(t, { type: "fight", stage: 0, team, retreat: 50 });
    expect(r?.battle).toMatchObject({ win: true, first: true, losses: [] }); expect([t.stage, t.gold - gold, t.books.length]).toEqual([1, R.STAGE_GOLD[0]!, 1]);
    expect(t.essence).toBe(4);
    expect(t.gear[0]).toBe(2); // Một binh phù khởi đầu và một món thưởng lần đầu.
    for (let k = 0; k < R.REPLAYS_PER_DAY; k++) go(t, { type: "fight", stage: 0, team, retreat: 50 });
    expect(t.gear[0]).toBe(2);
    expect(t.essence).toBe(4 + R.REPLAYS_PER_DAY);
    expect(t.gold - gold).toBe(R.STAGE_GOLD[0]!); expect(t.stage).toBe(1); expect(() => go(t, { type: "fight", stage: 0, team, retreat: 50 })).toThrow("Hôm nay"); expect(() => go(t, { type: "fight", stage: 1, team, retreat: 50 })).not.toThrow();
  });
  it("không cho đội sai: chưa mở, quá đông, trùng người, trẻ con, đang dưỡng thương", () => {
    const t = strong(), team = bestTeam(t, 5), bad = (stage: number, x = team) => expect(() => prepare(t, stage, x, 50, 1)).toThrow();
    bad(1); bad(0, []); bad(0, [team[0]!, team[0]!]); bad(0, bestTeam(t, teamMax(0) + 1)); bad(0, [{ id: 99999, row: 0 }]); t.stage = 10; bad(10);
    const p = t.people.find((x) => x.id === team[0]!.id)!; p.hurt = 30; expect(cannotFight(t, p)).toBeUndefined(); p.hurt = 60; bad(0); expect(cannotFight(t, p)).toContain("bị thương nặng"); p.hurt = 0; p.born = t.year; bad(0);
  });
  it("qua ải thứ 10 mới được lên cấp", () => {
    const t = strong(); t.goods = t.goods.map(() => 1e7); t.stage = 9; expect(isBoss(9)).toBe(true); expect(nextTier(t)!.trial).toBe(false);
    while (t.stage < 10) { for (const p of t.people) p.hurt = 0; go(t, { type: "fight", stage: 9, team: bestTeam(t, 5), retreat: 50 }); } expect(nextTier(t)!.trial).toBe(true);
  });
  it("gục thì khoảng 40% chết và dọn sạch khỏi bộ lạc, nhân vật quay ra không chết", () => {
    let dead = 0, down = 0;
    for (let seed = 0; seed < 40; seed++) {
      const t = newClan(seed); t.tier = 4; t.stage = 45; const team = bestTeam(t, 5), hero = t.people.find((p) => p.id === team[0]!.id)!; hero.flags |= FLAG.SUMMONED; const l = log(), before = t.people.length, { losses } = go(t, { type: "fight", stage: 45, team, retreat: 0 }, l)!.battle!;
      const gone = losses.filter((x) => x.fate === "dead"); dead += gone.length; down += losses.length - gone.length; expect(gone.some((x) => x.id === hero.id)).toBe(false);
      expect([t.people.length, l.deaths]).toEqual([before - gone.length, gone.length]); for (const x of gone) expect(t.people.some((p) => p.id === x.id || p.spouse === x.id)).toBe(false);
      stepYear(t);
    }
    expect(dead / (dead + down)).toBeGreaterThan(0.22); expect(dead / (dead + down)).toBeLessThan(0.42);
  });
});

describe("lính và lưu trữ", () => {
  it("trại luyện nhận người lớn không linh căn, mạnh dần tới giới hạn, phá trại thì thôi", () => {
    const t = newClan(4), camp = [...BUILDINGS.values()].find((b) => b.effect === "huan_luyen" && b.tier === 0)!, at = t.cells.findIndex((c, k) => !c && fits(camp, terrainAt(t.seed, k))); t.cells[at] = pack(camp.id, 0, 1); t.runs[at] = 100;
    trainYear(t); const n = soldiers(t), adults = t.people.filter((p) => t.year - p.born >= 16).length; expect(n).toBeGreaterThan(0); expect(n).toBeLessThanOrEqual(Math.ceil(adults * R.SOLDIER_MAX_PCT / 100));
    const p = t.people.find((x) => has(x, FLAG.SOLDIER))!, old = p.drill; expect(p.roots).toBe(0); for (let k = 0; k < 60; k++) trainYear(t); expect(p.drill).toBe(R.DRILL_MAX); expect(p.drill).toBeGreaterThan(old);
    t.cells[at] = 0; t.runs[at] = 0; trainYear(t); expect(soldiers(t)).toBe(0);
  });
  it("lưu rồi đọc lại giống hệt; đọc được bản lưu cũ và chơi tiếp được", () => {
    const t = strong(); go(t, { type: "fight", stage: 0, team: bestTeam(t, 5), retreat: 30 }); expect(decode(encode(t, startReport(t))).clan).toEqual(t);
    const raw = Buffer.from(readFileSync(new URL("./fixtures/bo-lac-ban-1.b64", import.meta.url), "utf8"), "base64"), a = decode(raw), b = decode(raw); expect(a).toEqual(b);
    // Bản cũ cần nhiều kinh nghiệm hơn: đổi theo tỉ lệ nên không ai vượt quá mức cần của tầng đang tu.
    for (const p of a.clan.people) if (p.realm) expect(p.exp).toBeLessThanOrEqual(expNeed(p));
    expect(a.clan.stage).toBe(a.clan.tier * R.STAGES_PER_CHAPTER); expect(a.clan.people.every((p) => p.attrs.length === 7 && p.attrs.every((x) => x > 0))).toBe(true);
    for (let k = 0; k < 12; k++) stepYear(a.clan); expect(decode(encode(a.clan, a.report)).clan).toEqual(a.clan); expect(power(prepare(a.clan, a.clan.stage, bestTeam(a.clan, 5), 50, 1).mine[0]!)).toBeGreaterThan(0);
  });
});

describe("máu và đột phá (Duc chốt 25/12)", () => {
  it("hồi 20% mỗi năm, mất trên 50% thì không lên kinh nghiệm, chưa đầy máu thì không đột phá, hỏng mất 20% kinh nghiệm và máu", async () => {
    const { healOne, heavy, wound } = await import("../src/clan/people.js");
    const { tryBreak } = await import("../src/clan/cultivate.js");
    const t = newClan(3), p = t.people.find((x) => x.roots)!;
    wound(p, 70); expect(heavy(p)).toBe(true); healOne(p); expect(p.hurt).toBe(50); expect(heavy(p)).toBe(false); healOne(p); healOne(p); healOne(p); expect(p.hurt).toBe(0);
    p.realm = 1; p.layer = 10; p.exp = expNeed(p); p.fails = 0; const need = p.exp;
    const rng = { int: () => 99, nextU32: () => 0 } as never; // luôn hỏng
    expect(tryBreak(rng, p, -1000)).toBe("fail"); expect(p.exp).toBe(need - Math.floor(need / 5)); expect(p.hurt).toBe(20); expect(p.rest).toBe(0);
  });
});

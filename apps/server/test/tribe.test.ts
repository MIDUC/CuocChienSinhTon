import { describe, expect, it } from "vitest";
import { Rng } from "@gameque/shared";
import { REALM, TIERS, TRIBE_YEARS_PER_DAY } from "../src/tribe/rules.js";
import { GROUPS, advanceTribe, appoint, groupIndex, newTribe, population, portion, realmCounts, setJobs, stepYear, buildBlocked, upgrade, type Tribe } from "../src/tribe/tribe.js";

const run = (t: Tribe, years: number) => { for (let k = 0; k < years; k++) stepYear(t); return t; };

describe("bộ lạc tu tiên tính theo nhóm", () => {
  it("cùng seed cùng kết quả, khác seed khác kết quả", () => {
    expect(run(newTribe(7), 400)).toEqual(run(newTribe(7), 400));
    expect(run(newTribe(7), 400)).not.toEqual({ ...run(newTribe(8), 400), seed: 7 });
  });

  it("dân số chỉ đổi vì sinh, chết, chết đói và lưu dân; mọi số đều nguyên không âm", () => {
    const t = newTribe(3);
    let before = population(t);
    for (let y = 0; y < 600; y++) {
      if (y === 200) setJobs(t, { farm: 20, gather: 30, build: 40, guard: 10 }); // ép thiếu ăn
      if (y === 260) setJobs(t, undefined);
      const r = stepYear(t), now = population(t);
      expect(now - before).toBe(r.births + r.wanderers - r.died - r.starved);
      expect([...t.people, t.homes, t.food, t.wood, t.stone].every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
      expect(t.named.length).toBeLessThanOrEqual(TIERS[t.tier]!.named);
      before = now;
    }
  });

  it("chia lượt tính bù thế nào cũng ra cùng kết quả", () => {
    const a = newTribe(11), b = newTribe(11);
    expect(advanceTribe(a, 2016)).toBe(84); // 7 ngày thật
    for (let k = 0; k < 288; k++) advanceTribe(b, 7);
    expect(b).toEqual(a);
  });

  it("bỏ ruộng thì chết đói, nhưng lưu dân giữ bộ lạc không tuyệt chủng", () => {
    const t = run(newTribe(5), 100), peak = population(t);
    setJobs(t, { farm: 0, gather: 50, build: 40, guard: 10 });
    let starved = 0;
    for (let k = 0; k < 200; k++) starved += stepYear(t).starved;
    expect(starved).toBeGreaterThan(peak / 2);
    expect(population(t)).toBeLessThan(peak / 2);
    expect(population(t)).toBeGreaterThan(0);
  });

  it("từ chối tỉ lệ nghề sai", () => {
    const t = newTribe(1);
    expect(() => setJobs(t, { farm: 50, gather: 20, build: 20, guard: 20 })).toThrow();
    expect(() => setJobs(t, { farm: 120, gather: -20, build: 0, guard: 0 })).toThrow();
  });

  it("bổ nhiệm chuyển đúng một người từ nhóm sang người có tên và dừng khi hết suất", () => {
    const t = newTribe(2), n = population(t), i = groupIndex(3, 0, 0), group = t.people[i]!;
    const p = appoint(t, 3, 0, 0)!;
    expect(t.year - p.born).toBeGreaterThanOrEqual(25);
    expect(t.year - p.born).toBeLessThan(40);
    expect(t.people[i]).toBe(group - 1);
    expect(population(t)).toBe(n);
    expect(appoint(t, 8, 4, 2)).toBeUndefined(); // nhóm trống
    for (let k = 0; k < 100; k++) appoint(t, 3, 0, 0);
    expect(t.named.length).toBe(TIERS[0]!.named);
    expect(population(t)).toBe(n);
  });

  it("phép chia theo phần triệu đúng trung bình và không vượt số người", () => {
    const rng = new Rng(9);
    let sum = 0;
    for (let k = 0; k < 20000; k++) sum += portion(rng, 3, 100000);
    expect(sum / 20000).toBeGreaterThan(0.28);
    expect(sum / 20000).toBeLessThan(0.32);
    expect(portion(rng, 5, 1_000_000)).toBe(5);
    expect(portion(rng, 0, 500000)).toBe(0);
  });

  it("40 lượt × 60 ngày: không tuyệt chủng, đều lên Tiên triều, mốc lệch không quá 2 lần", () => {
    const reached: number[] = [];
    for (let seed = 1; seed <= 40; seed++) {
      const t = newTribe(seed);
      let at = 0;
      for (let y = 1; y <= 60 * TRIBE_YEARS_PER_DAY; y++) {
        const r = stepYear(t);
        expect(population(t)).toBeGreaterThan(100);
        if (r.tierUp && t.tier === TIERS.length - 1) at = y;
      }
      expect(at).toBeGreaterThan(0);
      expect(realmCounts(t)[REALM.QI]!).toBeGreaterThan(1000);
      expect(population(t)).toBeLessThanOrEqual(50500);
      expect(t.people.length).toBe(GROUPS);
      reached.push(at);
    }
    expect(Math.max(...reached)).toBeLessThanOrEqual(2 * Math.min(...reached));
  });
});

describe("công trình thường và canh gác", () => {
  /** Người chơi nâng mọi thứ ngay khi đủ, không đụng vào nghề. */
  const play = (seed: number, years: number, kinds: number[]) => {
    const t = newTribe(seed); let first = -1;
    for (let y = 0; y < years; y++) { for (const k of kinds) upgrade(t, k); if (stepYear(t).tierUp && t.tier === 2) first = y; }
    return { t, first };
  };
  it("nâng công trình không vượt cấp bộ lạc, không âm kho, cùng seed cùng kết quả", () => {
    const { t } = play(3, 400, [0, 1, 2, 3, 4, 5]);
    expect(t).toEqual(play(3, 400, [0, 1, 2, 3, 4, 5]).t);
    for (const level of t.buildings) expect(level).toBeLessThanOrEqual(t.tier + 1);
    expect(Math.min(t.food, t.wood, t.stone)).toBeGreaterThanOrEqual(0);
    expect(buildBlocked(t, 9)).toBeDefined();
  });
  it("công trình giúp lớn nhanh hơn, và 20 lượt × 60 ngày vẫn không tuyệt chủng", () => {
    let plain = 0, built = 0;
    for (let seed = 1; seed <= 20; seed++) {
      plain += play(seed, 240, []).first; const b = play(seed, 720, [0, 1, 2, 3, 4, 5]); built += b.first;
      expect(b.t.tier).toBeGreaterThanOrEqual(3);
    }
    expect(built).toBeLessThan(plain);
  });
  it("chỉ bị cướp khi canh gác dưới 10%", () => {
    const raids = (guard: number) => { const t = newTribe(4); let n = 0; setJobs(t, { farm: 60, gather: 20, build: 20 - guard, guard }); for (let y = 0; y < 200; y++) if (stepYear(t).raid) n++; return n; };
    expect(raids(10)).toBe(0); expect(raids(0)).toBeGreaterThan(raids(6)); expect(raids(6)).toBeGreaterThan(0);
  });
});

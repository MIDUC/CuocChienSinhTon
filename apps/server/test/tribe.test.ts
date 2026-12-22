import { describe, expect, it } from "vitest";
import { Rng } from "@gameque/shared";
import { BUILDINGS, cellId, cellLevel, isOpen, nearPct, neighbours, pack, parcelAt, sumLand } from "../src/tribe/land.js";
import { forecast, freeze, thaw, tribeView } from "../src/tribe/play.js";
import { startReport } from "../src/tribe/report.js";
import { PARCELS, REALM, TIERS, TRIBE_YEARS_PER_DAY } from "../src/tribe/rules.js";
import { GROUPS, advanceTribe, appoint, groupIndex, newTribe, population, portion, realmCounts, setJobs, stepYear, changeLand, landSum, raidPct, spiritSlots, workers, yields, type Tribe } from "../src/tribe/tribe.js";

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
  }, 30_000);
});

describe("đất và công trình 1 ô", () => {
  /** Người chơi đơn giản: mỗi năm đặt thêm công trình vào ô trống đầu mảnh, xoay vòng các loại, và nâng khi đủ. */
  const KINDS = [37, 145, 181, 255, 505, 507, 578, 721, 470, 73, 147, 182, 685, 435, 829, 471, 38, 542, 469, 865, 39];
  const play = (seed: number, years: number, active: boolean) => {
    const t = newTribe(seed); let second = 0, n = 0;
    for (let y = 1; y <= years; y++) {
      for (let k = 0; active && k < 8; k++) {
        const old = t.cells.findIndex((c) => c && cellLevel(c) <= t.tier && BUILDINGS.get(cellId(c))!.effect !== "cho_o"), at = t.cells.findIndex((c, i) => !c && i % 100 < 40);
        if (old >= 0 ? changeLand(t, { type: "upgrade", cells: [old] }) : at < 0 || changeLand(t, { type: "place", id: KINDS[n++ % KINDS.length]!, cells: [at] })) break;
      }
      if (stepYear(t).tierUp && t.tier === 2) second = y;
    }
    return { t, second };
  };
  it("mảnh đất xếp xoắn ốc, không trùng, ô kề nối qua mép mảnh", () => {
    const at = Array.from({ length: PARCELS.at(-1)! }, (_, n) => parcelAt(n));
    expect(new Set(at.map(String)).size).toBe(30); expect(at.slice(0, 4)).toEqual([[0, 0], [1, 0], [1, 1], [0, 1]]);
    expect(neighbours(9)).toContain(100); // cột cuối mảnh 0 giáp cột đầu mảnh 1
    for (let k = 0; k < 3000; k++) for (const n of neighbours(k)) expect(neighbours(n)).toContain(k);
  });
  it("cộng tác dụng: ô kề cùng ngành được thưởng, Ma kề Phật bị trừ, trùng loại từ cái thứ sáu còn một nửa", () => {
    const cells = Array<number>(100).fill(0), set = (o: Record<number, number>) => cells.map((_, k) => o[k] ? pack(o[k]!, 1) : 0);
    expect(sumLand(set({ 0: 37 })).served["san_luong:luong_thuc"]).toBe(40);
    expect(sumLand(set({ 0: 37, 1: 38 })).served["san_luong:luong_thuc"]).toBe(84);
    expect(nearPct(set({ 0: 793, 1: 757 }), 0, BUILDINGS.get(793)!)).toBe(-25);
    expect(sumLand(set({ 0: 470, 2: 470, 4: 470, 6: 470, 8: 470, 20: 470, 22: 470 })).served["kho:luong_thuc"]).toBe(240);
    expect(sumLand(set({ 0: 1, 1: 2 })).homes).toBe(20);
    // Loại lo mọi tài nguyên (Kho Lều) tính một nửa cho từng tài nguyên; tài nguyên chưa có trong game thì chưa xây được.
    expect(sumLand(set({ 0: 469 })).served).toEqual({ "kho:luong_thuc": 20, "kho:go": 20, "kho:da": 20 });
    expect([37, 469, 506, 326].map((id) => isOpen(BUILDINGS.get(id)!))).toEqual([true, true, false, false]);
  });
  it("thao tác hỏng thì không đổi gì; dời là đổi chỗ; dỡ hoàn một nửa", () => {
    const t = newTribe(1), copy = structuredClone(t);
    expect(changeLand(t, { type: "place", id: 37, cells: [0, 1, 2, 3, 4, 5, 6] })).toContain("Chưa đủ");
    expect(changeLand(t, { type: "place", id: 37, cells: [0, 0] })).toBeDefined();
    expect(t).toEqual(copy);
    expect(changeLand(t, { type: "place", id: 37, cells: [0] })).toBeUndefined();
    const home = t.cells[99]!; expect(changeLand(t, { type: "move", from: 0, to: 99 })).toBeUndefined();
    expect([t.cells[0], t.cells[99]]).toEqual([home, pack(37, 1)]);
    expect(changeLand(t, { type: "demolish", cells: [0] })).toBeUndefined(); expect(t.homes).toBe(290);
  });
  it("cấp công trình không vượt cấp bộ lạc, chỗ ở luôn khớp với các ô, cùng seed cùng kết quả", () => {
    const { t } = play(3, 400, true);
    expect(t).toEqual(play(3, 400, true).t);
    expect(t.cells.length).toBe(PARCELS[t.tier]! * 100);
    for (const c of t.cells) if (c) expect(cellLevel(c)).toBeLessThanOrEqual(t.tier + 1);
    expect(t.homes).toBe(sumLand(t.cells).homes);
    expect(Math.min(t.food, t.wood, t.stone, t.work)).toBeGreaterThanOrEqual(0);
    expect(spiritSlots(t)).toBeGreaterThan(TIERS[t.tier]!.spirit); expect(landSum(t).served["tu_vong"]).toBeGreaterThan(0);
  });
  it("biết xây thì lớn nhanh hơn để mặc quản sự, và 5 lượt × 40 ngày không tuyệt chủng", () => {
    let plain = 0, built = 0;
    for (let seed = 1; seed <= 5; seed++) {
      plain += play(seed, 240, false).second; const b = play(seed, 480, true); built += b.second;
      expect(b.t.tier).toBeGreaterThanOrEqual(3);
    }
    expect(built).toBeGreaterThan(0); expect(built).toBeLessThan(plain);
  }, 30_000);
  it("dự tính trên màn hình khớp với công thức mô phỏng; lưu JSON rồi nạp lại còn nguyên", () => {
    const { t } = play(9, 150, true), s = { accountId: "", name: "Thử", tribe: t, lastYearAt: 0, report: startReport(t), version: 1 };
    for (const jobs of [{ farm: 50, gather: 20, build: 25, guard: 5 }, { farm: 0, gather: 90, build: 10, guard: 0 }]) {
      setJobs(t, jobs); const y = yields(t, jobs), of = (pct: number, each: number) => Math.floor(Math.floor((workers(t) * pct) / 100) * each / 100), f = forecast(tribeView(s, 0).plan, jobs);
      expect(f).toEqual({ food: of(jobs.farm, y.farm), wood: of(jobs.gather, y.wood), stone: of(jobs.gather, y.stone), work: of(jobs.build, y.build), raid: raidPct(t, jobs.guard) });
    }
    expect(thaw(freeze(s))).toEqual(s);
  });
  it("chỉ bị cướp khi canh gác dưới 10%", () => {
    const raids = (guard: number) => { const t = newTribe(4); let n = 0; setJobs(t, { farm: 60, gather: 20, build: 20 - guard, guard }); for (let y = 0; y < 200; y++) if (stepYear(t).raid) n++; return n; };
    expect(raids(10)).toBe(0); expect(raids(0)).toBeGreaterThan(raids(6)); expect(raids(6)).toBeGreaterThan(0);
  });
});

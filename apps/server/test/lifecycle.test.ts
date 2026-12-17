import { describe, expect, it } from "vitest";
import { ADULT_AGE_TICKS, COUNTER_KEYS, Rng, STAT_INDEX as S } from "@gameque/shared";
import { config as cfg } from "../src/config.js";
import {
  FLAG, STORE_TICKS, addSpecies, advance, breed, capacityUsed, emptyTerritory, founder,
  makeTile, randomSpeciesTemplate, recalc, runTick,
} from "../src/sim/index.js";

/** Loài không đột biến, đủ ăn, chắc chắn sinh khi mọi điều kiện được đáp ứng. */
function breedingScenario(seed = 1, count = 1, paired = false) {
  const rng = new Rng(seed);
  const t = emptyTerritory(seed);
  t.tiles.push(makeTile(cfg, 1, "DONG_CO"));
  const tpl = randomSpeciesTemplate(cfg, rng, { diet: "TA001", bodyPlan: "HT039" });
  tpl.sexMode = paired ? "DUC_CAI" : "VO_TINH";
  // Chỉ giữ gene ăn và giới tính để kích thước không lệch theo seed cá thể.
  tpl.slotGenes = ["TA001", paired ? "SS002" : "SS004"];
  tpl.specialty = [];
  tpl.hidden = [];
  tpl.base[S.FER] = 100000;
  tpl.base[S.MUT] = 0;
  tpl.base[S.SIZ] = 200;
  tpl.base[S.LIF] = 100000;
  const sp = addSpecies(t, "Loài kiểm thử", tpl);
  for (let n = 0; n < count; n++) {
    const ind = founder(cfg, t, sp, tpl, rng);
    ind.age = ADULT_AGE_TICKS;
    ind.store = ind.stats[S.FOOD]! * STORE_TICKS;
    t.individuals.push(ind);
  }
  return { t, sp, rng };
}

describe("giới hạn sinh sản", () => {
  it("không sinh nếu chỗ trống nhỏ hơn kích thước con non, không tăng bộ đếm hay mã cá thể", () => {
    const { t, sp } = breedingScenario();
    const size = t.individuals[0]!.stats[S.SIZ]!;
    t.tiles[0]!.capacity = size * 2 - 1;
    const nextId = t.nextId;
    const report = runTick(cfg, t);
    expect(report.births).toBe(0);
    expect(sp.born).toBe(0);
    expect(t.nextId).toBe(nextId);
    expect(t.individuals[0]!.counters[COUNTER_KEYS.indexOf("offspring")]).toBe(0);
    expect(capacityUsed(t)).toBeLessThanOrEqual(t.tiles[0]!.capacity);
  });

  it("cho sinh khi chỗ trống vừa đủ", () => {
    const { t, sp } = breedingScenario();
    t.tiles[0]!.capacity = t.individuals[0]!.stats[S.SIZ]! * 2;
    expect(runTick(cfg, t).births).toBe(1);
    expect(sp.born).toBe(1);
    expect(t.individuals.map((i) => i.id)).toEqual([1, 2]);
    expect(capacityUsed(t)).toBe(t.tiles[0]!.capacity);
  });

  it("kiểm tra kích thước thực của con theo gene và seed, kể cả biên vừa đủ và thiếu 0,01", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const worlds = [0, 1, 2].map(() => {
        const world = breedingScenario(seed);
        const parent = world.t.individuals[0]!;
        parent.genes.push({ code: "HT001", tier: 1, hidden: false }); // SIZ có biến động theo seed
        recalc(cfg, world.sp, parent);
        return { ...world, parent };
      });
      const [unlimited, exact, small] = worlds;
      const child = breed(cfg, unlimited!.t, unlimited!.sp, unlimited!.parent, null, new Rng(seed));
      const size = child.stats[S.SIZ]!;
      expect(breed(cfg, exact!.t, exact!.sp, exact!.parent, null, new Rng(seed), size)).toEqual(child);
      const nextId = small!.t.nextId;
      expect(breed(cfg, small!.t, small!.sp, small!.parent, null, new Rng(seed), size - 1)).toBeNull();
      expect(small!.sp.born).toBe(0);
      expect(small!.t.nextId).toBe(nextId);
    }
  });

  it("nhiều con cùng sinh vẫn không vượt sức chứa", () => {
    const { t } = breedingScenario(2, 4);
    t.tiles[0]!.capacity = capacityUsed(t) + t.individuals[0]!.stats[S.SIZ]! * 2;
    expect(runTick(cfg, t).births).toBe(2);
    expect(capacityUsed(t)).toBe(t.tiles[0]!.capacity);
  });

  it("con đực đã tắt sinh sản không được chọn làm bạn phối", () => {
    const { t } = breedingScenario(3, 2, true);
    const [female, male] = t.individuals;
    female!.genes.find((g) => /^SS00[12]$/.test(g.code))!.code = "SS002";
    male!.genes.find((g) => /^SS00[12]$/.test(g.code))!.code = "SS001";
    male!.flags &= ~FLAG.BREED;
    expect(runTick(cfg, t).births).toBe(0);
    male!.flags |= FLAG.BREED;
    expect(runTick(cfg, t).births).toBe(1);
  });

  it("lưỡng tính vẫn tự thụ được khi không có bạn phối bật sinh sản", () => {
    const { t, sp } = breedingScenario(4, 2);
    sp.sexMode = "LUONG_TINH";
    for (const ind of t.individuals) ind.genes.find((g) => g.code === "SS004")!.code = "SS003";
    const disabled = t.individuals[1]!;
    disabled.flags &= ~FLAG.BREED;
    expect(runTick(cfg, t).births).toBe(1);
    expect(disabled.counters[COUNTER_KEYS.indexOf("offspring")]).toBe(0);
  });

  it("cùng seed cho cùng lãnh thổ và báo cáo qua nhiều nhịp", () => {
    const a = breedingScenario(5, 4).t;
    const b = breedingScenario(5, 4).t;
    const reportsA: unknown[] = [];
    const reportsB: unknown[] = [];
    advance(cfg, a, 200, (r) => reportsA.push(r));
    advance(cfg, b, 200, (r) => reportsB.push(r));
    expect(reportsA).toEqual(reportsB);
    expect(a).toEqual(b);
  });
});

describe("thức ăn dự trữ", () => {
  it("dùng dự trữ đúng nhu cầu mỗi nhịp trước khi bắt đầu đói", () => {
    const { t } = breedingScenario();
    t.tiles = [makeTile(cfg, 1, "SA_MAC")];
    const ind = t.individuals[0]!;
    ind.flags &= ~FLAG.BREED;
    const need = ind.stats[S.FOOD]!;
    ind.store = need * 2;
    runTick(cfg, t);
    expect(ind.store).toBe(need);
    expect(ind.hunger).toBe(0);
    runTick(cfg, t);
    expect(ind.store).toBe(0);
    expect(ind.hunger).toBe(0);
    runTick(cfg, t);
    expect(ind.hunger).toBe(1);
  });

  it("không lấy thừa thức ăn khi bụng đã đầy", () => {
    const { t } = breedingScenario();
    const ind = t.individuals[0]!;
    ind.flags &= ~FLAG.BREED;
    const tile = t.tiles[0]!;
    const foodBefore = tile.res.CO;
    const storeBefore = ind.store;
    runTick(cfg, t);
    expect(ind.store).toBe(storeBefore);
    expect(tile.res.CO).toBe(foodBefore - ind.stats[S.FOOD]!);
  });
});

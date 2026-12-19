import { describe, expect, it } from "vitest";
import { ADULT_AGE_TICKS, Rng, STAGE, STAT_INDEX as S, TICKS_PER_YEAR } from "@gameque/shared";
import { config as cfg } from "../src/config.js";
import { FLAG, addSpecies, emptyTerritory, founder, makeTile, randomSpeciesTemplate, runTick } from "../src/sim/index.js";
import { MEAT_PER_PREY, STOCK_YEARS, foodState, needPerYear, tileSupply, yearlyProducts } from "../src/sim/food.js";
import { yearlyXp } from "../src/sim/tick.js";
import { newGame } from "../src/game/world.js";
import { applyCommand } from "../src/game/economy.js";

/** Đàn trên một ô cỏ: FOOD = 1,00, đã trưởng thành, sống lâu để không chết già trong test. */
function herd(diet: string, n: number, seed = 1, t = emptyTerritory(seed)) {
  const rng = new Rng(seed);
  if (!t.tiles.length) t.tiles.push(makeTile(cfg, 1, "DONG_CO"));
  const tpl = randomSpeciesTemplate(cfg, rng, { diet, bodyPlan: "HT039" });
  tpl.sexMode = "VO_TINH"; tpl.slotGenes = [diet, "SS004"]; tpl.specialty = []; tpl.hidden = [];
  tpl.base[S.FOOD] = 100; tpl.base[S.FER] = 100000; tpl.base[S.MUT] = 0; tpl.base[S.SIZ] = 100; tpl.base[S.LIF] = 100000;
  const sp = addSpecies(t, diet, tpl);
  for (let k = 0; k < n; k++) { const i = founder(cfg, t, sp, tpl, rng); i.age = ADULT_AGE_TICKS * 2; i.stats[S.FOOD] = 100; t.individuals.push(i); }
  t.tiles[0]!.capacity = 100000;
  return { t, sp };
}

describe("nguồn thức ăn theo năm (T29)", () => {
  it("một ô cỏ cho 100 cỏ/năm, đủ nuôi đúng 10 con ăn cỏ", () => {
    const { t } = herd("TA001", 10);
    expect(tileSupply(cfg, t.tiles[0]!, t.individuals).CO).toBe(100 * 100);
    expect(needPerYear(t.individuals[0]!)).toBe(10 * 100);
    expect([...foodState(cfg, t.tiles[0]!, t.individuals).fed.values()].every((v) => v === 100)).toBe(true);
    const more = herd("TA001", 11).t;
    expect([...foodState(cfg, more.tiles[0]!, more.individuals).fed.values()].every((v) => v === 90)).toBe(true);
  });
  it("10 con ăn cỏ cung cấp 50 thịt/năm, nuôi đủ 5 con ăn thịt; con thứ 6 thì thiếu", () => {
    const { t } = herd("TA001", 10);
    herd("TA006", 5, 2, t);
    const st = foodState(cfg, t.tiles[0]!, t.individuals);
    expect(st.supply.THIT).toBe(10 * MEAT_PER_PREY * 100);
    expect(Math.min(...st.fed.values())).toBe(100);
    herd("TA006", 1, 3, t);
    expect(Math.min(...foodState(cfg, t.tiles[0]!, t.individuals).fed.values())).toBeLessThan(100);
  });
  it("cầu vượt cung thì không đẻ; còn dư thì sinh đến khi vừa đủ; cùng seed cùng kết quả", () => {
    const run = (seed: number) => {
      const { t, sp } = herd("TA001", 4, seed);
      for (let k = 0; k < TICKS_PER_YEAR * 3; k++) runTick(cfg, t);
      return { n: t.individuals.length, born: sp.born, ids: t.individuals.map((i) => i.id) };
    };
    const a = run(5);
    expect(a.born).toBeGreaterThan(0);
    expect(a.n).toBeLessThanOrEqual(12); // 10 con trưởng thành vừa đủ, thêm vài con non ăn nửa suất
    expect(run(5)).toEqual(a);
    const full = herd("TA001", 12, 6);
    for (let k = 0; k < TICKS_PER_YEAR; k++) runTick(cfg, full.t);
    expect(full.sp.born).toBe(0);
  });
  it("kinh nghiệm theo năm: no đủ, con non học nhanh, có cha mẹ và tổ thì thêm", () => {
    const { t } = herd("TA001", 1);
    const i = t.individuals[0]!; i.stats[S.WRK] = 0;
    expect(yearlyXp(i, STAGE.ADULT, 100, 0, [])).toBe(100);
    expect(yearlyXp(i, STAGE.ADULT, 50, 0, [])).toBe(50);
    expect(yearlyXp(i, STAGE.JUVENILE, 100, 0, [50])).toBe(225);
    expect(yearlyXp(i, STAGE.ELDER, 100, 2, [])).toBe(72);
  });
  it("người chơi thả bớt cá thể khỏi đàn: trang bị về kho", () => {
    const now = 1800000000000, g = newGame("p", "p", "P", 41, now);
    const victim = g.world.individuals[0]!; victim.equip = ["TB001"];
    const before = g.world.stash.get("TB001") ?? 0, n = g.world.individuals.length;
    applyCommand(g, { type: "release", ids: [victim.id] }, now);
    expect(g.world.individuals.length).toBe(n - 1);
    expect(g.world.stash.get("TB001")).toBe(before + 1);
    expect(() => applyCommand(g, { type: "release", ids: [victim.id] }, now)).toThrow();
  });
  it("mỗi kiểu ăn có đóng góp riêng: ăn thịt giữ đồng cỏ và cho tinh chất gene, ăn khoáng cho đá", () => {
    const { t } = herd("TA001", 10);
    const before = tileSupply(cfg, t.tiles[0]!, t.individuals).CO;
    herd("TA006", 4, 2, t);
    expect(tileSupply(cfg, t.tiles[0]!, t.individuals).CO).toBe(Math.floor((before * 120) / 100));
    herd("TA002", 2, 3, t);
    for (const i of t.individuals) i.hunger = 0;
    const p = yearlyProducts(cfg, t.individuals);
    expect(p).toEqual({ DNA: 4 * 50, STONE: 2 * 100, faith: 0 });
  });
  it("ăn không hết thì cộng dồn vào kho; năm thiếu lấy kho ra bù; kho có trần", () => {
    const { t, sp } = herd("TA001", 5); // cần 50, có 100 cỏ/năm
    for (const i of t.individuals) i.flags &= ~FLAG.BREED; // tắt sinh sản để chỉ xem kho
    for (let k = 0; k < TICKS_PER_YEAR; k++) runTick(cfg, t);
    const stock = t.tiles[0]!.stock![0]!;
    expect(stock).toBeGreaterThan(4500); // dư ~50 cỏ một năm
    expect(stock).toBeLessThanOrEqual(5000);
    herd("TA001", 10, 2, t); // giờ 15 con cần 150 > 100: kho bù nên vẫn no
    for (const i of t.individuals) i.flags &= ~FLAG.BREED;
    runTick(cfg, t);
    expect(t.individuals.every((i) => i.hunger === 0)).toBe(true);
    expect(t.tiles[0]!.stock![0]!).toBeLessThan(stock);
    t.tiles[0]!.stock = [10 ** 9, 0, 0, 0, 0, 0];
    runTick(cfg, t);
    expect(t.tiles[0]!.stock![0]!).toBeLessThanOrEqual(100 * 100 * STOCK_YEARS);
    expect(sp.born).toBe(0);
  });
});

import { expect, it } from "vitest";
import { TICKS_PER_YEAR } from "@gameque/shared";
import { config, MATERIALS } from "../src/config.js";
import { newGame, worldTick } from "../src/game/world.js";
import { applyCommand } from "../src/game/economy.js";
import { inspectIndividual, snapshot } from "../src/game/view.js";
import { materialsOf, yearlyMaterials } from "../src/sim/materials.js";
import { RECIPES } from "../src/config.js";
import { pveLoot } from "../src/game/combat.js";
import { Rng } from "@gameque/shared";

const fresh = () => newGame("vl", "vl", "Đàn thử", 7919, 0);
function sample(...codes: string[]) {
  const ind = fresh().world.individuals[0]!;
  ind.genes = codes.map(code => ({ code, tier: 1, hidden: false }));
  return ind;
}

it("đủ 21 vật liệu và tự lấy toàn bộ gene huyền thoại", () => {
  expect(MATERIALS.size).toBe(21);
  // Chỉ gene HY độ hiếm Huyền thoại: gene Sử thi như Kẻ chịu đói lan khắp đàn làm tinh hoa quá dễ kiếm.
  expect(MATERIALS.get("VL021")!.genes).toEqual([...config.genes.values()].filter(g => g.code.startsWith("HY") && g.rarity === "Huyền thoại").map(g => g.code));
  expect(MATERIALS.get("VL021")!.genes).not.toContain("HY031");
});

it("lông dày và lông xù chỉ cho một lông thú, nhận ra gene ẩn đổi tại chỗ", () => {
  const i = sample("PT007");
  expect(materialsOf(config, i)).toEqual(["VL001"]);
  i.genes.push({ code: "NH037", tier: 1, hidden: false });
  expect(yearlyMaterials(config, [i]).get("VL001")).toBe(100);
  for (const g of i.genes) g.hidden = true;
  expect(materialsOf(config, i)).toEqual([]);
  i.genes[0]!.hidden = false;
  expect(materialsOf(config, i)).toEqual(["VL001"]);
});

it("cộng hai nửa khẩu phần trước khi làm tròn, cộng quặng ngoài gene", () => {
  const i = sample("PT007", "PT010", "TA002");
  i.hunger = 1;
  expect(yearlyMaterials(config, [i])).toEqual(new Map([["VL001", 50], ["VL012", 100]]));
  expect(yearlyMaterials(config, [i, structuredClone(i)]).get("VL001")).toBe(100);
  const g = fresh();
  g.world.individuals = [i];
  expect(snapshot(g, 0).materialsPerYear).toEqual({VL001: 0.5, VL012: 1});
});

it("thả trả hai đơn vị mỗi loại kể cả khi đói, không tặng thêm quặng do kiểu ăn", () => {
  const g = fresh(), i = sample("PT007", "NH037", "TA002", "CB020");
  i.hunger = 1;
  g.world.individuals = [i];
  expect(inspectIndividual(g, i.id)!.materials.sort()).toEqual(["VL001", "VL006"]);
  applyCommand(g, {type:"release", ids:[i.id]}, 0);
  expect(g.world.stash.get("VL001")).toBe(2);
  expect(g.world.stash.get("VL006")).toBe(2);
  expect(g.world.stash.has("VL012")).toBe(false);
});

it("cùng seed sau ba năm cho cùng kho và chỉ nhập phần nguyên cuối năm", () => {
  function harvest() {
    const g = fresh(), totals = new Map<string, number>();
    for (let n = 1; n <= 3 * TICKS_PER_YEAR; n++) {
      worldTick(g, n);
      if (n % TICKS_PER_YEAR === 0) {
        for (const [code, qty] of yearlyMaterials(config, g.world.individuals)) {
          if (qty >= 100) totals.set(code, (totals.get(code) ?? 0) + Math.floor(qty / 100));
        }
      }
      expect(new Map([...g.world.stash].filter(([code]) => code.startsWith("VL")))).toEqual(totals);
    }
    expect(totals.get("VL012")).toBeGreaterThan(0);
    return totals;
  }
  expect(harvest()).toEqual(harvest());
});

it("vật liệu nào cũng có công thức dùng tới", () => {
  const used = new Set([...RECIPES.values()].flatMap(r => Object.keys(r.cost)));
  for (const code of MATERIALS.keys()) expect(used, code).toContain(code);
});

it("thắng ải rơi vật liệu theo gene địch, cùng seed cùng kết quả", () => {
  expect(pveLoot(["VL003", "VL021"], 1, false, new Rng(1))).toEqual([["VL003", 1], ["VL021", 1]]);
  expect(pveLoot(["VL007"], 12, true, new Rng(1))).toEqual([["VL007", 15]]);
  const a = pveLoot([], 5, false, new Rng(42)), b = pveLoot([], 5, false, new Rng(42));
  expect(a).toEqual(b);
  expect(a).toHaveLength(1);
  expect(a[0]![0]).not.toBe("VL021");
  expect(MATERIALS.has(a[0]![0])).toBe(true);
});

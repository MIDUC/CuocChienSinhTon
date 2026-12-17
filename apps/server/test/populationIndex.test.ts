import { describe, expect, it } from "vitest";
import { Rng, type GeneRef } from "@gameque/shared";
import { PopulationIndex } from "../src/sim/populationIndex.js";
import { dietOf } from "../src/sim/diet.js";
import { config as cfg } from "../src/config.js";

describe("chỉ mục con mồi", () => {
  it("khớp mảng lọc theo thứ tự gốc sau nhiều lần chết, kể cả loài không tồn tại", () => {
    const rng = new Rng(19);
    const items = Array.from({ length: 300 }, (_, id) => ({ id, species: rng.int(12) }));
    const index = new PopulationIndex(items, (i) => i.species);
    const removed = new Set<number>();
    for (let n = 0; n < 30; n++) {
      const item = rng.pick(items);
      index.remove(item);
      index.remove(item); // xóa lặp không làm sai bộ đếm
      removed.add(item.id);
      for (let species = 0; species <= 12; species++) {
        const expected = items.filter((i) => !removed.has(i.id) && i.species !== species);
        expect(index.countExcluding(species)).toBe(expected.length);
        for (let rank = 0; rank < expected.length; rank++) expect(index.atExcluding(species, rank)).toBe(expected[rank]);
      }
    }
  });
  it("đàn chỉ có một loài hoặc rỗng không có mồi hợp lệ", () => {
    const index = new PopulationIndex([1, 2], () => 7);
    expect(index.countExcluding(7)).toBe(0);
    expect(() => index.atExcluding(7, 0)).toThrow(RangeError);
    expect(new PopulationIndex<number>([], () => 1).countExcluding(2)).toBe(0);
  });
});

describe("cache chế độ ăn", () => {
  it("cập nhật khi gene đổi mã, bị ẩn, thêm hoặc xóa tại chỗ", () => {
    const genes: GeneRef[] = [{ code: "TA001", tier: 1, hidden: false }];
    expect(dietOf(cfg, genes)).toEqual([{ source: "CO", eff: 100 }]);
    genes[0]!.code = "TA006";
    expect(dietOf(cfg, genes)).toEqual([{ source: "THIT", eff: 100 }]);
    genes[0]!.hidden = true;
    expect(dietOf(cfg, genes)).toEqual([]);
    genes.push({ code: "TA001", tier: 1, hidden: false });
    expect(dietOf(cfg, genes)).toEqual([{ source: "CO", eff: 100 }]);
    genes.splice(1);
    expect(dietOf(cfg, genes)).toEqual([]);
  });
  it("không dùng nhầm dữ liệu giữa hai cấu hình", () => {
    const genes = [{ code: "TA001", tier: 1, hidden: false }];
    const other = { ...cfg, sim: { ...cfg.sim, diets: { ...cfg.sim.diets, TA001: [{ source: "CO" as const, eff: 50 }] } } };
    expect(dietOf(cfg, genes)[0]!.eff).toBe(100);
    expect(dietOf(other, genes)[0]!.eff).toBe(50);
    expect(dietOf(cfg, genes)[0]!.eff).toBe(100);
  });
});

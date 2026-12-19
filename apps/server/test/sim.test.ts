import { describe, expect, it } from "vitest";
import { Rng, STAT_INDEX as S, TICK_MS, effectiveGenes } from "@gameque/shared";
import { config as cfg } from "../src/config.js";
import {
  FLAG, addSpecies, advance, breed, capacityTotal, capacityUsed, catchUp, emptyTerritory, founder, makeTerritory,
  makeTile, mutate, randomSpeciesTemplate, runTick, slotOf, xpToNext, equipItem, unequipItem, recalc,
} from "../src/sim/index.js";

const scenario = (seed: number) =>
  makeTerritory(cfg, seed, ["DONG_CO", "DONG_CO", "RUNG", "HO"], [
    { name: "A", diet: "TA001", count: 12 },
    { name: "B", diet: "TA001", count: 12 },
    { name: "S", diet: "TA006", count: 4 },
  ], 3);

const snapshot = (t: ReturnType<typeof scenario>) =>
  t.individuals.map((i) => [i.id, i.level, i.xp, i.age, i.genes.map((g) => g.code).join(",")].join("|")).join("\n");

describe("loài và cá thể", () => {
  it("cá thể sáng lập có đủ mỗi khe gene nền đúng 1 gene", () => {
    const rng = new Rng(1);
    for (let s = 0; s < 20; s++) {
      const t = emptyTerritory(s);
      const tpl = randomSpeciesTemplate(cfg, rng);
      const sp = addSpecies(t, "x", tpl);
      const ind = founder(cfg, t, sp, tpl, rng);
      const slots = ind.genes.map((g) => slotOf(cfg, g.code)).filter((i) => i >= 0);
      expect(slots.sort((a, b) => a - b)).toEqual(cfg.sim.slots.map((_, i) => i));
    }
  });

  it("con sinh ra cũng đủ khe, gene đặc trưng trong 10–30", () => {
    const rng = new Rng(2);
    const t = emptyTerritory(2);
    const tpl = randomSpeciesTemplate(cfg, rng, { diet: "TA001" });
    const sp = addSpecies(t, "x", tpl);
    for (let k = 0; k < 50; k++) {
      const a = founder(cfg, t, sp, tpl, rng);
      const b = founder(cfg, t, sp, tpl, rng);
      const c = breed(cfg, t, sp, a, b, rng);
      const slots = c.genes.map((g) => slotOf(cfg, g.code)).filter((i) => i >= 0);
      expect(new Set(slots).size).toBe(cfg.sim.slots.length);
      const special = c.genes.filter((g) => slotOf(cfg, g.code) < 0 && !g.hidden).length;
      expect(special).toBeGreaterThanOrEqual(10);
      expect(special).toBeLessThanOrEqual(30 + 1); // +1: đột biến có thể thêm 1 gene
    }
  });

  it("gene lặn nhận từ một bên thì ẩn", () => {
    const rng = new Rng(3);
    const t = emptyTerritory(3);
    const tpl = randomSpeciesTemplate(cfg, rng);
    const sp = addSpecies(t, "x", tpl);
    let hiddenSeen = 0;
    for (let k = 0; k < 40; k++) {
      const a = founder(cfg, t, sp, tpl, rng);
      const b = founder(cfg, t, sp, tpl, rng);
      a.genes.push({ code: "SS017", tier: 1, hidden: false }); // Vô sinh, chỉ bên a
      const c = breed(cfg, t, sp, a, b, rng);
      const g = c.genes.find((x) => x.code === "SS017");
      if (g) {
        expect(g.hidden).toBe(true);
        hiddenSeen++;
      }
    }
    expect(hiddenSeen).toBeGreaterThan(0);
  });

  it("đột biến đổi bậc giữ gene trong cùng dòng", () => {
    const genes = [{ code: "HT005", tier: 1, hidden: false }]; // Thân cao
    const rng = new Rng(9);
    for (let k = 0; k < 30; k++) mutate(cfg, genes, rng);
    for (const g of genes) expect(cfg.genes.has(g.code)).toBe(true);
  });
});

describe("dáng cơ thể, màu, nét dáng", () => {
  it("mỗi con có đúng 1 dáng cơ thể và 1 màu, loài mới có đủ các dáng", () => {
    const rng = new Rng(21);
    const plans = new Set<string>();
    const dang = cfg.sim.slots.find((s) => s.name === "Dáng cơ thể")!.codes;
    const mau = cfg.sim.slots.find((s) => s.name === "Màu")!.codes;
    for (let s = 0; s < 200; s++) {
      const t = emptyTerritory(s);
      const tpl = randomSpeciesTemplate(cfg, rng);
      const sp = addSpecies(t, "x", tpl);
      const ind = founder(cfg, t, sp, tpl, rng);
      expect(ind.genes.filter((g) => dang.includes(g.code)).length).toBe(1);
      expect(ind.genes.filter((g) => mau.includes(g.code)).length).toBe(1);
      plans.add(ind.genes.find((g) => dang.includes(g.code))!.code);
    }
    expect([...plans].sort()).toEqual([...dang].sort());
  });

  it("nét dáng con non nằm giữa cha mẹ ± drift, trong giới hạn", () => {
    const rng = new Rng(22);
    const t = emptyTerritory(22);
    const tpl = randomSpeciesTemplate(cfg, rng);
    const sp = addSpecies(t, "x", tpl);
    const a = founder(cfg, t, sp, tpl, rng);
    const b = founder(cfg, t, sp, tpl, rng);
    a.look[0] = 0;
    b.look[0] = 30;
    for (let k = 0; k < 30; k++) {
      const c = breed(cfg, t, sp, a, b, rng);
      expect(c.look[0]).toBeGreaterThanOrEqual(12);
      expect(c.look[0]).toBeLessThanOrEqual(18);
    }
  });
});

describe("nhịp", () => {
  it("cùng seed cho cùng kết quả", () => {
    const a = scenario(42);
    const b = scenario(42);
    advance(cfg, a, 200);
    advance(cfg, b, 200);
    expect(snapshot(a)).toBe(snapshot(b));
    expect(a.faith).toBe(b.faith);
  });

  it("không vượt sức chứa vì sinh sản", () => {
    const t = scenario(5);
    advance(cfg, t, 300, (r, tt) => {
      if (r.births > 0) expect(capacityUsed(tt)).toBeLessThanOrEqual(capacityTotal(tt));
    });
  });

  it("không có thức ăn thì không đẻ, không hồi máu nhưng không chết đói (T29)", () => {
    const t = emptyTerritory(1);
    t.tiles.push(makeTile(cfg, 1, "SA_MAC")); // không có cỏ
    const rng = new Rng(1);
    const tpl = randomSpeciesTemplate(cfg, rng, { diet: "TA001" });
    const sp = addSpecies(t, "x", tpl);
    for (let i = 0; i < 5; i++) t.individuals.push(founder(cfg, t, sp, tpl, rng));
    for (const i of t.individuals) i.hp = 1;
    advance(cfg, t, 30);
    expect(sp.born).toBe(0);
    expect(sp.deaths.starve).toBe(0);
    expect(t.individuals.every((i) => i.hp === 1 && i.hunger > 0)).toBe(true);
  });

  it("già thì chết", () => {
    const t = scenario(7);
    const ind = t.individuals[0]!;
    ind.age = Math.floor((ind.stats[S.LIF]! * 18) / 100);
    const id = ind.id;
    runTick(cfg, t);
    expect(t.individuals.some((i) => i.id === id)).toBe(false);
  });

  it("sống thì có kinh nghiệm, lên cấp theo bảng", () => {
    const t = scenario(8);
    advance(cfg, t, 72);
    expect(t.individuals.some((i) => i.level > 1)).toBe(true);
    expect(xpToNext(1)).toBe(50);
    expect(xpToNext(4)).toBe(400);
  });

  it("săn mồi giết được con loài khác, không ăn anh hùng/con được bảo vệ", () => {
    const t = scenario(9);
    const protect = () => t.individuals.forEach((i) => i.speciesId !== 3 && (i.flags |= FLAG.PROTECTED));
    protect();
    advance(cfg, t, 50, protect); // con non sinh ra cũng được bảo vệ
    const sp1 = t.species.get(1)!;
    const sp2 = t.species.get(2)!;
    expect(sp1.deaths.hunted + sp2.deaths.hunted).toBe(0);
  });

  it("tính bù offline chạy đúng số nhịp", () => {
    const t = scenario(10);
    const n = catchUp(cfg, t, 0, 10 * TICK_MS + 1000);
    expect(n).toBe(10);
    expect(t.tick).toBe(10);
  });

  it("gene hiệu lực của mọi cá thể đều hợp lệ sau nhiều năm", () => {
    const t = scenario(11);
    advance(cfg, t, 72 * 3);
    for (const i of t.individuals) expect(effectiveGenes(cfg, i.genes).length).toBeGreaterThan(0);
  });
});

describe("trang bị", () => {
  it("vũ khí nào cũng có loại; cùng loại thì cùng đòn, cùng cách đeo; đòn mở đúng bằng món", () => {
    const weapons = [...cfg.equipment.values()].filter((e) => e.slot === "vu_khi");
    const byKind = new Map<string, typeof weapons>();
    for (const w of weapons) {
      expect(w.kind, w.code).toBeTruthy();
      byKind.set(w.kind!, [...(byKind.get(w.kind!) ?? []), w]);
      expect(cfg.sim.attacks!.find((a) => a.id === w.attack)!.genes).toContain(w.code);
    }
    for (const [, list] of byKind) {
      expect(new Set(list.map((w) => w.attack)).size).toBe(1);
      expect(new Set(list.map((w) => JSON.stringify(w.needs))).size).toBe(1);
    }
    expect(byKind.get("kiem")!.length).toBeGreaterThanOrEqual(4);
  });
  it("đeo từ kho thì chỉ số tăng, đổi món cùng ô thì món cũ về kho", () => {
    const rng = new Rng(9);
    const t = emptyTerritory(9);
    const tpl = randomSpeciesTemplate(cfg, rng, { bodyPlan: "HT039" });
    const sp = addSpecies(t, "x", tpl);
    const ind = founder(cfg, t, sp, tpl, rng);
    ind.level = 6;
    recalc(cfg, sp, ind);
    t.stash.set("TB005", 1).set("TB002", 1);
    const atk0 = ind.stats[S.ATK]!;
    expect(equipItem(cfg, t, ind, "TB005")).toBeNull();
    expect(ind.stats[S.ATK]! - atk0).toBeGreaterThanOrEqual(600);
    expect(equipItem(cfg, t, ind, "TB002")).toBeNull(); // cùng ô vũ khí: Kiếm sắt về kho
    expect(ind.equip).toEqual(["TB002"]);
    expect(t.stash.get("TB005")).toBe(1);
    expect(unequipItem(cfg, t, ind, "TB002")).toBe(true);
    expect(ind.stats[S.ATK]).toBe(atk0);
    expect(equipItem(cfg, t, ind, "TB099")).toMatch(/Kho/);
  });
});

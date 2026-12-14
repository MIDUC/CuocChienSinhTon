import { describe, expect, it } from "vitest";
import stats from "../../../config/stats.json";
import genes from "../../../config/genes.json";
import sim from "../../../config/sim.json";
import {
  Rng, STAT_KEYS, buildConfig, calcStats, emptyStats, formatGeneList, getStat, parseGeneList,
  simulateBattle, effectiveGenes, type GeneDef, type SimConfig, type StatDef,
} from "../src/index.js";

const cfg = buildConfig(stats as StatDef[], genes as unknown as GeneDef[], sim as SimConfig);

describe("cấu hình", () => {
  it("thứ tự chỉ số trong JSON khớp STAT_KEYS", () => {
    expect(cfg.stats.map((s) => s.key)).toEqual([...STAT_KEYS]);
  });
  it("mọi mã gene đúng định dạng và không trùng", () => {
    expect(cfg.genes.size).toBe((genes as unknown[]).length); // không trùng mã
    for (const code of cfg.genes.keys()) expect(code).toMatch(/^[A-Z]{2}\d{3}$/);
  });
});

describe("mã gene", () => {
  it("đọc/ghi chuỗi mã:bậc", () => {
    const s = "HT001:1,TA015:2,!BD007:1";
    const list = parseGeneList(s);
    expect(list[2]).toEqual({ code: "BD007", tier: 1, hidden: true });
    expect(formatGeneList(list)).toBe(s);
  });
  it("báo lỗi mã sai", () => {
    expect(() => parseGeneList("H001:1")).toThrow();
  });
});

describe("rng", () => {
  it("cùng seed cùng dãy", () => {
    const a = new Rng(42), b = new Rng(42);
    for (let i = 0; i < 100; i++) expect(a.nextU32()).toBe(b.nextU32());
  });
});

describe("chỉ số", () => {
  it("Thân chuẩn cộng vào gốc loài, gene ẩn không tính", () => {
    const s = calcStats(cfg, emptyStats(), parseGeneList("HT001:1,!HT002:1"), 1);
    expect(getStat(s, "HP")).toBe(10);
    expect(getStat(s, "LIF")).toBe(30);
  });
  it("tăng theo cấp", () => {
    const s = calcStats(cfg, emptyStats(), parseGeneList("HT001:1"), 3);
    expect(getStat(s, "HP")).toBe(14); // 10 + 2×2
  });
});

describe("đánh nhau", () => {
  const mk = (id: string, side: 0 | 1, lvl: number) => ({ id, side, stats: calcStats(cfg, emptyStats(), parseGeneList("HT001:1"), lvl) });
  it("cùng seed cho cùng kết quả", () => {
    const f = [mk("a", 0, 1), mk("b", 1, 1)];
    expect(simulateBattle(7, f)).toEqual(simulateBattle(7, f));
  });
  it("con cấp cao thường thắng", () => {
    let wins = 0;
    for (let seed = 0; seed < 200; seed++) if (simulateBattle(seed, [mk("a", 0, 10), mk("b", 1, 1)]).winner === 0) wins++;
    expect(wins).toBeGreaterThan(150);
  });
});

describe("gene hiệu lực", () => {
  const codes = (s: string) => effectiveGenes(cfg, parseGeneList(s)).map((g) => g.code);
  it("cùng dòng chỉ giữ bậc cao nhất", () => {
    expect(codes("HT002:1,HT004:1")).toEqual(["HT004"]); // Thân lùn + Thân hạt bụi
  });
  it("xung đột: gene sau thắng", () => {
    expect(codes("HT002:1,HT005:1")).toEqual(["HT005"]); // Thân lùn vs Thân cao
  });
  it("thiếu điều kiện tiên quyết thì không hiệu lực", () => {
    expect(codes("DC008:1")).toEqual([]); // Bay cần cánh
    expect(codes("CB004:1,DC008:1")).toEqual(["CB004", "DC008"]);
  });
  it("biến động ±10% theo seed cá thể", () => {
    const a = calcStats(cfg, emptyStats(), parseGeneList("HT001:1"), 1, 123);
    expect(getStat(a, "HP")).toBeGreaterThanOrEqual(9);
    expect(getStat(a, "HP")).toBeLessThanOrEqual(11);
    expect(calcStats(cfg, emptyStats(), parseGeneList("HT001:1"), 1, 123)).toEqual(a);
  });
});

import mau from "../../../design/hinh-anh/mau.json";
import { composeVisual, validateVisual, type VisualDef } from "../src/index.js";

describe("hình gene", () => {
  const codes = new Set(cfg.genes.keys());
  const examples = mau as unknown as VisualDef[];
  it("mọi ví dụ mẫu hợp lệ", () => {
    for (const v of examples) expect(validateVisual(v, codes)).toEqual([]);
  });
  it("báo lỗi dữ liệu sai", () => {
    const bad = { code: "CB999", parts: [{ id: "x", anchor: "dau", layer: "back", shapes: [{ t: "circle", c: [0, 500], r: 2 }] }] };
    const errs = validateVisual(bad as unknown as VisualDef, codes);
    expect(errs.length).toBeGreaterThanOrEqual(3);
  });
  it("gộp: gene hiếm hơn thắng màu, Không chân bỏ part gắn ở chân", () => {
    const vis = new Map<string, VisualDef>(examples.map((v) => [v.code, v]));
    vis.set("NH008", { code: "NH008", style: { line: "#0000ff" } });
    vis.set("CB099", { code: "CB099", parts: [{ id: "mong", anchor: "footL", layer: "nearLimb", shapes: [{ t: "circle", c: [0, 0], r: 2 }] }] });
    const c = composeVisual(
      [{ code: "NH008", rarity: "Hiếm" }, { code: "NH007", rarity: "Thường" }, { code: "CB099", rarity: "Thường" }, { code: "CB014", rarity: "Ít gặp" }],
      vis,
    );
    expect(c.style.line).toBe("#0000ff");
    expect(c.parts.some((p) => p.id === "mong")).toBe(false);
    expect(c.pose.stance).toBe("slither");
    expect(c.bodyPlan.noLegs).toBe(true);
  });
  it("dáng cơ thể chỉ do gene dáng; gene tư thế chỉ đổi posture", () => {
    const vis = new Map<string, VisualDef>([["HT034", { code: "HT034", pose: { stance: "hunched", lean: 10 } }]]);
    const c = composeVisual([{ code: "HT052", rarity: "Hiếm" }, { code: "HT034", rarity: "Thường" }], vis, [12, 100, 100, 0]);
    expect(c.bodyPlan.code).toBe("HT052");
    expect(c.pose.stance).toBe("centaur");
    expect(c.pose.posture).toBe("hunched");
    expect(c.look.backCurve).toBe(12);
    const bad = validateVisual({ code: "TK006", pose: { stance: "quadruped" } }, new Set(cfg.genes.keys()));
    expect(bad.length).toBe(1);
  });
  it("dáng mới: nhện, giọt nhớt, bạch tuộc", () => {
    const vis = new Map<string, VisualDef>();
    const spider = composeVisual([{ code: "HT055", rarity: "Hiếm" }], vis);
    expect(spider.pose.stance).toBe("spider");
    expect(spider.bodyPlan.legs?.length).toBe(4);
    const blob = composeVisual([{ code: "HT053", rarity: "Hiếm" }], vis);
    expect(blob.bodyPlan.form).toBe("blob");
    expect(blob.bodyPlan.noLegs).toBe(true);
    const oct = composeVisual([{ code: "HT054", rarity: "Hiếm" }], vis);
    expect(oct.bodyPlan.noArms).toBe(true);
    // mọi dáng trong khe gene nền đều có BODY_PLANS
    const slot = cfg.sim.slots.find((x) => x.name === "Dáng cơ thể")!;
    for (const c of slot.codes) expect(composeVisual([{ code: c, rarity: "Thường" }], vis).bodyPlan.code).toBe(c);
    expect(validateVisual({ code: "TK006", pose: { stance: "blob" } }, new Set(cfg.genes.keys())).length).toBe(1);
  });
  it("lớp phủ: cùng vị trí thì gene hiếm hơn thắng, tối đa 2, kiểm tra giá trị", () => {
    const vis = new Map<string, VisualDef>([
      ["PT007", { code: "PT007", style: { cover: { kind: "fur" } } }],
      ["PT005", { code: "PT005", style: { cover: { kind: "scales", where: "all" } } }],
      ["CB043", { code: "CB043", style: { cover: { kind: "spikes", where: "back" } } }],
      ["PT008", { code: "PT008", style: { cover: { kind: "mane", where: "head" } } }],
    ]);
    const c = composeVisual([{ code: "PT005", rarity: "Hiếm" }, { code: "PT007", rarity: "Thường" }, { code: "CB043", rarity: "Ít gặp" }], vis);
    expect(c.covers.map((x) => x.kind)).toEqual(["spikes", "scales"]);
    const c2 = composeVisual([{ code: "PT007", rarity: "Thường" }, { code: "CB043", rarity: "Ít gặp" }, { code: "PT008", rarity: "Hiếm" }], vis);
    expect(c2.covers.length).toBe(2);
    expect(c2.covers.at(-1)!.kind).toBe("mane");
    const bad = validateVisual({ code: "PT007", style: { cover: { kind: "lông" as "fur", length: 20 } } }, new Set(cfg.genes.keys()));
    expect(bad.length).toBe(2);
  });
});

import { describe, expect, it } from "vitest";
import stats from "../../../config/stats.json";
import genes from "../../../config/genes.json";
import {
  Rng, STAT_KEYS, buildConfig, calcStats, emptyStats, formatGeneList, getStat, parseGeneList,
  simulateBattle, type GeneDef, type StatDef,
} from "../src/index.js";

const cfg = buildConfig(stats as StatDef[], genes as GeneDef[]);

describe("cấu hình", () => {
  it("thứ tự chỉ số trong JSON khớp STAT_KEYS", () => {
    expect(cfg.stats.map((s) => s.key)).toEqual([...STAT_KEYS]);
  });
  it("mọi mã gene đúng định dạng và không trùng", () => {
    expect(cfg.genes.size).toBe(1000);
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

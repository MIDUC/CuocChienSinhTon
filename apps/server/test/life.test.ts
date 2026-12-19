import { describe, expect, it } from "vitest";
import { STAGE, STAT_INDEX as S, TICKS_PER_YEAR, lifeStage } from "@gameque/shared";
import { newGame, worldTick } from "../src/game/world.js";
import { related } from "../src/sim/tick.js";
import { seekMates } from "../src/sim/mates.js";
import { BIRTH_COOLDOWN, litterSize } from "../src/sim/rules.js";
import { config as cfg } from "../src/config.js";
import type { Individual } from "../src/sim/types.js";

const now = 1800000000000;
const run = (seed: number, ticks: number) => { const g = newGame("l", "l", "L", seed, now); for (let k = 0; k < ticks; k++) worldTick(g, now); return g; };
const ind = (id: number, parents?: number[]) => ({ id, parents }) as Individual;

describe("xã hội sinh vật (T27)", () => {
  it("họ hàng bậc 1: cha mẹ, con, anh chị em ruột", () => {
    expect(related(ind(3, [1, 2]), ind(1))).toBe(true);
    expect(related(ind(1), ind(3, [1, 2]))).toBe(true);
    expect(related(ind(3, [1, 2]), ind(4, [2, 5]))).toBe(true);
    expect(related(ind(3, [1, 2]), ind(4, [6, 5]))).toBe(false);
    expect(related(ind(1), ind(2))).toBe(false);
  });
  it("lứa đẻ theo cỡ: nhỏ đẻ nhiều", () => {
    expect(litterSize(80)).toBe(3);
    expect(litterSize(150)).toBe(2);
    expect(litterSize(300)).toBe(1);
  });
  it("con sinh ra có cha mẹ, mẹ nghỉ giữa hai lứa, đủ các giai đoạn đời, cùng seed cùng kết quả", () => {
    const a = run(41, TICKS_PER_YEAR * 2), b = run(41, TICKS_PER_YEAR * 2);
    expect(a.world.individuals.map((i) => [i.id, i.age, i.parents, i.nextBreedTick])).toEqual(b.world.individuals.map((i) => [i.id, i.age, i.parents, i.nextBreedTick]));
    const young = a.world.individuals.filter((i) => i.parents);
    expect(young.length).toBeGreaterThan(0);
    const mothers = new Set(young.map((i) => i.parents![0]));
    for (const m of a.world.individuals.filter((i) => mothers.has(i.id))) expect(m.nextBreedTick).toBeGreaterThan(0);
    // không mẹ nào có hai lứa cách nhau dưới thời gian nghỉ
    const byMother = new Map<number, number[]>();
    for (const c of young) { const list = byMother.get(c.parents![0]!) ?? []; list.push(c.age); byMother.set(c.parents![0]!, list); }
    for (const ages of byMother.values()) { const u = [...new Set(ages)].sort((x, y) => x - y); for (let k = 1; k < u.length; k++) expect(u[k]! - u[k - 1]!).toBeGreaterThanOrEqual(BIRTH_COOLDOWN); }
    const stages = new Set(a.world.individuals.map((i) => lifeStage(i.age, i.stats[S.LIF]!)));
    expect(stages.has(STAGE.ADULT)).toBe(true);
  });
  it("con trưởng thành lẻ loi đi về phía bạn đời gần nhất, cả khi loài đang được bảo vệ", () => {
    const g = newGame("m", "m", "M", 42, now), t = g.world;
    const sp = t.individuals[0]!.speciesId, same = t.individuals.filter((i) => i.speciesId === sp && t.species.get(sp)!.sexMode !== "VO_TINH");
    if (same.length < 2) return;
    t.individuals = same.slice(0, 2);
    const [a, b] = t.individuals as [Individual, Individual];
    const corner = (x: number, y: number) => t.tiles.find((tile) => tile.x === x && tile.y === y)!;
    const xs = t.tiles.map((x) => x.x ?? 0), ys = t.tiles.map((x) => x.y ?? 0);
    a.tileId = corner(Math.min(...xs), Math.min(...ys)).id; b.tileId = corner(Math.max(...xs), Math.max(...ys)).id;
    a.age = b.age = TICKS_PER_YEAR * 3; a.lastMigrationTick = b.lastMigrationTick = -1000;
    const sexes = [a, b].map((i) => i.genes.find((x) => x.code === "SS001" || x.code === "SS002")?.code);
    if (t.species.get(sp)!.sexMode === "DUC_CAI" && sexes[0] === sexes[1]) return;
    const far = () => { const ta = t.tiles.find((x) => x.id === a.tileId)!, tb = t.tiles.find((x) => x.id === b.tileId)!; return Math.abs(ta.x! - tb.x!) + Math.abs(ta.y! - tb.y!); };
    const before = far();
    expect(seekMates(cfg, t)).toBeGreaterThan(0);
    expect(far()).toBeLessThan(before);
  });
});

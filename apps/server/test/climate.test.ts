import { expect, it } from "vitest";
import { STAT_INDEX as S, TICKS_PER_YEAR } from "@gameque/shared";
import { config } from "../src/config.js";
import { newGame, worldTick } from "../src/game/world.js";
import { foodState } from "../src/sim/food.js";
import { recalc } from "../src/sim/genetics.js";
import { CHAPTERS } from "../src/game/chapters.js";

it("trên băng cá thể thiếu chịu lạnh chết, TN005 bảo vệ qua hai năm", () => {
  function live(adapted: boolean) {
    const g = newGame("a","a","Băng",7919,0);
    const i = g.world.individuals[0]!, sp = g.world.species.get(i.speciesId)!;
    g.world.tiles[0]!.terrain = "BANG_GIA";
    g.world.individuals = [i];
    i.age = 72;
    i.flags = 0;
    sp.base[S.COLD] = 100;
    sp.base[S.LIF] = 10000;
    i.genes = (adapted ? ["TA005","TN005"] : ["TA005"]).map(code => ({code,tier:1,hidden:false}));
    recalc(config,sp,i);
    i.hp = i.stats[S.HP]!;
    for(let n=0;n<2*TICKS_PER_YEAR;n++) worldTick(g,n);
    return g.world.individuals.length;
  }
  expect(live(false)).toBe(0);
  expect(live(true)).toBe(1);
});
it("đúng ô giảm cả nhu cầu hiện tại và khẩu phần dự kiến", () => {
  const g = newGame("a","a","Cỏ",1,0);
  const i = g.world.individuals[0]!, tile = g.world.tiles[0]!;
  i.stats[S.FOOD] = 100;
  const before = foodState(config,tile,[i]);
  i.genes.push({code:"TN012",tier:1,hidden:false});
  const after = foodState(config,tile,[i]);
  expect(before.demand.CO).toBe(1000);
  expect(after.demand.CO).toBe(900);
  expect(after.planned.CO).toBe(900);
});
it("Đất Thiêng chỉ tăng tín ngưỡng của con trên ô đó", () => {
  const g = newGame("a","a","Đất",1,0);
  const other = structuredClone(g);
  g.world.tiles[0]!.terrain = "DAT_THIENG";
  worldTick(g,0); worldTick(other,0);
  const earned = (x:typeof g) => x.world.faith * TICKS_PER_YEAR + x.world.faithCarry;
  expect(earned(g)-earned(other)).toBe(2*g.world.individuals.filter(i=>i.tileId===1).length);
});
it("không thưởng Tử Địa, chỉ Hố Sao có một vé Đất Thiêng trên 20", () => {
  expect(CHAPTERS.flatMap(c => c.terrain)).not.toContain("TU_DIA");
  expect(CHAPTERS.flatMap(c => c.terrain).filter(c => c==="DAT_THIENG")).toHaveLength(1);
  expect(CHAPTERS[5]!.terrain).toHaveLength(20);
  expect(CHAPTERS[5]!.terrain).toContain("DAT_THIENG");
  expect(new Set(CHAPTERS[4]!.terrain)).toEqual(new Set(["BANG_GIA","NUI_CAO","BIEN_SAU"]));
});

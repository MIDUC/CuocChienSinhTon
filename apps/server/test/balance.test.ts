import { describe, expect, it } from "vitest";
import { sweepSeed } from "../src/sim-quet.js";

describe("cân bằng sinh thái lãnh thổ khởi đầu",()=>{
  it("3 seed cố định × 5 năm game: không loài nào tuyệt chủng",()=>{
    for(const seed of [7919,15838,23757]){const r=sweepSeed(seed,5);expect(r.final.every((n)=>n>0)).toBe(true);}
  });
  it("cùng seed cùng kết quả",()=>{expect(sweepSeed(424242,2)).toEqual(sweepSeed(424242,2));});
  it("thả loài săn: loài mồi không bị ăn tới tuyệt chủng (bảo vệ đàn giống)",()=>{
    for(const seed of [7919,31676]){const r=sweepSeed(seed,6,true);expect(r.final[0]!).toBeGreaterThan(0);expect(r.final[1]!).toBeGreaterThan(0);}
  });
});

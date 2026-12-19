import { describe, expect, it } from "vitest";
import { ADULT_AGE_TICKS, STAGE, adultAge, ageFactor, inBreedingSeason, isNightTick, lifeStage, lifespanTicks, seasonOfTick } from "../src/index.js";

describe("vòng đời", () => {
  const lif = 5000; // 900 nhịp
  it("4 giai đoạn theo tuổi", () => {
    expect(lifespanTicks(lif)).toBe(900);
    expect(adultAge(lif)).toBe(ADULT_AGE_TICKS);
    expect(lifeStage(0, lif)).toBe(STAGE.NEWBORN);
    expect(lifeStage(ADULT_AGE_TICKS / 2, lif)).toBe(STAGE.JUVENILE);
    expect(lifeStage(ADULT_AGE_TICKS, lif)).toBe(STAGE.ADULT);
    expect(lifeStage(720, lif)).toBe(STAGE.ELDER);
    expect(lifeStage(719, lif)).toBe(STAGE.ADULT);
  });
  it("tuổi thọ ngắn thì trưởng thành sớm hơn nhưng không dưới nửa mức cũ", () => {
    expect(adultAge(1000)).toBe(36); // 180 nhịp × 20% = 36
    expect(adultAge(100)).toBe(ADULT_AGE_TICKS / 2);
  });
  it("già yếu dần tới −30%", () => {
    expect(ageFactor(400, lif)).toBe(100);
    expect(ageFactor(720, lif)).toBe(100);
    expect(ageFactor(810, lif)).toBe(85);
    expect(ageFactor(900, lif)).toBe(70);
    expect(ageFactor(5, lif)).toBe(50);
  });
  it("mùa, đêm và mùa sinh sản theo nhịp, cùng nhịp cùng kết quả", () => {
    expect(seasonOfTick(0)).toBe(0);
    expect(seasonOfTick(288 * 3)).toBe(3);
    expect(seasonOfTick(288 * 4)).toBe(0);
    expect(isNightTick(0)).toBe(false);
    expect(isNightTick(6)).toBe(true);
    expect(inBreedingSeason(3, true)).toBe(true);
    expect(inBreedingSeason(3, false)).toBe(false);
    expect(inBreedingSeason(1, false)).toBe(true);
    expect(lifeStage(300, lif)).toBe(lifeStage(300, lif));
  });
});

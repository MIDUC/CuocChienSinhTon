import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { config } from "../../../apps/server/src/config.js";
import { battleFixture } from "../../../tools/battle-fixture.js";
import { battleTurns, simulateBattle } from "../src/battle.js";
import { FirstFitPool, RankedPool } from "../src/rankedPool.js";

describe("tập mục tiêu có thứ tự", () => {
  it("giữ thứ tự khi bật, tắt và chọn nhiều mục tiêu không trùng", () => {
    const pool = new RankedPool([0, 1, 2, 3, 4, 5], (n) => n % 2 === 0);
    expect([pool.at(0), pool.at(1), pool.at(2)]).toEqual([0, 2, 4]);
    pool.set(2, false); pool.set(2, false); pool.set(3, true);
    expect([pool.at(0), pool.at(1), pool.at(2)]).toEqual([0, 3, 4]);
    pool.set(2, true);
    expect(pool.size).toBe(4);
    expect(pool.at(1)).toBe(2);
    expect(() => pool.at(4)).toThrow(RangeError);
  });
  it("thú cưỡi đủ kích thước được lấy theo ưu tiên tốc độ, không dùng hai lần", () => {
    const pool = new FirstFitPool([3, 8, 2, 10, 6], (n) => n);
    expect(pool.take(5)).toBe(8);
    expect(pool.take(9)).toBe(10);
    expect(pool.take(11)).toBeUndefined();
    expect(pool.take(2)).toBe(3);
    expect(pool.take(5)).toBe(6);
  });
});

describe("chiến đấu quy mô lớn", () => {
  it("1.000 quân hỗn hợp giữ nguyên mọi sự kiện của thuật toán trước tối ưu", () => {
    const result = simulateBattle(42, battleFixture(config, 1000), false);
    expect(result.events).toHaveLength(8383);
    expect(createHash("sha256").update(JSON.stringify(result)).digest("hex"))
      .toBe("f5b5cb4d1fe54c350084317280f0e77e8fe806ebb24683616a0d3e36ec586a78");
  });
  it("10.000 quân giữ nguyên kết quả và sự kiện, gồm bay, cưỡi, độc, phép, phản đòn", () => {
    const result = simulateBattle(42, battleFixture(config, 10000), false);
    expect(result.events).toHaveLength(84157);
    expect(createHash("sha256").update(JSON.stringify(result)).digest("hex"))
      .toBe("30355401498d177be8051fef2123bd649c6019351f09d68e5e8f8cc5df0e816b");
  });
  it("phát từng lượt khớp API đầy đủ, cùng seed cùng kết quả", () => {
    const fighters = battleFixture(config, 100);
    const stream = battleTurns(9, fighters);
    const events = [];
    let summary;
    for (;;) {
      const next = stream.next();
      if (next.done) { summary = next.value; break; }
      events.push(...next.value.events);
    }
    expect({ ...summary, events }).toEqual(simulateBattle(9, fighters));
    expect(simulateBattle(9, fighters)).toEqual(simulateBattle(9, fighters));
  });
});

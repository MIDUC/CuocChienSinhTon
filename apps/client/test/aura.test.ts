import { describe, expect, it } from "vitest";
import { PATHS } from "../../server/src/clan/catalog.js";
import { auraKey, guardianSheet } from "../src/clan/aura.js";

describe("hiệu ứng cảnh giới", () => {
  it("mỗi hệ có pháp thân nam và nữ ở hai bảng khác nhau", () => {
    PATHS.forEach((_, way) => expect(guardianSheet(way, true)).not.toBe(guardianSheet(way, false)));
    expect(guardianSheet(PATHS.indexOf("Kiếm"), true)).toBe(0);
    expect(guardianSheet(PATHS.indexOf("Họa"), false)).toBe(0);
    expect(guardianSheet(PATHS.indexOf("Âm Luật"), false)).toBe(0);
  });
  it("không dùng nhầm ảnh giữa các cảnh giới, hệ tu và giới tính", () => {
    const keys = new Set<number>();
    for (const realm of [4, 5]) for (let way = 0; way < 10; way++) for (const male of [true, false]) keys.add(auraKey(realm, way, male));
    expect(keys.size).toBe(40);
    // Dưới Nguyên Anh chưa có pháp thân nên mọi hệ dùng chung một ảnh.
    expect(auraKey(2, 3, true)).toBe(auraKey(2, 7, false));
  });
});

import { describe, expect, it } from "vitest";
import { JOB_KEYS, MAX_WALKERS, balance, cellAt, cellXY, crowd, landTiles } from "../src/tribe/layout.js";
import { local } from "../src/tribe/source.js";
import { parcelAt } from "../../server/src/tribe/land.js";
import { YEAR_MS } from "../../server/src/tribe/play.js";

const parcels = Array.from({ length: 30 }, (_, n) => parcelAt(n));
describe("màn hình bộ lạc", () => {
  it("ô đất và tọa độ bản đồ đổi qua lại đúng, ngoài đất thì là -1", () => {
    for (let k = 0; k < 3000; k++) expect(cellAt(parcels, ...cellXY(k))).toBe(k);
    expect(cellAt([parcelAt(0)], 10, 0)).toBe(-1); expect(cellAt([parcelAt(0)], -1, 3)).toBe(-1);
  });
  it("đất hoang bao kín các mảnh và giống nhau khi cùng tên", () => {
    const tiles = landTiles(parcels.slice(0, 3), 7);
    expect(tiles).toEqual(landTiles(parcels.slice(0, 3), 7)); expect(tiles.filter((t) => t.parcel >= 0)).toHaveLength(3); expect(tiles).toHaveLength(16);
  });
  it("kéo một nghề thì tổng luôn đúng 100", () => {
    let jobs = { farm: 40, gather: 27, build: 23, guard: 10 };
    for (const key of JOB_KEYS) for (const v of [0, 33, 100, 7]) { jobs = balance(jobs, key, v); expect(jobs[key]).toBe(v); expect(JOB_KEYS.reduce((n, k) => n + jobs[k], 0)).toBe(100); expect(Math.min(...Object.values(jobs))).toBeGreaterThanOrEqual(0); }
  });
  it("chơi thử: đặt công trình, tính bù theo giờ thật, lưu lại rồi mở tiếp", async () => {
    let now = 1000; const data = new Map<string, string>(), store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
    const game = local(store, () => now); expect((await game.load()).tribe).toBeNull();
    expect(crowd(await game.create("Thanh Vân")).length).toBeGreaterThan(10);
    expect((await game.land({ type: "place", id: 39, cells: [5] })).land.cells[5]).toBe(39 * 8 + 1);
    await expect(game.land({ type: "place", id: 39, cells: [5] })).rejects.toThrow("đã có công trình");
    now += 3 * YEAR_MS; const v = (await local(store, () => now).load()).tribe!;
    expect(v).toMatchObject({ name: "Thanh Vân", year: 3, report: { years: 3 } }); expect(v.land.cells[5]).toBe(313);
    expect(crowd({ ...v, population: 5_000_000 }).length).toBeLessThanOrEqual(MAX_WALKERS);
  });
});

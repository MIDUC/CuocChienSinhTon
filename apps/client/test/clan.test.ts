import { describe, expect, it } from "vitest";
import { JOB_KEYS, MAX_WALKERS, roadPath, balance, cellAt, cellXY, crowd, landTiles } from "../src/clan/layout.js";
import { local } from "../src/clan/source.js";
import { fits, pack, parcelAt } from "../../server/src/clan/land.js";
import { BUILDINGS } from "../../server/src/clan/catalog.js";
import { YEAR_MS } from "../../server/src/clan/play.js";

it("đi vòng bờ nước, không cắt ngang dòng hay ra ngoài mảnh", () => {
  const wet = (x: number, y: number) => x === 2 && (y === 1 || y === 2);
  const path = roadPath(2,2,3,2,wet);
  expect(path.length).toBe(3);
  expect(path.at(-1)).toEqual([3,2]);
  expect(roadPath(1,1,2,1,() => true)).toEqual([]);
  expect(roadPath(1,1,0,1,() => false)).toEqual([]);
  expect(roadPath(-9,-9,-8,-9,() => false)).toEqual([[-8,-9]]);
});

const parcels = Array.from({ length: 10 }, (_, n) => parcelAt(n));
describe("màn hình bộ lạc", () => {
  it("ô đất và tọa độ bản đồ đổi qua lại đúng, ngoài đất thì là -1", () => {
    for (let k = 0; k < 1000; k++) expect(cellAt(parcels, ...cellXY(k))).toBe(k);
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
  it("chơi thử: đặt từ kho, thao tác lỗi không đổi gì, tính bù theo giờ thật, lưu rồi mở tiếp", async () => {
    let now = 1000; const data = new Map<string, string>(), store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
    const game = local(store, () => now); expect((await game.load()).clan).toBeNull();
    const first = await game.create("Thanh Vân"); expect(crowd(first).length).toBeGreaterThan(10); expect(crowd(first).length).toBeLessThanOrEqual(20);
    const field = BUILDINGS.get(39)!, at = first.land.cells.findIndex((c, k) => !c && fits(field, first.land.parcels[0]!.terrain[k]!));
    const placed = (await game.act({ type: "place", id: 39, grade: 0, cells: [at] })).clan; expect(placed.queue).toHaveLength(0); expect(placed.land.cells[at]).toBe(pack(39, 0, 1));
    await expect(game.act({ type: "place", id: 39, grade: 0, cells: [at] })).rejects.toThrow("đang chờ xây"); expect((await game.load()).clan!.cards).toEqual(placed.cards);
    now += 3 * YEAR_MS; const v = (await local(store, () => now).load()).clan!;
    expect(v).toMatchObject({ name: "Thanh Vân", year: 3, report: { years: 3 } }); expect(v.land.cells[at]).toBe(pack(39, 0, 1));
    expect(crowd({ hands: { farm: 9e5, gather: 9e5, build: 9e5, guard: 9e5 }, population: { total: 5e6, children: 1e6, realms: [4e6, 9e5, 9e4, 9e3, 900, 100] } }).length).toBeLessThanOrEqual(MAX_WALKERS);
  });
});

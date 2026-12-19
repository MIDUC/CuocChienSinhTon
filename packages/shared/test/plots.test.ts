import { describe, expect, it } from "vitest";
import { CELLS, GRID, LINK_D11, LINK_I0, LINK_I1, LINK_J1, PLOT_BUILDING, Rng, blockedCells, terrainLinks, findSpot, fits, packPlots, unpackPlots, type Plot } from "../src/index.js";

const plot = (id: number, cx: number, cy: number, size: number): Plot => ({ id, kind: PLOT_BUILDING, code: "CT001", cx, cy, size, owner: 0, level: 1, mark: -1, since: 0, work: 0 });
const count = (a: Uint8Array) => a.reduce((n, v) => n + v, 0);

describe("lưới ô nhỏ", () => {
  it("ô bị chặn theo địa hình, cùng ô cùng kết quả", () => {
    expect(count(blockedCells("DONG_CO", 1))).toBe(0);
    const lake = count(blockedCells("HO", 5));
    expect(lake).toBeGreaterThanOrEqual(35);
    expect(lake).toBeLessThanOrEqual(60);
    const hill = count(blockedCells("NUI_DA", 6));
    expect(hill).toBeGreaterThanOrEqual(15);
    expect(hill).toBeLessThanOrEqual(35);
    expect(count(blockedCells("RUNG", 4))).toBeLessThanOrEqual(10);
    expect(Array.from(blockedCells("NUI_DA", 6))).toEqual(Array.from(blockedCells("NUI_DA", 6)));
    expect(blockedCells("HO", 5).length).toBe(CELLS);
  });
  it("không cho đè, không ra ngoài lưới, không lên ô chặn", () => {
    const free = new Uint8Array(CELLS), plots = [plot(1, 0, 0, 4)];
    expect(fits(free, plots, 3, 3, 3)).toBe(false);
    expect(fits(free, plots, 4, 0, 3)).toBe(true);
    expect(fits(free, plots, 8, 0, 3)).toBe(false);
    expect(fits(free, plots, -1, 0, 3)).toBe(false);
    expect(fits(free, plots, 0, 0, 4, 1)).toBe(true); // bỏ qua chính nó khi dời
    const lake = blockedCells("HO", 5);
    expect(fits(lake, [], 3, 3, 3)).toBe(false);
  });
  it("tìm chỗ: không rng lấy chỗ đầu, có rng cùng seed cùng chỗ và gần tâm", () => {
    const free = new Uint8Array(CELLS);
    expect(findSpot(free, [], 5)).toEqual([0, 0]);
    const a = findSpot(free, [], 1, new Rng(7)), b = findSpot(free, [], 1, new Rng(7));
    expect(a).toEqual(b);
    expect(Math.abs(a![0] - 4.5)).toBeLessThan(2);
    const full = [plot(1, 0, 0, 5), plot(2, 5, 0, 5), plot(3, 0, 5, 5), plot(4, 5, 5, 5)];
    expect(findSpot(free, full, 1)).toBeNull();
    expect(GRID).toBe(10);
  });
  it("đóng gói và mở plot giữ nguyên", () => {
    const plots = [plot(1, 2, 3, 4), { ...plot(2, 0, 0, 1), kind: 1, code: "TO001", owner: 3, mark: 144 }];
    const { ints, codes } = packPlots(plots);
    expect(unpackPlots(ints, codes)).toEqual(plots);
    expect(unpackPlots(null, null)).toEqual([]);
    // bản lưu cũ 8 số mỗi plot
    expect(unpackPlots([1, 0, 2, 3, 4, 0, 1, -1], ["CT001"])).toEqual([{ id: 1, kind: 0, code: "CT001", cx: 2, cy: 3, size: 4, owner: 0, level: 1, mark: -1 }]);
  });
});

describe("nối địa hình với ô kề", () => {
  const tiles = [
    { id: 1, terrain: "HO", x: 0, y: 0 }, { id: 2, terrain: "HO", x: 1, y: 0 },
    { id: 3, terrain: "HO", x: 0, y: 1 }, { id: 4, terrain: "HO", x: 1, y: 1 },
    { id: 5, terrain: "NUI_DA", x: 2, y: 0 }, { id: 6, terrain: "NUI_DA", x: 3, y: 0 }, { id: 7, terrain: "DONG_CO", x: 2, y: 1 },
  ];
  it("tính mặt nạ nối theo cạnh và góc, chỉ cùng loại", () => {
    expect(terrainLinks(tiles, tiles[0]!)).toBe(LINK_I1 | LINK_J1 | LINK_D11);
    expect(terrainLinks(tiles, tiles[4]!)).toBe(LINK_I1); // ô hồ bên trái không tính là núi
    expect(terrainLinks(tiles, tiles[6]!)).toBe(0);
  });
  it("không nối thì giữ nguyên như cũ", () => {
    expect([...blockedCells("HO", 5, 0)]).toEqual([...blockedCells("HO", 5)]);
    expect([...blockedCells("NUI_DA", 6, 0)]).toEqual([...blockedCells("NUI_DA", 6)]);
  });
  it("hai ô nước kề nhau: kênh chạm mép và khớp hai bên thành sông", () => {
    const a = blockedCells("HO", 1, LINK_I1), b = blockedCells("HO", 2, LINK_I0);
    for (let j = 3; j <= 6; j++) { expect(a[j * GRID + GRID - 1]).toBe(1); expect(b[j * GRID]).toBe(1); }
    for (const j of [0, 9]) { expect(a[j * GRID + GRID - 1]).toBe(0); expect(b[j * GRID]).toBe(0); }
  });
  it("bốn ô nước liền nhau lấp góc thành hồ lớn", () => {
    const m = terrainLinks(tiles, tiles[0]!), lake = blockedCells("HO", 1, m);
    for (let j = 5; j < GRID; j++) for (let i = 5; i < GRID; i++) expect(lake[j * GRID + i]).toBe(1);
    expect(count(lake)).toBeGreaterThan(count(blockedCells("HO", 1)));
  });
  it("hai ô núi kề nhau: sống núi chạm mép và khớp hai bên", () => {
    const a = blockedCells("NUI_DA", 5, LINK_I1), b = blockedCells("NUI_DA", 6, LINK_I0);
    for (const j of [4, 5]) { expect(a[j * GRID + GRID - 1]).toBe(1); expect(b[j * GRID]).toBe(1); }
    expect([...blockedCells("NUI_DA", 5, LINK_I1)]).toEqual([...a]);
  });
});

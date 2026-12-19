import { describe, expect, it } from "vitest";
import { CELLS, CELL_LAND, CELL_SPRING, CELL_WATER, EDIT_NONE, GRID, W_FLOW, W_SPRING, baseBlocked, blockedCells, encodeCell, landform, landformGain } from "../src/index.js";

const blank = () => new Array<number>(CELLS).fill(EDIT_NONE);
const at = (i: number, j: number) => j * GRID + i;

describe("địa hình tự vẽ", () => {
  it("không vẽ gì thì giống địa hình gốc", () => {
    for (const [t, id] of [["HO", 5], ["NUI_DA", 6], ["RUNG", 4], ["DONG_CO", 1]] as const) expect([...blockedCells(t, id)]).toEqual([...baseBlocked(t, id)]);
  });
  it("đào nước, đắp đất, nâng núi: ô bị chặn theo đúng chỗ vẽ", () => {
    const e = blank(); e[at(2, 2)] = encodeCell(0, CELL_WATER); e[at(3, 3)] = encodeCell(4, CELL_LAND);
    const lf = landform("DONG_CO", 1, 0, e);
    expect(lf.water[at(2, 2)]).toBe(1); expect(lf.level[at(3, 3)]).toBe(4);
    expect(lf.blocked[at(2, 2)]).toBe(1); expect(lf.blocked[at(3, 3)]).toBe(1); expect(lf.blocked[at(5, 5)]).toBe(0);
    // lấp hồ bằng đất phẳng thì xây được
    const lake = blank(); lake[at(5, 5)] = encodeCell(0, CELL_LAND);
    expect(blockedCells("HO", 5, 0, lake)[at(5, 5)]).toBe(0);
  });
  it("nguồn nước trên đỉnh chảy xuống dốc thành dòng, cùng vẽ cùng kết quả", () => {
    const e = blank();
    for (let i = 0; i < 6; i++) { e[at(i, 4)] = encodeCell(6 - i, CELL_LAND); e[at(i, 3)] = e[at(i, 5)] = encodeCell(7, CELL_LAND); } // máng dốc từ trái sang phải
    e[at(0, 4)] = encodeCell(6, CELL_SPRING);
    const a = landform("DONG_CO", 1, 0, e), b = landform("DONG_CO", 1, 0, e);
    expect([...a.water]).toEqual([...b.water]);
    expect(a.water[at(0, 4)]).toBe(W_SPRING);
    for (let i = 1; i <= 6; i++) expect(a.water[at(i, 4)]).toBe(W_FLOW);
    expect(landformGain("DONG_CO", 1, 0, e).falls).toBeGreaterThanOrEqual(5);
  });
  it("nước không chảy ngược lên ô cao hơn, đọng lại trong hố", () => {
    const e = blank();
    for (const [i, j] of [[4, 5], [6, 5], [5, 4], [5, 6]] as const) e[at(i, j)] = encodeCell(3, CELL_LAND);
    e[at(5, 5)] = encodeCell(1, CELL_SPRING);
    const lf = landform("DONG_CO", 1, 0, e);
    expect(lf.water.reduce((n, w) => n + (w ? 1 : 0), 0)).toBe(1);
  });
  it("tính phần người chơi làm thêm: ô nước, bậc nâng", () => {
    const e = blank(); e[at(1, 1)] = encodeCell(0, CELL_WATER); e[at(1, 2)] = encodeCell(0, CELL_WATER); e[at(8, 8)] = encodeCell(5, CELL_LAND);
    expect(landformGain("DONG_CO", 1, 0, e)).toMatchObject({ water: 2, raised: 5 });
  });
});

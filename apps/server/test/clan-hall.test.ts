import { describe, expect, it } from "vitest";
import { act, type ClanAction } from "../src/clan/actions.js";
import { byId, fillKeepers, newClan, stepYear, workforce, type Clan, type YearLog } from "../src/clan/clan.js";
import { decode, encode } from "../src/clan/codec.js";
import { hallBonus, hallSeats, isClosed, seatOfId, sitters } from "../src/clan/hall.js";
import { pack } from "../src/clan/land.js";
import { startReport } from "../src/clan/report.js";
import * as R from "../src/clan/rules.js";

const log = (): YearLog => ({ births: 0, deaths: 0, starved: 0, settlers: 0, weddings: 0, built: 0, fed: 100, pills: 0, burst: 0, events: [] });
const go = (t: Clan, a: ClanAction) => act(t, a, log());
/** Đặt thẳng một công trình vào ô trống đầu tiên. */
const put = (t: Clan, id: number, level: number): number => { const at = t.cells.findIndex((c, k) => !c && k > 30); t.cells = t.cells.slice(); t.cells[at] = pack(id, 0, level); return at; };
const monks = (t: Clan, n: number, way: number) => t.people.slice(0, n).map((p) => { p.roots = p.roots || 1; p.way = way; p.realm = 1; p.layer = 1; p.born = t.year - 20; return p; });

describe("chỗ tu trong công trình (Duc 29/12)", () => {
  it("cấp nào bấy nhiêu chỗ, người vào tu là bế quan: không làm việc, có % tu nhanh, rút ra được", () => {
    const t = newClan(8); t.goods = t.goods.map(() => 1e7); const at = put(t, 83, 2), [a, b, c] = monks(t, 3, 0); // Trại Ngựa: tốc độ tu mọi hệ
    expect(hallSeats(t, at)).toBe(2);
    const before = workforce(t);
    go(t, { type: "sit", cell: at, id: a!.id, on: true }); go(t, { type: "sit", cell: at, id: b!.id, on: true });
    expect(() => go(t, { type: "sit", cell: at, id: c!.id, on: true })).toThrow(/Hết chỗ/);
    expect(isClosed(t, a!.id)).toBe(true); expect(workforce(t)).toBe(before - 2);
    t.runs[at] = 100; expect(hallBonus(t, a!)).toBe(R.HALL_PCT[1]); expect(hallBonus(t, c!)).toBe(0);
    go(t, { type: "sit", cell: at, id: a!.id, on: false }); expect(seatOfId(t, a!.id)).toBe(-1); expect(sitters(t, at)).toEqual([b!.id]);
    const back = decode(encode(t, startReport(t))).clan; expect(back.halls).toEqual(t.halls);
  });
  it("công trình gắn hệ chỉ nhận người đúng hệ", () => {
    const t = newClan(9); const at = put(t, 441, 1), [a, b] = monks(t, 2, 4); b!.way = 0; // Xưởng Bút Lông: hệ 4, 5
    go(t, { type: "sit", cell: at, id: a!.id, on: true }); expect(seatOfId(t, a!.id)).toBe(at);
    const t2 = newClan(9); const at2 = put(t2, 441, 1), [, b2] = monks(t2, 2, 0);
    expect(() => go(t2, { type: "sit", cell: at2, id: b2!.id, on: true })).toThrow(/chỉ nhận người tu hệ/);
  });
  it("người đang quản lý công trình tốc độ tu được chuyển vào tu, không mất ai; ra trận vẫn được", () => {
    const t = newClan(10); const at = put(t, 83, 1), [a] = monks(t, 1, 0); t.keepers = t.keepers.slice(); t.keepers[at] = a!.id;
    fillKeepers(t); expect(t.keepers[at]).toBe(0); expect(seatOfId(t, a!.id)).toBe(at); expect(byId(t).has(a!.id)).toBe(true);
    for (let k = 0; k < 3; k++) stepYear(t); expect(t.people.some((p) => p.id === a!.id) ? seatOfId(t, a!.id) : at).toBe(at);
  });
});

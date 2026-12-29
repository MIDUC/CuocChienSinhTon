import { describe, expect, it } from "vitest";
import { act, type ClanAction } from "../src/clan/actions.js";
import { cannotFight } from "../src/clan/army.js";
import { newClan, stepYear, workforce, type Clan, type YearLog } from "../src/clan/clan.js";
import { decode, encode } from "../src/clan/codec.js";
import { cultivateYear } from "../src/clan/cultivate.js";
import { sumOf } from "../src/clan/clan.js";
import { startReport } from "../src/clan/report.js";
import { elderOf, isAway, kidCultivates, newBoard, tripRisk, tripYear } from "../src/clan/trip.js";
import { Rng } from "@gameque/shared";
import * as R from "../src/clan/rules.js";

const log = (): YearLog => ({ births: 0, deaths: 0, starved: 0, settlers: 0, weddings: 0, built: 0, fed: 100, pills: 0, burst: 0, events: [] });
const go = (t: Clan, a: ClanAction) => act(t, a, log());
const adults = (t: Clan) => t.people.filter((p) => t.year - p.born >= 20);

describe("ra ngoài: lịch luyện, nhiệm vụ, hộ đạo (Duc 29/12)", () => {
  it("trẻ có linh căn từ 1 tuổi tu được khi có trưởng bối, không có thì không", () => {
    const t = newClan(3), [dad, kid] = [adults(t)[0]!, adults(t)[1]!];
    kid.born = t.year - 3; kid.roots = 1; kid.way = -1; kid.realm = 0; kid.exp = 0; kid.anc = Array(14).fill(0);
    expect(kidCultivates(t, kid)).toBe(false);
    dad.roots = 1; dad.realm = 2; dad.way = 0; kid.anc[0] = dad.id;
    expect(elderOf(t, kid)?.id).toBe(dad.id); expect(kidCultivates(t, kid)).toBe(true);
    for (let k = 0; k < 6; k++) cultivateYear(t, sumOf(t), log());
    expect(kid.exp > 0 || kid.realm > 0).toBe(true);
  });
  it("duyệt lời xin: đi xa thì không làm việc, không ra trận; về được thêm kinh nghiệm", () => {
    const t = newClan(4), p = adults(t)[0]!; p.roots = 1; p.realm = 1; p.layer = 1; p.way = 0; p.exp = 0; t.asks = [p.id];
    const work = workforce(t);
    go(t, { type: "ask", id: p.id, accept: true, guard: 0 });
    expect(isAway(t, p.id)).toBe(true); expect(workforce(t)).toBe(work - 1); expect(cannotFight(t, p)).toBe("đang đi xa");
    expect(() => go(t, { type: "seclude", id: p.id, on: true })).toThrow(/đi xa/);
    const back = decode(encode(t, startReport(t))).clan; expect(back.trips).toEqual(t.trips);
    for (let k = 0; k < 3 && isAway(t, p.id); k++) tripYear(t, log());
    expect(isAway(t, p.id)).toBe(false);
  });
  it("nhiệm vụ cần đủ cảnh giới; có hộ đạo cao hơn thì không mất mạng", () => {
    const t = newClan(5), [a, g] = adults(t); a!.roots = g!.roots = 1; a!.way = g!.way = 0; a!.realm = 1; g!.realm = 3;
    t.board = [3 * 10 + 2]; // Dẹp sơn tặc, cần cảnh giới 2
    expect(() => go(t, { type: "mission", slot: 0, id: a!.id, guard: 0 })).toThrow(/cảnh giới/);
    a!.realm = 2; go(t, { type: "mission", slot: 0, id: a!.id, guard: g!.id });
    expect(isAway(t, g!.id)).toBe(true); expect(t.board).toEqual([]);
    expect(tripRisk(1, 32, true)[0]).toBe(0); expect(tripRisk(1, 32, false)[0]).toBe(R.MISSION_DEATH[2]);
  });
  it("bảng nhiệm vụ cùng seed cùng kết quả, không quá cảnh giới cao nhất trong làng", () => {
    const t = newClan(6); t.people[0]!.realm = 2;
    expect(newBoard(t, new Rng(9))).toEqual(newBoard(t, new Rng(9)));
    for (const job of newBoard(t, new Rng(1))) expect(job % 10).toBeLessThanOrEqual(2);
    for (let k = 0; k < 30; k++) stepYear(t); expect(t.board.length).toBe(R.BOARD_SIZE);
  });
});

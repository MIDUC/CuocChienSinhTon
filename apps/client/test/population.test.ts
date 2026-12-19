import { describe, expect, it } from "vitest";
import { BudgetCache } from "../src/render/budgetCache.js";
import { PopulationView, clusterPopulation } from "../src/render/populationView.js";
import { BattleStream } from "../src/battle/stream.js";
import { battleFixture } from "../../../tools/battle-fixture.js";
import { config } from "../../server/src/config.js";
import { battleTurns, startingX, simulateBattle, STAT_INDEX as S } from "@gameque/shared";

const settle = () => new Promise((r) => setTimeout(r, 0));

describe("hiển thị đàn lớn", () => {
  it("chỉ lấy vùng đang nhìn và xóa cá thể mà không dựng lại cả chỉ mục", () => {
    const units = Array.from({ length: 20000 }, (_, id) => ({ id, x: id % 200 * 20, y: Math.floor(id / 200) * 20 }));
    const index = new PopulationView(units);
    const view = { x: 400, y: 300, width: 500, height: 400 };
    const expected = units.filter((u) => u.x >= 400 && u.x <= 900 && u.y >= 300 && u.y <= 700);
    expect(index.query(view).map((u) => u.id).sort((a, b) => a - b)).toEqual(expected.map((u) => u.id));
    expect(index.remove(expected[0]!.id)).toBe(true);
    expect(index.remove(expected[0]!.id)).toBe(false);
    expect(index.query(view)).toHaveLength(expected.length - 1);
    expect(index.query({ x: -100000, y: -100000, width: 200000, height: 200000 })).toHaveLength(19999);
  });
  it("gộp đàn giữ đủ tổng dân số, kể cả tọa độ âm", () => {
    const units = Array.from({ length: 10000 }, (_, id) => ({ id, x: id % 100 - 50, y: Math.floor(id / 100) - 50 }));
    const groups = clusterPopulation(units, 20);
    expect(groups.length).toBeLessThan(50);
    expect(groups.reduce((sum, g) => sum + g.count, 0)).toBe(10000);
  });
});

describe("ngân sách dựng hình", () => {
  it("không vượt số tác vụ đang chạy, không xếp hàng hàng nghìn hình", async () => {
    const resolvers = new Map<string, (s: string) => void>();
    const cache = new BudgetCache(4, 2, (key) => new Promise<string>((resolve) => resolvers.set(key, resolve)), () => {});
    cache.setWanted(["a", "b", "c", "d"]);
    for (let n = 0; n < 1000; n++) { cache.read("a"); cache.read("b"); cache.read("c"); cache.read("d"); }
    expect(cache.loading).toBe(2);
    expect(cache.builds).toBe(2);
    await settle();
    resolvers.get("a")!("a"); resolvers.get("b")!("b");
    await settle();
    expect(cache.size).toBe(2);
    expect(cache.read("a")).toBe("a");
    cache.destroy();
  });
  it("giải phóng hình cũ, giữ hình đang dùng, bỏ kết quả đã ra khỏi vùng nhìn", async () => {
    const disposed: string[] = [];
    const cache = new BudgetCache(2, 2, async (key) => key, (s) => disposed.push(s));
    cache.setWanted(["a", "b"]); cache.read("a"); cache.read("b"); await settle();
    cache.setWanted(["b", "c"]); cache.read("c"); await settle();
    expect(cache.size).toBe(2);
    expect(cache.read("b")).toBe("b");
    expect(disposed).toEqual(["a"]);
    cache.setWanted(["d"]); cache.read("d"); cache.setWanted([]); await settle();
    expect(disposed).toContain("d");
    cache.destroy();
    expect(cache.size).toBe(0);
    expect(disposed).toEqual(expect.arrayContaining(["b", "c"]));
  });
  it("lỗi dựng hình không làm nghẽn các hình còn lại hay lặp tải vô hạn", async () => {
    const cache = new BudgetCache(2, 1, async (key) => { if (key === "bad") throw new Error("SVG lỗi"); return key; }, () => {});
    cache.setWanted(["bad", "good"]);
    cache.read("bad"); await settle();
    cache.read("bad");
    cache.read("good"); await settle();
    expect(cache.read("good")).toBe("good");
    expect(cache.errors).toBe(1);
    expect(cache.builds).toBe(2);
    cache.destroy();
  });
});

describe("phát lại trận đánh", () => {
  it("nhật ký máy chủ khớp từng lượt và tọa độ phát lại sau khi truyền JSON",()=>{
    const fighters=battleFixture(config,80);
    const saved=JSON.stringify(fighters,(_,v)=>v instanceof Int32Array?[...v]:v);
    const replay=JSON.parse(saved,(key,v)=>key==="stats"?Int32Array.from(v):v);
    const log=[...battleTurns(92,fighters)];
    expect([...battleTurns(92,replay)]).toEqual(log);
    const client=new BattleStream(92,replay);
    const pos=Int16Array.from(fighters,startingX);
    const ids=new Map(fighters.map((f,i)=>[f.id,i]));
    let moves=0;
    for(const turn of log){
      for(const e of turn.events)if(e.kind==="move"){pos[ids.get(e.target)!]=e.x!;moves++;}
      const packet=client.next();
      expect(packet.positions).toEqual(pos);
      expect(packet.remaining).toEqual(turn.remaining);
    }
    expect(moves).toBeGreaterThan(0);
    expect(client.next().done).toBe(true);
    expect(new BattleStream(92,replay,false).next().positions.length).toBe(0);
  });
  it("gói trạng thái gọn khớp máu cuối trận và giới hạn hiệu ứng", () => {
    const fighters = battleFixture(config, 1000);
    const result = simulateBattle(42, fighters);
    const expected = fighters.map((f) => f.stats[S.HP]!);
    const ids = new Map(fighters.map((f, i) => [f.id, i]));
    for (const e of result.events) expected[ids.get(e.target)!] = e.targetHp;
    const actual = fighters.map((f) => f.stats[S.HP]!);
    const stream = new BattleStream(42, fighters);
    for (let n = 0; n < 60; n++) {
      const packet = stream.next();
      expect(packet.effects.length).toBeLessThanOrEqual(96 * 3);
      expect(packet.changes.length).toBeLessThanOrEqual(fighters.length * 2);
      for (let i = 0; i < packet.changes.length; i += 2) actual[packet.changes[i]!] = packet.changes[i + 1]!;
      if (packet.done) { expect(packet.winner).toBe(result.winner); break; }
    }
    expect(actual).toEqual(expected);
  });
});

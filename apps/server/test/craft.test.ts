import { it, expect } from "vitest";
import { openDatabase } from "../src/db.js";
import { config, RECIPES } from "../src/config.js";
import { applyCommand, grant, quantity } from "../src/game/economy.js";
import { newGame } from "../src/game/world.js";
import { loadGame, saveGame } from "../src/game/repository.js";
import { command } from "../src/game/validation.js";
import { PROGRESS_KEYS, questView, syncQuestDay } from "../src/game/quests.js";

const fresh = () => newGame("00000000-0000-4000-8000-000000000030", "forge", "Lò rèn", 7919, 0);
const leather = { type: "craft", code: "TB021" } as const;

it("có đúng một công thức cho mỗi trang bị", () => {
  expect(RECIPES.size).toBe(49);
  expect(new Set(RECIPES.keys())).toEqual(new Set(config.equipment.keys()));
});

it("rèn một Giáp da bằng 3 da và 1 tơ, ghép số lượng vào kho", () => {
  const g = fresh();
  grant(g, "VL003", 3);
  grant(g, "VL009");
  grant(g, "TB021");
  expect(applyCommand(g, command(leather), 0).message).toBe("Đã rèn 1 Giáp da.");
  expect(quantity(g, "VL003")).toBe(0);
  expect(quantity(g, "VL009")).toBe(0);
  expect(quantity(g, "TB021")).toBe(2);
});

it("thiếu nguyên liệu cuối hoặc tín ngưỡng không làm thay đổi kho và tiến độ", () => {
  const g = fresh();
  grant(g, "VL003", 3);
  for (const code of ["TB021", "TB005", "TB999"]) {
    grant(g, "VL012", 3);
    g.world.faith = 1999;
    const before = structuredClone(g);
    expect(() => applyCommand(g, {type:"craft", code}, 0)).toThrow(
      code === "TB021" ? "Tơ" : code === "TB005" ? "tín ngưỡng" : "công thức");
    expect(g).toEqual(before);
  }
});

it("rèn ba kiếm trừ ba lần cả nguyên liệu và tín ngưỡng", () => {
  const g = fresh();
  grant(g, "VL003", 3);
  grant(g, "VL012", 9);
  const stone = quantity(g, "STONE"), faith = g.world.faith;
  applyCommand(g, {type:"craft", code:"TB005", count:3}, 0);
  expect(quantity(g, "STONE")).toBe(stone - 18);
  expect(quantity(g, "VL003")).toBe(0);
  expect(quantity(g, "VL012")).toBe(0);
  expect(quantity(g, "TB005")).toBe(3);
  expect(g.world.faith).toBe(faith - 6000);
  expect(g.progress![PROGRESS_KEYS.indexOf("craft")]).toBe(3);
});

it("chỉ nhận số lượng nguyên trong khoảng 1 đến 10", () => {
  for (const count of [0, -1, 1.5, 11, null, "2"]) expect(() => command({...leather, count})).toThrow();
  expect(command({...leather, count:10})).toEqual({...leather, count:10});
});

it("đủ năm món được nhận thưởng đúng một lần, sang ngày mới tính lại", () => {
  const g = fresh(), claim = {type:"quest", action:"forgeBonus"} as const;
  expect(() => applyCommand(g, claim, 0)).toThrow();
  applyCommand(g, {type:"craft", code:"TB001", count:5}, 0);
  expect(questView(g, 0).forgeBonus.done).toBe(true);
  const faith = g.world.faith;
  applyCommand(g, claim, 0);
  expect(g.world.faith).toBe(faith + 5000);
  expect(() => applyCommand(g, claim, 0)).toThrow();
  expect(() => applyCommand(g, claim, 86400000)).toThrow();
});

it("tài khoản cũ giữ nguyên mốc và thưởng đã nhận, ngày mới có thể nhận Lò rèn đỏ lửa", () => {
  const g = fresh();
  syncQuestDay(g, 0);
  g.quest!.base.pop();
  g.quest!.claimed = 7;
  const old = structuredClone(g.quest);
  expect(syncQuestDay(g, 0)).toBe(false);
  expect(g.quest).toEqual(old);
  for (let day = 1; day <= 100; day++) {
    const now = day * 86400000;
    syncQuestDay(g, now);
    const q = questView(g, now).daily.find(d => d.id === "d-craft");
    if (!q) continue;
    applyCommand(g, {type:"craft", code:"TB001"}, now);
    const faith = g.world.faith;
    applyCommand(g, {type:"quest", action:"daily", index:q.index}, now);
    expect(g.world.faith).toBe(faith + 2000);
    return;
  }
  throw new Error("Không có ngày nào xuất hiện nhiệm vụ rèn.");
});

it("lưu rồi nạp lại vẫn giữ vật liệu và tiến độ rèn", async () => {
  const db = await openDatabase("", ":memory:");
  try {
    const g = fresh();
    await db.query("INSERT INTO game_accounts(id,username,display_name,password_hash,created_at) VALUES($1,$2,$3,$4,$5)", [g.id,g.username,g.name,"x",0]);
    grant(g, "VL003", 8);
    grant(g, "VL009", 2);
    applyCommand(g, leather, 0);
    await db.transaction(tx => saveGame(tx, g));
    const loaded = await db.transaction(tx => loadGame(tx, g.id));
    expect(loaded.world.stash).toEqual(g.world.stash);
    expect(loaded.progress).toEqual(g.progress);
  } finally { await db.close(); }
}, 30000);

it("quay Tuyến tơ, tiêm, tua một năm, rèn và đeo Giáp da bằng kho khởi đầu", () => {
  const g = newGame("demo", "demo", "Đàn thử", 985 /* seed quay ra mẫu gene Tuyến tơ (đổi khi kho gene thêm gene mới) */, 0);
  const unit = g.world.individuals[0]!;
  applyCommand(g, { type: "roll", price: 100 }, 0);
  applyCommand(g, { type: "use", code: "GENE:CB046", id: unit.id }, 0);
  applyCommand(g, { type: "buy", code: "SPEED72", count: 1 }, 0);
  applyCommand(g, { type: "use", code: "SPEED72" }, 0);
  expect(quantity(g, "VL009")).toBeGreaterThanOrEqual(1);
  applyCommand(g, leather, 0);
  applyCommand(g, { type: "equip", code: "TB021", id: unit.id }, 0);
  expect(g.world.individuals.find(i => i.id === unit.id)?.equip).toContain("TB021");
});

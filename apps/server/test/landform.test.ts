import { describe, expect, it } from "vitest";
import { GRID, W_FLOW, landform, terrainLinks } from "@gameque/shared";
import { newGame, worldTick } from "../src/game/world.js";
import { applyCommand, grant } from "../src/game/economy.js";
import { openDatabase } from "../src/db.js";
import { loadGame, saveGame } from "../src/game/repository.js";
import { config as cfg } from "../src/config.js";
import { landBonus } from "../src/sim/tick.js";

const now = 1800000000000;
const at = (i: number, j: number) => j * GRID + i;
const rich = (seed: number) => { const g = newGame("p", "p", "P", seed, now); grant(g, "STONE", 500); g.world.faith = 100000; return g; };
const grass = (g: ReturnType<typeof newGame>) => g.world.tiles.find((t) => t.terrain === "DONG_CO" && !(t.plots ?? []).length)!;

describe("vẽ địa hình (T28)", () => {
  it("nâng núi, đặt nguồn nước trên đỉnh: nước chảy xuống thành thác, tính chi phí", () => {
    const g = rich(31), tile = grass(g), faith = g.world.faith;
    const ridge = [0, 1, 2, 3, 4].map((i) => at(i, 4));
    for (let k = 0; k < 4; k++) applyCommand(g, { type: "sculpt", tileId: tile.id, tool: "raise", cells: ridge.slice(0, 4 - k) }, now);
    applyCommand(g, { type: "sculpt", tileId: tile.id, tool: "spring", cells: [at(0, 4)] }, now);
    expect(g.world.faith).toBe(faith - 20 * 100);
    const lf = landform(tile.terrain, tile.id, terrainLinks(g.world.tiles, tile), tile.edits);
    expect(lf.level[at(0, 4)]).toBe(4);
    expect([...lf.water].filter((w) => w === W_FLOW).length).toBeGreaterThan(2);
    expect(() => applyCommand(g, { type: "sculpt", tileId: tile.id, tool: "spring", cells: [at(0, 4)] }, now)).toThrow("Không có ô");
  });
  it("không vẽ đè lên công trình; hạ núi trả lại đá", () => {
    const g = rich(32), tile = grass(g);
    grant(g, "CT004", 1); grant(g, "WOOD", 100); g.world.playerLevel = 5;
    applyCommand(g, { type: "build", tileId: tile.id, code: "CT004", cx: 0, cy: 0 }, now);
    expect(() => applyCommand(g, { type: "sculpt", tileId: tile.id, tool: "water", cells: [at(1, 1)] }, now)).toThrow();
    applyCommand(g, { type: "sculpt", tileId: tile.id, tool: "raise", cells: [at(8, 8)] }, now);
    const stone = g.world.stash.get("STONE")!;
    applyCommand(g, { type: "sculpt", tileId: tile.id, tool: "lower", cells: [at(8, 8)] }, now);
    expect(g.world.stash.get("STONE")).toBe(stone + 1);
  });
  it("đào nước làm ô có thêm nước; lưu và nạp lại giữ nguyên địa hình", async () => {
    const g = rich(33), tile = grass(g);
    applyCommand(g, { type: "sculpt", tileId: tile.id, tool: "water", cells: [at(6, 6), at(6, 7), at(7, 6), at(7, 7)] }, now);
    expect(landBonus(g.world, tile).NUOC).toEqual({ max: 20, regen: 4 });
    const base = cfg.sim.terrains.find((x) => x.code === "DONG_CO")!.resources.NUOC!.max * 100;
    for (let k = 1; k <= 40; k++) worldTick(g, now + k * 300000);
    expect(tile.res.NUOC).toBeGreaterThan(base);
    const db = await openDatabase("", ":memory:");
    try {
      g.id = "00000000-0000-4000-8000-000000000033";
      await db.query("INSERT INTO game_accounts(id,username,display_name,password_hash,created_at) VALUES($1,$2,$3,$4,$5)", [g.id, "land_db", "P", "x", now]);
      await db.transaction((tx) => saveGame(tx, g));
      const back = await db.transaction((tx) => loadGame(tx, g.id));
      expect(back.world.tiles.find((t) => t.id === tile.id)!.edits).toEqual(tile.edits);
    } finally { await db.close(); }
  }, 30_000); // Bao gồm thời gian khởi động PostgreSQL nhúng trên máy chạy kiểm thử.
});

/** Tạo lãnh thổ, tính bù offline, vật phẩm tăng tốc. */
import { Rng, missedTicks, TICK_MS, type GameConfig, type ResourceKey } from "@gameque/shared";
import { addSpecies, founder, randomSpeciesTemplate } from "./genetics.js";
import { runTick, type TickReport } from "./tick.js";
import type { Territory, Tile } from "./types.js";

export function makeTile(cfg: GameConfig, id: number, terrain: string): Tile {
  const def = cfg.sim.terrains.find((x) => x.code === terrain);
  if (!def) throw new Error(`Không có loại ô ${terrain}`);
  const res = Object.fromEntries(cfg.sim.resources.map((r) => [r, 0])) as Record<ResourceKey, number>;
  for (const [r, v] of Object.entries(def.resources)) res[r as ResourceKey] = v.max * 100;
  return { id, terrain, capacity: def.capacity * 100, res };
}

export function emptyTerritory(seed: number, playerLevel = 1): Territory {
  return { seed: seed >>> 0, tick: 0, playerLevel, faith: 0, faithCarry: 0, tiles: [], species: new Map(), individuals: [], nextId: 1, stash: new Map() };
}

export interface SeedSpecies {
  name: string;
  diet?: string;
  count: number;
}

/** Lãnh thổ mẫu: các ô + các loài sáng lập. */
export function makeTerritory(cfg: GameConfig, seed: number, terrains: string[], species: SeedSpecies[], playerLevel = 1): Territory {
  const t = emptyTerritory(seed, playerLevel);
  terrains.forEach((code, i) => t.tiles.push(makeTile(cfg, i + 1, code)));
  const rng = new Rng(seed ^ 0x5eed);
  for (const s of species) {
    const tpl = randomSpeciesTemplate(cfg, rng, { diet: s.diet });
    const sp = addSpecies(t, s.name, tpl);
    for (let i = 0; i < s.count; i++) {
      const ind = founder(cfg, t, sp, tpl, rng);
      ind.age = 72 + rng.int(72); // sáng lập đã trưởng thành
      t.individuals.push(ind);
    }
  }
  return t;
}

/** Chạy n nhịp liền (tính bù offline, vật phẩm tua N nhịp). */
export function advance(cfg: GameConfig, t: Territory, n: number, onTick?: (r: TickReport, t: Territory) => void): void {
  for (let i = 0; i < n; i++) {
    const r = runTick(cfg, t);
    onTick?.(r, t);
  }
}

/**
 * Tính bù khi người chơi quay lại. Hiện chạy từng nhịp (trong RAM, vài nghìn nhịp × vài trăm con vẫn nhanh).
 * Nếu sau này quá chậm thì thay bằng công thức trung bình gộp như mục 1 bảng quy tắc.
 */
export function catchUp(cfg: GameConfig, t: Territory, lastTickMs: number, nowMs: number, speedMult = 1): number {
  const n = missedTicks(lastTickMs, nowMs) * speedMult;
  advance(cfg, t, n);
  return n;
}

export { TICK_MS };

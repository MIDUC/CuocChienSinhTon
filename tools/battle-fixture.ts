import { Rng, STAT_INDEX as S, PUNCH, buildFighter, emptyStats, type Fighter, type GameConfig } from "../packages/shared/src/index.js";

/** Trận hỗn hợp: bộ binh, bay cao, thú cưỡi, phép, độc và gai phản đòn. */
export function battleFixture(cfg: GameConfig, count: number): Fighter[] {
  const rng = new Rng(73);
  const profiles = [
    { genes: ["CB001", "TC007"], plan: "HT039" },
    { genes: ["CB001", "DC008", "TC013"], plan: "HT039" },
    { genes: ["CB001", "TT051"], plan: "HT039" },
    { genes: ["CB004", "CB043", "VK019"], plan: "HT038" },
    { genes: ["CB001", "PP001", "PP006"], plan: "HT039" },
  ];
  return Array.from({ length: count }, (_, i) => {
    const stats = emptyStats();
    stats[S.HP] = 2000; stats[S.ATK] = 350; stats[S.DEF] = 100;
    stats[S.SPD] = rng.range(200, 1000); stats[S.PER] = 200;
    stats[S.CRT] = 200; stats[S.MAG] = 300; stats[S.TOX] = 200;
    stats[S.HEAT] = 100; stats[S.SIZ] = 100;
    const profile = profiles[i % profiles.length]!;
    const f = buildFighter(cfg, String(i).padStart(6, "0"), i % 2 as 0 | 1, profile.genes, stats, profile.plan);
    if (!f.attacks?.length) f.attacks = [PUNCH];
    return f;
  });
}

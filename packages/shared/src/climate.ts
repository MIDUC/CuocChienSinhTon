import type { TerrainDef } from "./config.js";

export function tileHeat(terrain: TerrainDef, season: number): number {
  const shift = season === 1 ? 1 : season === 3 ? (terrain.code === "BANG_GIA" ? -2 : -1) : 0;
  return terrain.heat + shift;
}

/** Chỉ số và máu tính theo ×100. Nhiều gene phù hợp cũng chỉ giảm khẩu phần một lần. */
export function tileFit(input: { heat: number; cold: number; tox: number; adapt: Set<string>; swim: boolean },
                        terrain: TerrainDef, season: number) {
  const temperature = tileHeat(terrain, season) * 200;
  const loss = Math.max(0, temperature - input.heat) + Math.max(0, -temperature - input.cold);
  const genes = input.adapt;
  if (terrain.adapt.some(code => genes.has(code))) return { hpLoss: Math.floor(loss / 2), needPct: 90 };
  let penalty = 0;
  switch (terrain.code) {
    case "BIEN_SAU": if (!input.swim && !genes.has("CB033")) penalty = 300; break;
    case "DAT_DOC": if (input.tox < 200) penalty = 100; break;
    case "NUI_CAO": if (!genes.has("TN038")) penalty = 50; break;
    case "NUI_LUA": if (!genes.has("BD014") && !genes.has("HY035")) penalty = 100; break;
  }
  return { hpLoss: loss + penalty, needPct: 100 };
}

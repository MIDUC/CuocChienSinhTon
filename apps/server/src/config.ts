/** Nạp cấu hình JSON vào RAM một lần khi khởi động. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { TIER_MAX_LEVEL, TIER_SIZE, buildConfig, type EquipConfig, type GameConfig, type GeneDef, type SimConfig, type StatDef } from "@gameque/shared";

const dir = fileURLToPath(new URL("../../../config/", import.meta.url));
const load = <T>(name: string): T => JSON.parse(readFileSync(dir + name, "utf8")) as T;

export const config: GameConfig = buildConfig(
  load<StatDef[]>("stats.json"),
  load<GeneDef[]>("genes.json"),
  load<SimConfig>("sim.json"),
  load<EquipConfig>("equipment.json"),
);
export const buildingRows = load<{code:string;name:string;tier:string}[]>("buildings.json");
/** Cạnh khối ô nhỏ của công trình theo hạng (Thường 3, Đặc biệt 4, Huyền thoại 5). */
export const BUILDING_SIZE: Record<string,number> = Object.fromEntries(buildingRows.map((b)=>[b.code,TIER_SIZE[b.tier]??4]));
export const BUILDING_MAX_LEVEL: Record<string,number> = Object.fromEntries(buildingRows.map((b)=>[b.code,TIER_MAX_LEVEL[b.tier]??4]));
export const gachaRows = load<{ticket:string;price:number;item:string;category:string;rate:number;note:string|null}[]>("gacha.json");

interface Material { code: string; name: string; desc: string; genes: string[] }
interface Recipe { item: string; cost: Record<string, number>; faith: number }
const crafting = load<{ materials: Material[]; recipes: Recipe[] }>("crafting.json");
export const MATERIALS = new Map(crafting.materials.map(m => [m.code, m]));
export const RECIPES = new Map(crafting.recipes.map(r => [r.item, r]));

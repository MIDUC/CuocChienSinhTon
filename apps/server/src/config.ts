/** Nạp cấu hình JSON vào RAM một lần khi khởi động. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildConfig, type EquipConfig, type GameConfig, type GeneDef, type SimConfig, type StatDef } from "@gameque/shared";

const dir = fileURLToPath(new URL("../../../config/", import.meta.url));
const load = <T>(name: string): T => JSON.parse(readFileSync(dir + name, "utf8")) as T;

export const config: GameConfig = buildConfig(
  load<StatDef[]>("stats.json"),
  load<GeneDef[]>("genes.json"),
  load<SimConfig>("sim.json"),
  load<EquipConfig>("equipment.json"),
);
export const gachaRows = load<{ticket:string;price:number;item:string;category:string;rate:number;note:string|null}[]>("gacha.json");

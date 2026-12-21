import type { Fighter, GeneRef, StatArray } from "@gameque/shared";
import type { Individual, Territory } from "../sim/types.js";

export interface Soul {
  lockedGene?: string;
  id: number; speciesId: number; seed: number; name?: string; flags: number;
  genes: GeneRef[]; stats: StatArray; look: Int16Array; expiresAt: number | null;
}
export interface QuestState { day: number; base: number[]; claimed: number; story: number; checkinDay: number; streak: number }
export const MAX_PLAYER_LEVEL=50;
export function promotePlayer(g:PlayerGame):void{while(g.world.playerLevel<MAX_PLAYER_LEVEL&&g.xp>=g.world.playerLevel*100){g.xp-=g.world.playerLevel*100;g.world.playerLevel++;}}
export interface PlayerGame {
  id: string; username: string; name: string; world: Territory;
  lastTickAt: number; version: number; xp: number; pveLevel: number;
  speedUntil: number; speedMult: number; speedBudget: number; pity: number[]; defense: number[]; souls: Soul[];
  /** Bộ đếm trọn đời cho nhiệm vụ (thứ tự PROGRESS_KEYS chỉ thêm cuối) và trạng thái nhiệm vụ. */
  progress?: number[]; quest?: QuestState;
}
export interface BattleSummary {
  winner: 0 | 1 | null;
  fighters: Fighter[];
  casualties: [number, number];
  rewards: { faith: number; tile?: string; lore?: string; boss?: boolean };
  eventCount: number;
  appearances: {seed?:number;speciesId?:number;rarity?:string;fighterId:string;id:number;side:0|1;name:string;codes:string[];look:number[];equip:string[]}[];
}
export type GameCommand =
  | { type: "rename"; id: number; name: string }
  | { type: "flags"; ids: number[]; breed?: boolean; protected?: boolean }
  | { type: "equip"; id: number; code: string }
  | { type: "unequip"; id: number; code: string }
  | { type: "move"; ids: number[]; tileId: number }
  | { type: "species"; name: string; diet: string; body: string; social?:"cooperate"|"herd"|"solitary"|"colony"|"hunter" }
  | { type: "roll"; price: 10 | 100 | 1000 }
  | { type: "buy"; code: string; count: number }
  | { type: "use"; code: string; id?: number; tileId?: number; otherId?: number; gene?: string }
  | { type: "upgrade"; tileId: number }
  | { type: "build"; tileId: number; code: string; cx?: number; cy?: number }
  | { type: "demolish"; tileId: number; plotId: number }
  | { type: "upgradeBuilding"; tileId: number; plotId: number }
  | { type: "moveBuilding"; tileId: number; plotId: number; cx: number; cy: number }
  | { type: "craft"; code: string; count?: number }
  | { type: "release"; ids: number[] }
  | { type: "sculpt"; tileId: number; tool: SculptTool; cells: number[] }
  | { type: "defense"; ids: number[] }
  | { type: "recover" }
  | { type: "quest"; action: "daily" | "bonus" | "forgeBonus" | "story" | "checkin"; index?: number }
  | { type: "social"; policy:"balanced"|"cooperate"|"wild"; migration:boolean };

export class GameError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}
export function individual(game: PlayerGame, id: number): Individual {
  const ind = game.world.individuals.find((i) => i.id === id);
  if (!ind) throw new GameError("Cá thể không còn sống hoặc không thuộc lãnh thổ.", 404);
  return ind;
}

/** T28: công cụ vẽ địa hình theo ô nhỏ. */
export type SculptTool = "water" | "spring" | "land" | "raise" | "lower";
export const SCULPT_TOOLS: readonly SculptTool[] = ["water", "spring", "land", "raise", "lower"];

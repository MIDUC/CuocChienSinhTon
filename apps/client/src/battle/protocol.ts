import type { Fighter, GeneRef } from "@gameque/shared";
import type { BattlePacket } from "./stream.js";

export interface DemoFighter { id: number; genes: GeneRef[]; equip: string[] }
export type BattleRequest =
  | { type: "start"; seed: number; fighters: Fighter[]; tactical?: boolean }
  | { type: "demo"; seed: number; units: DemoFighter[] }
  | { type: "next" };
export type BattleReply = { type: "frame"; packet: BattlePacket } | { type: "error"; message: string };

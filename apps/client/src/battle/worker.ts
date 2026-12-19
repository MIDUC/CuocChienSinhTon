import {
  BODY_PLANS, STAT_INDEX as S, buildConfig, buildFighter, calcStats, effectiveGenes, emptyStats,
  type EquipConfig, type GeneDef, type SimConfig, type StatDef,
} from "@gameque/shared";
import statsJson from "../../../../config/stats.json";
import genesJson from "../../../../config/genes.json";
import simJson from "../../../../config/sim.json";
import equipJson from "../../../../config/equipment.json";
import { BattleStream } from "./stream.js";
import type { BattleReply, BattleRequest } from "./protocol.js";

const cfg = buildConfig(statsJson as StatDef[], genesJson as unknown as GeneDef[], simJson as SimConfig, equipJson as unknown as EquipConfig);
const scope = globalThis as unknown as {
  onmessage: (event: MessageEvent<BattleRequest>) => void;
  postMessage: (message: BattleReply, transfer?: Transferable[]) => void;
};
let stream: BattleStream | undefined;
scope.onmessage = ({ data }) => {
  try {
    if (data.type === "start") stream = new BattleStream(data.seed, data.fighters, data.tactical);
    if (data.type === "demo") {
      const base = emptyStats();
      base[S.HP] = 1600; base[S.ATK] = 300; base[S.DEF] = 150; base[S.SPD] = 400;
      base[S.PER] = 300; base[S.CRT] = 300; base[S.MAG] = 300; base[S.TOX] = 200; base[S.SIZ] = 100;
      const fighters = data.units.map((u, i) => {
        const codes = effectiveGenes(cfg, u.genes).map((g) => g.code);
        return buildFighter(cfg, String(u.id), i < data.units.length / 2 ? 0 : 1, codes,
          calcStats(cfg, base, u.genes, 1, u.id, u.equip), codes.find((c) => BODY_PLANS[c]) ?? "HT039", u.equip);
      });
      stream = new BattleStream(data.seed, fighters);
    }
    if (!stream) return;
    const packet = stream.next();
    scope.postMessage({ type: "frame", packet }, [packet.positions.buffer as ArrayBuffer, packet.changes.buffer as ArrayBuffer, packet.effects.buffer as ArrayBuffer]);
  } catch (error) {
    scope.postMessage({ type: "error", message: error instanceof Error ? error.message : String(error) });
  }
};

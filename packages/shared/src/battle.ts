/**
 * Đánh nhau theo seed (mục 14). Dùng chung server (tính kết quả) và client (phát lại).
 * Chỉ dùng số nguyên + Rng để kết quả giống hệt nhau ở mọi máy.
 * Công thức là ĐỀ XUẤT, cân chỉnh khi chơi thử.
 */
import { Rng } from "./rng.js";
import { STAT_INDEX as I, type StatArray } from "./stats.js";

export interface Fighter {
  id: string;
  side: 0 | 1;
  stats: StatArray; // ×100
}

export interface BattleEvent {
  turn: number;
  attacker: string;
  target: string;
  kind: "hit" | "crit" | "miss";
  damage: number; // ×100
  targetHp: number; // ×100, sau đòn
}

export interface BattleResult {
  seed: number;
  winner: 0 | 1 | null; // null = hòa (hết lượt)
  events: BattleEvent[];
}

const MAX_TURNS = 50;

export function simulateBattle(seed: number, fighters: Fighter[]): BattleResult {
  const rng = new Rng(seed);
  const hp = new Map(fighters.map((f) => [f.id, f.stats[I.HP]!]));
  const alive = (f: Fighter) => hp.get(f.id)! > 0;
  // thứ tự ra đòn: SPD giảm dần, hòa thì theo seed (gán khóa phụ ngẫu nhiên trước khi sắp xếp)
  const order = fighters
    .map((f) => ({ f, tie: rng.nextU32() }))
    .sort((a, b) => b.f.stats[I.SPD]! - a.f.stats[I.SPD]! || a.tie - b.tie)
    .map((x) => x.f);
  const events: BattleEvent[] = [];

  for (let turn = 1; turn <= MAX_TURNS; turn++) {
    for (const atk of order) {
      if (!alive(atk)) continue;
      const foes = order.filter((f) => f.side !== atk.side && alive(f));
      if (foes.length === 0) return { seed, winner: atk.side, events };
      const tgt = foes[rng.int(foes.length)]!;
      const s = atk.stats;
      const t = tgt.stats;
      // né = EVA / (EVA + 20 + PER kẻ đánh), trần 60%  (tính theo phần nghìn)
      const eva = t[I.EVA]!;
      const dodge = Math.min(600, Math.floor((eva * 1000) / (eva + 2000 + s[I.PER]!)));
      if (rng.int(1000) < dodge) {
        events.push({ turn, attacker: atk.id, target: tgt.id, kind: "miss", damage: 0, targetHp: hp.get(tgt.id)! });
        continue;
      }
      if (s[I.ATK]! <= 0) continue; // ATK = 0 thì không gây sát thương
      const r = rng.range(90, 110); // 0.9–1.1
      let dmg = Math.max(100, Math.floor((s[I.ATK]! * r) / 100) - Math.floor(t[I.DEF]! / 2));
      const critChance = Math.min(500, Math.floor(s[I.CRT]! / 10)); // CRT% → phần nghìn, trần 50%
      const crit = rng.int(1000) < critChance;
      if (crit) dmg = Math.floor((dmg * 3) / 2);
      const left = Math.max(0, hp.get(tgt.id)! - dmg);
      hp.set(tgt.id, left);
      events.push({ turn, attacker: atk.id, target: tgt.id, kind: crit ? "crit" : "hit", damage: dmg, targetHp: left });
    }
  }
  return { seed, winner: null, events };
}

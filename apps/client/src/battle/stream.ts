import { battleTurns, startingX, STAT_INDEX as S, type BattleSummary, type BattleTurn, type Fighter } from "@gameque/shared";

export interface BattlePacket {
  done: boolean;
  turn: number;
  remaining: [number, number];
  positions: Int16Array; // tọa độ ×100 theo thứ tự quân, rỗng với trận cũ
  changes: Int32Array; // các cặp [chỉ mục quân, máu còn lại]
  effects: Int32Array; // các bộ [kẻ đánh, mục tiêu, sát thương], giới hạn 96 hiệu ứng/lượt
  winner?: 0 | 1 | null;
}

/** Một lần next = một lượt. Không giữ nhật ký toàn trận, không gửi từng đòn qua UI. */
export class BattleStream {
  private readonly turns: Generator<BattleTurn, BattleSummary>;
  private readonly indices: Map<string, number>;
  private readonly hp: Int32Array;
  private readonly marked: Uint8Array;
  private turn = 0;
  private summary: BattleSummary | undefined;
  private remaining: [number, number];
  private readonly positions: Int16Array;
  constructor(seed: number, fighters: Fighter[], tactical = true) {
    this.positions = tactical ? Int16Array.from(fighters,startingX) : new Int16Array();
    this.turns = battleTurns(seed, fighters, tactical);
    this.indices = new Map(fighters.map((f, i) => [f.id, i]));
    this.hp = Int32Array.from(fighters.map((f) => f.stats[S.HP]!));
    this.marked = new Uint8Array(fighters.length);
    this.remaining = [fighters.filter((f) => f.side === 0 && f.stats[S.HP]! > 0).length, fighters.filter((f) => f.side === 1 && f.stats[S.HP]! > 0).length];
  }
  next(): BattlePacket {
    if (this.summary) return { done: true, turn: this.turn, remaining: this.remaining,
      winner: this.summary.winner, positions: new Int16Array(), changes: new Int32Array(), effects: new Int32Array() };
    const next = this.turns.next();
    if (next.done) { this.summary = next.value; return this.next(); }
    const frame = next.value;
    this.turn = frame.turn;
    this.remaining = frame.remaining;
    this.marked.fill(0);
    const changed: number[] = [];
    for (const event of frame.events) {
      const at = this.indices.get(event.target)!;
      if (event.kind === "move") { this.positions[at] = event.x!; continue; }
      if (this.hp[at] === event.targetHp) continue;
      this.hp[at] = event.targetHp;
      if (!this.marked[at]) { this.marked[at] = 1; changed.push(at); }
    }
    const changes = new Int32Array(changed.length * 2);
    changed.forEach((at, n) => { changes[n * 2] = at; changes[n * 2 + 1] = this.hp[at]!; });
    const effects: number[] = [];
    const step = Math.max(1, Math.ceil(frame.events.length / 96));
    for (let n = 0; n < frame.events.length; n += step) {
      const e = frame.events[n]!;
      if (e.damage <= 0) continue;
      effects.push(this.indices.get(e.attacker)!, this.indices.get(e.target)!, e.damage);
    }
    return { done: false, turn: frame.turn, remaining: frame.remaining, positions: this.positions.slice(), changes, effects: Int32Array.from(effects) };
  }
}

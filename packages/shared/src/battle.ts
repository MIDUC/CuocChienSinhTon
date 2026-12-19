/**
 * Đánh nhau theo seed (mục 14). Dùng chung server (tính kết quả) và client (phát lại).
 * Chỉ dùng số nguyên + Rng để kết quả giống hệt nhau ở mọi máy. Công thức là ĐỀ XUẤT, cân chỉnh khi chơi thử.
 *
 * Mỗi con có NHIỀU đòn: "Đấm, đá" + mọi đòn mà gene mở (bảng attacks trong sim.json, nguồn design/nguon/extra.py).
 * Mỗi lượt con vật tự chọn đòn hợp nhất với khoảng cách và mục tiêu.
 *  - Đòn gần: phải áp sát (khoảng cách ≤ tầm, thường 1 ô). Không với tới con bay cao.
 *  - Đòn xa: ném, bắn, phun khi khoảng cách ≤ tầm. Bị áp sát (≤ 1 ô) thì chỉ còn RANGED_CLOSE %.
 *  - Lao: con có cánh lao xuống đánh bất kỳ ai, bất kể khoảng cách.
 * Trận mới dùng vị trí riêng theo trục tiến quân. Trận cũ giữ khoảng cách chung START_GAP.
 * Bay cao (gene Bay): đòn gần chỉ nhắm được nó khi nó sà xuống đánh sát và bị vướng lại (FLY_LOW_CHANCE), và nó né thêm.
 * Cưỡi thú: người cưỡi đi theo tốc độ, sức bay của thú, đòn gần mạnh thêm (đà lao); còn thú thì đòn gần không nhắm được người cưỡi.
 */
import type { AttackDef, GameConfig } from "./config.js";
import { hasHands, isMountable } from "./equipment.js";
import { Rng } from "./rng.js";
import { FirstFitPool, RankedPool } from "./rankedPool.js";
import { STAT_INDEX as I, type StatArray } from "./stats.js";

export type FlyLevel = 0 | 1 | 2;

export interface Fighter {
  id: string;
  side: 0 | 1;
  stats: StatArray; // ×100
  /** Đòn có thể dùng. Bỏ trống = chỉ "Đấm, đá". */
  attacks?: AttackDef[];
  /** 0 đi bộ, 1 lượn (có cánh), 2 bay cao. */
  fly?: FlyLevel;
  /** Gai phản đòn (máu ×100 trừ vào kẻ đánh gần). */
  thorns?: number;
  /** Da/gai độc: kẻ đánh gần trúng độc. */
  poisonSkin?: boolean;
  /** Có gene Cưỡi thú (và có tay). */
  rider?: boolean;
  /** Cưỡi được (dáng phù hợp). */
  mountable?: boolean;
}

export type EffectKind = "doc" | "bong" | "mau" | "choang" | "troi" | "giap";

export interface BattleEvent {
  turn: number;
  attacker: string;
  target: string;
  /** dot = mất máu vì hiệu ứng; skip = mất lượt (choáng/trói); thorns = bị gai phản; mount = lên thú. */
  /** Tọa độ dọc trục chiến đấu ×100 sau khi di chuyển. */
  x?: number;
  kind: "move" | "hit" | "crit" | "miss" | "dot" | "skip" | "thorns" | "mount";
  /** Mã đòn (DANH, CAN, NEMLAO…), hoặc mã hiệu ứng với dot. */
  attack: string;
  mode: AttackDef["mode"] | "-";
  /** Khoảng cách (ô) giữa hai bên lúc đó: client dùng để vẽ ném/bắn hay lao vào. */
  gap: number;
  damage: number; // ×100
  targetHp: number; // ×100, sau đòn
  effect?: EffectKind;
}

export interface BattleResult {
  seed: number;
  winner: 0 | 1 | null; // null = hòa (hết lượt)
  events: BattleEvent[];
}

const MAX_TURNS = 50;
export const START_GAP = 2;
/** Đòn xa khi bị áp sát (khoảng cách ≤ 1), %. */
export const RANGED_CLOSE = 60;
/** Con bay cao né thêm trước đòn gần (phần nghìn); trần né của nó 75% thay vì 60%. */
export const FLY_DODGE_VS_MELEE = 150;
export const POISON_TURNS = 3;
/** Con bay cao sà xuống đánh sát: tỉ lệ (‰) bị vướng lại, đòn gần với tới nó tới lượt sau. */
export const FLY_LOW_CHANCE = 400;
/** Người cưỡi thú: đòn gần mạnh thêm nhờ đà lao, %. */
export const MOUNTED_CHARGE = 125;

export const PUNCH: AttackDef = { id: "DANH", name: "Đấm, đá", genes: [], mode: "gan", reach: 1, power: 100, dmg: "vat", hands: false, targets: 1, effect: null };
/**
 * Dựng Fighter từ gene hiệu lực + chỉ số (đã gồm trang bị) + dáng cơ thể + trang bị đang đeo.
 * Có tay = có Tay que và dáng còn tay rảnh. Vũ khí mở đòn của nó (Chém, Đâm giáo, Bắn nỏ…).
 */
export function buildFighter(cfg: GameConfig, id: string, side: 0 | 1, codes: string[], stats: StatArray, bodyPlan: string, equip: string[] = []): Fighter {
  const sim = cfg.sim;
  const has = new Set([...codes, ...equip]);
  let fly: FlyLevel = 0;
  for (const c of codes) fly = Math.max(fly, sim.flight?.[c] ?? 0) as FlyLevel;
  const hands = hasHands(codes, bodyPlan);
  const attacks = (sim.attacks ?? [PUNCH]).filter((a) => {
    if (a.genes.length && !a.genes.some((g) => has.has(g))) return false;
    if (a.hands && !hands) return false;
    if (a.mode === "lao" && fly < 1) return false;
    return true;
  });
  if (!attacks.some((a) => a.id === "DANH")) attacks.unshift(PUNCH);
  let thorns = 0;
  for (const c of codes) thorns += sim.thorns?.[c] ?? 0;
  return {
    id, side, stats, attacks, fly, thorns,
    poisonSkin: codes.some((c) => sim.poisonSkin?.includes(c)),
    rider: has.has("TT051") && hands,
    mountable: isMountable(cfg, codes, bodyPlan),
  };
}

export const FIELD_WIDTH = 600;
function rangedReach(f: Fighter): number {
  return f.attacks?.reduce((r,a)=>a.mode==="xa"?Math.max(r,a.reach):r,0) ?? 0;
}
export function startingX(f: Fighter): number {
  const x = rangedReach(f) ? 100 : 200;
  return f.side === 0 ? x : FIELD_WIDTH - x;
}

interface State {
  x: number;
  range: number;
  retreated: boolean;
  hp: number;
  dots: Partial<Record<"doc" | "bong" | "mau", { dmg: number; turns: number }>>;
  skip: number;
  defDown: boolean;
  /** Con bay cao vừa sà xuống đánh sát: đòn gần với tới nó cho tới lượt sau của nó. */
  low: boolean;
}

export interface BattleTurn {
  turn: number;
  gap: number;
  events: BattleEvent[];
  remaining: [number, number];
}
export type BattleSummary = Omit<BattleResult, "events">;

/** Tính từng lượt để worker/server phát theo nhu cầu, không giữ cả trận trong RAM. */
export function* battleTurns(seed: number, fighters: Fighter[], tactical = true): Generator<BattleTurn, BattleSummary> {
  const rng = new Rng(seed);
  const st = new Map<string, State>(fighters.map((f) => [f.id, { x: startingX(f), range: rangedReach(f), retreated: false, hp: f.stats[I.HP]!, dots: {}, skip: 0, defDown: false, low: false }]));
  const S = (f: Fighter) => st.get(f.id)!;
  const alive = (f: Fighter) => S(f).hp > 0;
  let events: BattleEvent[] = [];
  let gap = START_GAP;

  // ---- cưỡi thú: mỗi người cưỡi lấy con thú nhanh nhất cùng phe, to bằng hoặc hơn ----
  const mountOf = new Map<string, Fighter>();
  const ridersByMount = new Map<string, Fighter>();
  const mounts = ([0, 1] as const).map((side) => new FirstFitPool(
    fighters.filter((f) => f.side === side && f.mountable && !f.rider)
      .sort((a, b) => b.stats[I.SPD]! - a.stats[I.SPD]! || (a.id < b.id ? -1 : 1)),
    (f) => f.stats[I.SIZ]!,
  ));
  for (const r of fighters.filter((f) => f.rider)) {
    const m = mounts[r.side]!.take(r.stats[I.SIZ]!);
    if (!m) continue;
    mountOf.set(r.id, m);
    ridersByMount.set(m.id, r);
    events.push({ turn: 0, attacker: r.id, target: m.id, kind: "mount", attack: "-", mode: "-", gap, damage: 0, targetHp: S(m).hp });
  }
  const mount = (f: Fighter) => { const m = mountOf.get(f.id); return m && alive(m) ? m : undefined; };
  const fly = (f: Fighter): number => Math.max(f.fly ?? 0, mount(f)?.fly ?? 0);
  const spd = (f: Fighter) => Math.max(f.stats[I.SPD]!, mountOf.get(f.id)?.stats[I.SPD] ?? 0);
  const atks = (f: Fighter) => f.attacks ?? [PUNCH];
  // đòn với tới ở khoảng cách hiện tại (con có cánh, hoặc cưỡi thú có cánh: đòn gần cũng lao tới được)
  const usable = (f: Fighter, a: AttackDef) => a.mode === "lao" || (a.mode === "gan" && fly(f) >= 1) || gap <= a.reach;

  // thứ tự ra đòn: SPD giảm dần (người cưỡi theo thú), hòa thì theo seed
  const order = fighters
    .map((f) => ({ f, tie: rng.nextU32() }))
    .sort((a, b) => spd(b.f) - spd(a.f) || a.tie - b.tie)
    .map((x) => x.f);

  const all = ([0, 1] as const).map((side) => new RankedPool(order, (f) => f.side === side && alive(f)));
  const accessible = (f: Fighter) => alive(f) && !mount(f) && (fly(f) < 2 || S(f).low);
  const ground = ([0, 1] as const).map((side) => new RankedPool(order, (f) => f.side === side && accessible(f)));
  const refresh = (f: Fighter) => {
    all[f.side]!.set(f, alive(f));
    ground[f.side]!.set(f, accessible(f));
  };
  const hurt = (f: Fighter, dmg: number) => {
    const s = S(f);
    s.hp = Math.max(0, s.hp - dmg);
    if (s.hp === 0) {
      refresh(f);
      const rider = ridersByMount.get(f.id);
      if (rider) refresh(rider);
    }
    return s.hp;
  };
  const distance = (a:Fighter,b:Fighter) => Math.abs(S(a).x-S(b).x);
  const cells = (a:Fighter,b:Fighter) => Math.max(1,Math.ceil(distance(a,b)/100));
  // Lấy mẫu giới hạn từ cây thứ hạng, tránh duyệt mọi cặp khi có hàng vạn quân.
  function aim(atk:Fighter,pool:RankedPool<Fighter>,turn:number){
    const score=(f:Fighter)=>distance(atk,f)+(turn<=3?Math.max(0,f.stats[I.STL]!):0);
    const first=rng.int(pool.size);
    let target=pool.at(first);
    for(let i=1;i<Math.min(3,pool.size);i++){
      const other=pool.at(pool.size<=3?(first+i)%pool.size:rng.int(pool.size));
      if(score(other)<score(target))target=other;
    }
    return target;
  }
  function move(f:Fighter,target:Fighter,turn:number){
    const s=S(f);
    const direction=S(target).x>=s.x?1:-1;
    const step=Math.max(15,Math.min(150,Math.floor(spd(f)/5)));
    const retreat=!s.retreated && s.hp*4<=f.stats[I.HP]!;
    if(retreat)s.retreated=true; // Rút một lượt rồi tái chiến, tránh hai bên bỏ chạy mãi.
    // Khi đã bị áp sát, giữ vị trí để đổi đòn. Bay cao có thể giữ đà lượn.
    const desired=s.range?Math.min(200,s.range*100):fly(f)===2?200:100;
    const delta=retreat?-step:Math.max(s.range && distance(f,target)>100?-step:0,Math.min(step,distance(f,target)-desired));
    const x=Math.max(0,Math.min(FIELD_WIDTH,s.x+direction*delta));
    const relocate=(unit:Fighter)=>{
      const state=S(unit);
      if(state.x===x)return;
      state.x=x;
      events.push({turn,attacker:unit.id,target:unit.id,kind:"move",attack:"-",mode:"-",gap:cells(unit,target),damage:0,targetHp:state.hp,x});
    };
    relocate(f);
    const m=mount(f);
    if(m)relocate(m);
  }
  const frame = (turn: number): BattleTurn => ({ turn, gap, events, remaining: [all[0]!.size, all[1]!.size] });
  if (events.length) yield frame(0);

  for (let turn = 1; turn <= MAX_TURNS; turn++) {
    events = [];
    for (const atk of order) {
      if (!alive(atk)) continue;
      const other = 1 - atk.side;
      const foes = all[other]!;
      if (foes.size === 0) {
        if (events.length) yield frame(turn);
        return { seed, winner: atk.side };
      }
      const me = S(atk);
      me.low = false;
      refresh(atk);
      // ---- hiệu ứng đầu lượt ----
      for (const k of ["doc", "bong", "mau"] as const) {
        const d = me.dots[k];
        if (!d) continue;
        const left = hurt(atk, d.dmg);
        events.push({ turn, attacker: atk.id, target: atk.id, kind: "dot", attack: k, mode: "-", gap, damage: d.dmg, targetHp: left, effect: k });
        if (--d.turns <= 0) delete me.dots[k];
      }
      if (!alive(atk)) continue;
      if (me.skip > 0) {
        me.skip--;
        events.push({ turn, attacker: atk.id, target: atk.id, kind: "skip", attack: "-", mode: "-", gap, damage: 0, targetHp: me.hp });
        continue;
      }
      // ---- chọn đòn + mục tiêu ----
      const melee = (a: AttackDef) => a.mode === "gan" && fly(atk) < 1; // đánh gần trên mặt đất
      let focus:Fighter|undefined;
      if(tactical){
        const targets=atks(atk).every(melee) ? ground[other]! : foes;
        if(!targets.size)continue;
        focus=aim(atk,targets,turn);
        const rider=ridersByMount.get(atk.id);
        if(!rider || !alive(rider))move(atk,focus,turn);
        gap=cells(atk,focus);
      }
      let best: { a: AttackDef; pool: RankedPool<Fighter>; score: number } | undefined;
      for (const a of atks(atk)) {
        if (!usable(atk, a)) continue;
        const pool = melee(a) ? ground[other]! : foes;
        if (!pool.size || (focus && melee(a) && !accessible(focus))) continue;
        const base = a.dmg === "phep" ? atk.stats[I.MAG]! : atk.stats[I.ATK]!;
        let score = base * a.power * Math.min(a.targets, pool.size);
        if (a.mode === "xa" && gap <= 1) score = Math.floor((score * RANGED_CLOSE) / 100);
        if (a.mode !== "xa" && mount(atk)) score = Math.floor((score * MOUNTED_CHARGE) / 100);
        if (a.effect) score = Math.floor((score * (1000 + a.effect.chance / 4)) / 1000); // hiệu ứng cộng tối đa 25%
        if (!best || score > best.score) best = { a, pool, score };
      }
      if (!best) continue; // chưa với tới ai: đang tiến lại (hoặc địch bay cao ngoài tầm)
      if (best.a.mode !== "xa" && fly(atk) >= 2) me.low = rng.int(1000) < FLY_LOW_CHANCE; // sà xuống đánh: có lúc bị vướng lại
      refresh(atk);
      const { a, pool } = best;
      const picks: Fighter[] = [];
      for (let i = Math.min(a.targets, pool.size); i > 0; i--) {
        const target = focus ? (picks.length ? aim(atk,pool,turn) : focus) : pool.at(rng.int(pool.size));
        picks.push(target);
        pool.set(target, false);
      }
      for (const target of picks) pool.set(target, true);
      for (const tgt of picks) {
        if(tactical){
          gap=cells(atk,tgt);
          if(!usable(atk,a))continue;
        }
        const s = atk.stats, t = tgt.stats, ts = S(tgt);
        // né = EVA / (EVA + 20 + PER kẻ đánh), trần 60% (75% với con bay cao trước đòn gần), phần nghìn
        const eva = ts.skip > 0 ? 0 : t[I.EVA]!; // đang choáng/trói thì không né được
        let dodge = Math.floor((eva * 1000) / (eva + 2000 + s[I.PER]!));
        dodge = melee(a) && fly(tgt) >= 2 ? Math.min(750, dodge + FLY_DODGE_VS_MELEE) : Math.min(600, dodge);
        if (rng.int(1000) < dodge) {
          events.push({ turn, attacker: atk.id, target: tgt.id, kind: "miss", attack: a.id, mode: a.mode, gap, damage: 0, targetHp: ts.hp });
          continue;
        }
        const phep = a.dmg === "phep";
        const pow = phep ? s[I.MAG]! : s[I.ATK]!;
        if (pow <= 0) continue; // không có sức đánh thì không gây sát thương
        const r = rng.range(90, 110);
        let raw = Math.floor((pow * a.power * r) / 10000);
        if (a.mode === "xa" && gap <= 1) raw = Math.floor((raw * RANGED_CLOSE) / 100);
        if (a.mode !== "xa" && mount(atk)) raw = Math.floor((raw * MOUNTED_CHARGE) / 100);
        const def = phep ? t[I.MRS]! : ts.defDown ? Math.floor((t[I.DEF]! * 70) / 100) : t[I.DEF]!;
        let dmg = Math.max(100, raw - Math.floor(def / 2));
        const crit = rng.int(1000) < Math.min(500, Math.floor(s[I.CRT]! / 10)); // CRT% → phần nghìn, trần 50%
        if (crit) dmg = Math.floor((dmg * 3) / 2);
        const left = hurt(tgt, dmg);
        let effect: EffectKind | undefined;
        if (a.effect && left > 0 && rng.int(1000) < a.effect.chance) {
          effect = a.effect.kind as EffectKind;
          if (effect === "doc") {
            const d = Math.max(0, s[I.TOX]! - Math.floor(t[I.TOX]! / 2)); // mỗi lượt = TOX kẻ đánh − ½ TOX nạn nhân
            if (d > 0) ts.dots.doc = { dmg: d, turns: a.effect.turns || POISON_TURNS }; else effect = undefined;
          } else if (effect === "bong") {
            const d = Math.max(0, 150 - Math.floor(t[I.HEAT]! / 2));
            if (d > 0) ts.dots.bong = { dmg: d, turns: a.effect.turns }; else effect = undefined;
          } else if (effect === "mau") ts.dots.mau = { dmg: Math.max(50, Math.floor(dmg / 5)), turns: a.effect.turns };
          else if (effect === "choang" || effect === "troi") ts.skip = Math.max(ts.skip, a.effect.turns);
          else ts.defDown = true; // giap
        }
        events.push({ turn, attacker: atk.id, target: tgt.id, kind: crit ? "crit" : "hit", attack: a.id, mode: a.mode, gap, damage: dmg, targetHp: left, effect });
        // ---- phản đòn khi bị đánh sát người (gần hoặc lao) ----
        if (a.mode !== "xa") {
          if (tgt.thorns) {
            const l = hurt(atk, tgt.thorns);
            events.push({ turn, attacker: tgt.id, target: atk.id, kind: "thorns", attack: "GAI", mode: "-", gap, damage: tgt.thorns, targetHp: l });
          }
          if (tgt.poisonSkin) {
            const d = Math.max(0, t[I.TOX]! - Math.floor(s[I.TOX]! / 2));
            if (d > 0) me.dots.doc = { dmg: d, turns: POISON_TURNS };
          }
        }
        if (!alive(atk)) break;
      }
    }
    // hết lượt: còn con chưa với tới địch thì hai bên tiến lại 1 ô
    if (!tactical && gap > 1 && order.some((f) => alive(f) && !atks(f).some((a) => usable(f, a)))) gap--;
    yield frame(turn);
  }
  return { seed, winner: null };
}

/** API cũ vẫn trả đầy đủ sự kiện; trận lớn dùng battleTurns để phát từng lượt. */
export function simulateBattle(seed: number, fighters: Fighter[], tactical = true): BattleResult {
  const events: BattleEvent[] = [];
  const turns = battleTurns(seed, fighters, tactical);
  for (;;) {
    const next = turns.next();
    if (next.done) return { ...next.value, events };
    for (const event of next.value.events) events.push(event);
  }
}

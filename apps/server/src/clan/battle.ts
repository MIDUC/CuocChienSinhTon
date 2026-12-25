/**
 * Một trận đánh: xếp đội xong thì hai bên tự lao vào nhau, không điều quân (Duc chốt).
 * Hàm thuần, chỉ số nguyên và Rng theo seed. Máy chủ tính kết quả, máy người chơi chạy lại đúng trận đó để chiếu.
 * Khoảng cách tính theo 1/100 bước chân. Căn bậc hai được IEEE quy định chính xác tới bit cuối nên máy nào cũng ra như nhau.
 */
import { Rng } from "@gameque/shared";
import { ARM_BEATS, ARTS, PATHS, type ArtFx, type ArtRow } from "./catalog.js";
import * as R from "./rules.js";

/** 0 hàng trước, 1 hàng giữa, 2 hàng sau, 3 sát thủ. */
export const ROWS = ["Hàng trước", "Hàng giữa", "Hàng sau", "Sát thủ"] as const;
export interface Fighter {
  /** Mã người trong bộ lạc; địch và vật gọi ra là 0. */
  id: number; name: string; row: number; path: number; realm: number; arm: number;
  /** Tầng trong cảnh giới, chỉ để tính lực chiến. */
  layer?: number;
  /** Máu lúc vào trận nếu chưa đầy. */
  now?: number;
  atk: number; def: number; hp: number; eva: number; acc: number; haste: number; run: number; range: number; calm: number;
  pierce: number; leech: number; pet: number;
  /** Biết kết trận. */
  rank: boolean;
  /** Ma, quỷ, xác: sợ chiêu trừ tà. */
  evil: boolean;
  /** Thú bốn chân, chỉ để vẽ. */
  beast: boolean;
  arts: number[];
  /** % sức của từng chiêu nhờ thuần thục, cùng thứ tự với arts. */
  skill: number[];
}
export interface BattleSetup { seed: number; mine: Fighter[]; foes: Fighter[]; /** Dưới bấy nhiêu % máu thì người bên mình lui. */ retreat: number }
export interface BattleResult { win: boolean; ms: number; /** Theo thứ tự trong `mine`: 0 còn đứng, 1 đã lui, 2 gục. */ mine: number[]; /** % máu còn lại của từng người bên mình. */ hp: number[]; left: number; /** Mã các chiêu mỗi người bên mình đã tung. */ used: number[][] }

const FIGHTING = 0, LEFT = 1, FALLEN = 2;
type BuffKey = "atk" | "def" | "acc" | "haste" | "pierce" | "guard";
export interface Unit {
  f: Fighter; side: 0 | 1; at: number; state: number; x: number; y: number; hp: number; max: number;
  /** Người gọi ra vật này; vật gọi ra không giữ được sân khi chủ đã rời trận. */
  owner?: Unit; until: number; kind: "man" | "pet" | "corpse" | "called"; raised: boolean;
  wait: number; ready: number[]; used: Set<number>; target?: Unit; crowd: number; hidden: boolean;
  shield: number; stun: number; slow: number; slowTo: number; weak: number; weakTo: number; crack: number; crackTo: number; burn: number; burnTo: number;
  buff: Record<BuffKey, [pct: number, until: number]>; raiseAt: number;
}
/** Chuyện vừa xảy ra trong một bước, để màn hình vẽ. */
export interface BattleEvent { kind: "hit" | "miss" | "art" | "heal" | "fall" | "leave" | "join"; by: Unit; to: Unit; n: number; art?: ArtRow }

const share = (n: number, pct: number) => Math.floor((n * pct) / 100);
const MA = PATHS.indexOf("Ma"), THE = PATHS.indexOf("Thể"), VU = PATHS.indexOf("Vu"), BEAST = PATHS.indexOf("Ngự Thú");
const BUFFS = ["atk", "def", "acc", "haste", "pierce", "guard"] as const;
const near = (a: Unit, b: Unit): number => { const x = a.x - b.x, y = a.y - b.y; return x * x + y * y; };

export class Battle {
  readonly units: Unit[] = [];
  readonly events: BattleEvent[] = [];
  now = 0; over = false; win = false;
  private readonly rng: Rng;
  private readonly sides: [Unit[], Unit[]] = [[], []];

  constructor(readonly setup: BattleSetup) {
    this.rng = new Rng(setup.seed >>> 0);
    this.line(setup.mine, 0); this.line(setup.foes, 1);
    for (const u of [...this.units]) if (u.f.path === BEAST && u.f.realm > 0) this.call(u, "pet", R.PET, 0);
    this.sort();
  }
  /** Xếp từng hàng dọc theo bề ngang sân, hai bên quay mặt vào nhau. */
  private line(list: readonly Fighter[], side: 0 | 1): void {
    const dir = side ? 1 : -1, wide = Math.max(5, Math.ceil(Math.sqrt(list.length * 3))), used = [0, 0, 0, 0], size = [0, 0, 0, 0];
    for (const f of list) size[f.row]!++;
    for (const f of list) {
      const k = used[f.row]!++, row = Math.floor(k / wide), inRow = Math.min(wide, size[f.row]! - row * wide), y = (k % wide) * 140 - (inRow - 1) * 70;
      const u = this.add(f, side, dir * (450 + (f.row === 3 ? 0 : f.row) * 280 + row * 110), y, "man");
      if (f.row === 3) { u.y = (k % 2 ? 1 : -1) * (wide * 70 + 300); u.hidden = true; }
    }
  }
  private add(f: Fighter, side: 0 | 1, x: number, y: number, kind: Unit["kind"], owner?: Unit, until = 0): Unit {
    const u: Unit = { f, side, at: this.units.length, state: FIGHTING, x, y, hp: Math.max(1, Math.min(f.hp, f.now ?? f.hp)), max: f.hp, owner, until, kind, raised: false, wait: this.rng.int(1000), ready: f.arts.map(() => 0), used: new Set(), crowd: 0, hidden: false,
      shield: 0, stun: 0, slow: 0, slowTo: 0, weak: 0, weakTo: 0, crack: 0, crackTo: 0, burn: 0, burnTo: 0, buff: { atk: [0, 0], def: [0, 0], acc: [0, 0], haste: [0, 0], pierce: [0, 0], guard: [0, 0] }, raiseAt: R.CORPSE_MS };
    this.units.push(u); return u;
  }
  private sort(): void { for (const s of [0, 1] as const) this.sides[s] = this.units.filter((u) => u.side === s && u.state === FIGHTING); }
  private say(kind: BattleEvent["kind"], by: Unit, to: Unit, n = 0, art?: ArtRow): void { this.events.push({ kind, by, to, n, art }); }

  // ── Vật gọi ra ──
  private call(u: Unit, kind: "pet" | "called", pct: readonly [number, number, number], ms: number): void {
    const more = kind === "pet" ? 100 + u.f.pet : 100, f: Fighter = { ...u.f, id: 0, name: kind === "pet" ? "Linh thú" : "Vật gọi ra", row: 0, path: -1, arm: 0, arts: [], skill: [], range: R.MELEE, rank: false, leech: 0, pet: 0, beast: kind === "pet", evil: u.f.path === MA, atk: share(share(u.f.atk, pct[0]), more), def: share(u.f.def, pct[1]), hp: Math.max(1, share(share(u.f.hp, pct[2]), more)), run: 40 };
    this.say("join", u, this.add(f, u.side, u.x + (u.side ? -150 : 150), u.y + this.rng.range(-120, 120), kind, u, ms && this.now + ms));
  }
  private corpses(u: Unit): number { return this.units.reduce((n, x) => n + (x.owner === u && x.kind === "corpse" && x.state === FIGHTING ? 1 : 0), 0); }
  /** Ma dựng xác gần nhất, kể cả xác quân mình. */
  private raise(u: Unit, extra = 0): boolean {
    if (this.corpses(u) >= R.CORPSES[u.f.realm]! + extra) return false;
    let best: Unit | undefined, far = Infinity;
    for (const x of this.units) if (x.state === FALLEN && x.kind === "man" && !x.raised) { const d = near(u, x); if (d < far) { far = d; best = x; } }
    if (!best) return false;
    best.raised = true;
    const f: Fighter = { ...best.f, id: 0, name: "Xác", row: 0, path: -1, arts: [], skill: [], range: R.MELEE, rank: false, evil: true, leech: 0, atk: share(best.f.atk, R.CORPSE_PCT), def: share(best.f.def, R.CORPSE_PCT), hp: Math.max(1, share(best.f.hp, R.CORPSE_PCT)) };
    this.say("join", u, this.add(f, u.side, best.x, best.y, "corpse", u)); return true;
  }

  // ── Tính đòn ──
  private pct(u: Unit, key: BuffKey): number { const b = u.buff[key]; return b[1] > this.now ? b[0] : 0; }
  private speed(u: Unit): number { return Math.max(20, share(u.f.haste + this.pct(u, "haste"), 100 - (u.slowTo > this.now ? u.slow : 0))); }
  private hurt(u: Unit, m: Unit, n: number): void {
    let left = share(n, 100 - this.pct(m, "guard"));
    if (m.shield > 0) { const eat = Math.min(m.shield, left); m.shield -= eat; left -= eat; }
    m.hp -= left;
    if (m.hp <= 0) { m.hp = 0; m.state = FALLEN; this.say("fall", u, m); }
  }
  /** Một đòn vào một người. `pct` là % sức của chiêu. */
  private strike(u: Unit, m: Unit, pct: number, fx: ArtFx | undefined, art: ArtRow | undefined, sneak: boolean): void {
    const acc = share(u.f.acc, 100 + this.pct(u, "acc"));
    if (this.rng.int(1000) >= Math.max(R.HIT_MIN * 10, Math.floor((acc * 1000) / Math.max(1, m.f.eva)))) { this.say("miss", u, m, 0, art); return; }
    let atk = share(u.f.atk, 100 + this.pct(u, "atk") - (u.weakTo > this.now ? u.weak : 0));
    if (u.f.path === THE) atk = share(atk, 100 + Math.floor((R.RAGE_PCT * (u.max - u.hp)) / u.max));
    if (u.kind === "man" && u.f.path === BEAST && this.units.some((x) => x.owner === u && x.kind === "pet" && x.state === FIGHTING)) atk = share(atk, R.PET_OWNER_PCT);
    if (u.f.arm && ARM_BEATS[u.f.arm] === m.f.arm) atk = share(atk, 100 + R.ARM_BEATS_PCT);
    if (sneak) atk *= R.SNEAK_TIMES;
    let def = share(share(m.f.def, 100 + this.pct(m, "def") - (m.crackTo > this.now ? m.crack : 0)), 100 - Math.min(100, u.f.pierce + (fx?.pierce ?? 0) + this.pct(u, "pierce")));
    if (u.f.rank) def = Math.floor(def / Math.max(1, Math.min(R.RANK_MAX, m.crowd)));
    let n = u.f.path === VU ? Math.max(share(atk, R.POISON_PCT), atk - def) : Math.max(0, atk - def);
    n = share(n, pct + (fx?.boost ?? 0)); if (fx?.evil && m.f.evil) n = share(n, 100 + fx.evil);
    this.say("hit", u, m, n, art);
    if (n) this.hurt(u, m, n);
    const leech = u.f.leech + (fx?.leech ?? 0); if (leech && n) u.hp = Math.min(u.max, u.hp + share(n, leech));
    if (!fx || m.state !== FIGHTING) return;
    const resist = (ms: number) => Math.floor((ms * R.CALM_HALF) / (m.f.calm + R.CALM_HALF));
    if (fx.stun && this.rng.int(100) < (fx.stunPct ?? 100)) m.stun = Math.max(m.stun, this.now + resist(fx.stun));
    if (fx.slow) { m.slow = Math.max(m.slowTo > this.now ? m.slow : 0, fx.slow); m.slowTo = this.now + resist(fx.slowMs!); }
    if (fx.weak) { m.weak = fx.weak; m.weakTo = this.now + fx.weakMs!; }
    if (fx.crack) { m.crack = fx.crack; m.crackTo = this.now + fx.crackMs!; }
    if (fx.burn) { m.burn = Math.max(m.burnTo > this.now ? m.burn : 0, Math.floor((share(atk, R.BURN_ATK_PCT) * R.STEP_MS) / fx.burn)); m.burnTo = this.now + fx.burn; }
    if (fx.taunt && !m.hidden) m.target = u;
  }
  /** Những người cùng dính đòn quanh mục tiêu. `below`: chỉ lan sang người thấp hơn cảnh giới này. */
  private around(m: Unit, count: number, reach: number, below = 9): Unit[] {
    const out = [m];
    for (const x of this.sides[m.side]) { if (out.length >= count) break; if (x !== m && x.state === FIGHTING && !x.hidden && x.f.realm < below && near(x, m) < reach * reach) out.push(x); }
    return out;
  }

  // ── Chiêu ──
  /** Chiêu cứu người, tăng sức chỉ dùng khi có người cần. Trả về true nếu đã ra chiêu. */
  private help(u: Unit, a: ArtRow, skill: number): boolean {
    const fx = a.fx, team = this.sides[u.side].filter((x) => x.state === FIGHTING);
    if (a.type === "heal" || fx.healHp) {
      const list = fx.self ? [u] : team; let weak = list[0]!;
      for (const x of list) if (x.hp * weak.max < weak.hp * x.max) weak = x;
      if (weak.hp * 2 >= weak.max) return false;
      for (const x of fx.all ? team : [weak]) this.heal(u, x, share(share(u.f.atk, fx.healPct ?? 0) + share(x.max, fx.healHp ?? 0), skill), a);
      if (fx.cleanse) for (const x of team) this.cleanse(x);
      return true;
    }
    if (a.type === "summon") {
      if (fx.raise) { let n = 0; while (n < fx.raise && this.raise(u, fx.raise)) n++; return n > 0; }
      if (fx.guard) return this.bless(u, a, team, skill);
      for (let k = 0; k < fx.summon!; k++) this.call(u, "called", R.CALLED, fx.ms!);
      return true;
    }
    if (fx.cleanse) { const sick = team.filter((x) => x.stun > this.now || x.slowTo > this.now || x.burnTo > this.now || x.weakTo > this.now || x.crackTo > this.now); if (!sick.length) return false; for (const x of fx.all ? sick : sick.slice(0, 1)) this.cleanse(x); return true; }
    return this.bless(u, a, team, skill);
  }
  private bless(u: Unit, a: ArtRow, team: readonly Unit[], skill: number): boolean {
    const fx = a.fx; let one = u;
    if (!fx.self && !fx.all) for (const x of team) if (fx.shield ? x.hp * one.max < one.hp * x.max : x.f.atk > one.f.atk) one = x;
    const list = fx.all ? team : [one];
    if (fx.shield) { const n = share(share(u.max, fx.shield), skill), need = list.filter((x) => x.shield < n && x.hp < x.max); if (!need.length) return false; for (const x of need) { x.shield = n; this.say("heal", u, x, 0, a); } return true; }
    if (list.every((x) => BUFFS.every((k) => !fx[k] || this.pct(x, k) >= fx[k]!))) return false;
    for (const x of list) this.lift(x, fx);
    this.say("art", u, u, 0, a);
    if (fx.taunt) for (const m of this.around(u.target ?? u, R.MANY, 500)) if (m.side !== u.side) m.target = u;
    return true;
  }
  private lift(x: Unit, fx: ArtFx): void { for (const k of BUFFS) if (fx[k] && this.pct(x, k) <= fx[k]!) x.buff[k] = [fx[k]!, this.now + fx.ms!]; }
  private heal(u: Unit, x: Unit, n: number, a: ArtRow): void { x.hp = Math.min(x.max, x.hp + n); this.say("heal", u, x, n, a); }
  private cleanse(x: Unit): void { x.stun = x.slowTo = x.weakTo = x.crackTo = x.burnTo = 0; }

  /** Chiêu mạnh nhất đã hồi thì dùng trước (Duc chốt); hết chiêu thì đánh thường. */
  private attack(u: Unit, m: Unit): void {
    const sneak = u.hidden; u.hidden = false; let best = -1;
    for (let k = 0; k < u.f.arts.length; k++) {
      if (u.ready[k]! > this.now) continue;
      const a = ARTS.get(u.f.arts[k]!)!;
      if (a.pct) { if (best < 0 || share(a.pct, u.f.skill[k]!) > share(ARTS.get(u.f.arts[best]!)!.pct!, u.f.skill[best]!)) best = k; }
      else if (this.help(u, a, u.f.skill[k]!)) { u.used.add(a.id); u.ready[k] = this.now + a.cd! * 1000; return; }
    }
    const splash = R.SPLASH[u.kind === "man" ? u.f.realm : 0]!;
    if (best < 0) { for (const x of this.around(m, splash, R.SPLASH_REACH, u.f.realm)) this.strike(u, x, 100, undefined, undefined, sneak); return; }
    const a = ARTS.get(u.f.arts[best]!)!, wide = a.type !== "one"; u.ready[best] = this.now + a.cd! * 1000; u.used.add(a.id);
    this.say("art", u, m, 0, a);
    for (const x of this.around(m, a.fx.all ? R.MANY_ALL : wide ? R.MANY : splash, a.fx.all ? 3000 : R.SPLASH_REACH + 100, wide ? 9 : u.f.realm)) this.strike(u, x, share(a.pct!, u.f.skill[best]!), a.fx, a, sneak);
    if (a.fx.ms) this.lift(u, a.fx);
    if (a.fx.healHp) for (const x of this.sides[u.side]) if (x.state === FIGHTING) this.heal(u, x, share(x.max, a.fx.healHp), a);
  }
  private aim(u: Unit): Unit | undefined {
    let best: Unit | undefined, score = Infinity;
    for (const x of this.sides[u.side ? 0 : 1]) {
      if (x.state !== FIGHTING || x.hidden) continue;
      let d = near(u, x);
      if (u.f.row === 3 && u.kind === "man") d = Math.floor(d / 5) + Math.floor((x.hp * 2_000_000) / x.max) - (x.f.row === 2 ? 1_000_000 : 0);
      else if (u.f.range < 200 && x.crowd >= R.RANK_MAX && x !== u.target) d += 4_000_000;
      if (d < score) { score = d; best = x; }
    }
    return best;
  }

  /** Chạy thêm một bước. `events` là chuyện của riêng bước này. */
  step(): void {
    if (this.over) return;
    this.events.length = 0; this.now += R.STEP_MS; this.sort();
    const beat = Math.floor(this.now / R.STEP_MS);
    for (const u of this.units) u.crowd = 0;
    for (const u of this.units) if (u.state === FIGHTING && u.target) u.target.crowd++;
    // Bên nào được đánh trước trong bước này là ngẫu nhiên, để không bên nào có lợi.
    const first = this.rng.int(2);
    for (const s of [first, 1 - first]) for (const u of this.sides[s as 0 | 1]) this.live(u, beat);
    this.finish();
  }
  private live(u: Unit, beat: number): void {
    if (u.state !== FIGHTING) return;
    if ((u.until && u.until <= this.now) || (u.owner && u.owner.state !== FIGHTING)) { u.state = LEFT; this.say("leave", u, u); return; }
    if (u.burnTo > this.now) { this.hurt(u, u, u.burn); if (u.state !== FIGHTING as number) return; }
    if (!u.side && u.kind === "man" && u.hp * 100 < u.max * this.setup.retreat) { u.state = LEFT; this.say("leave", u, u); return; }
    if (u.f.path === MA && u.kind === "man" && u.raiseAt <= this.now) u.raiseAt = this.now + (this.raise(u) ? R.CORPSE_MS : 1000);
    if (u.stun > this.now) return;
    if (!u.target || u.target.state !== FIGHTING || (beat + u.at) % 5 === 0) u.target = this.aim(u);
    const m = u.target; if (!m) return;
    const speed = this.speed(u), d = Math.floor(Math.sqrt(near(u, m)));
    u.wait -= Math.floor((R.STEP_MS * speed) / 100);
    if (d > u.f.range) {
      const go = Math.min(d, Math.floor((R.WALK * (speed + u.f.run) * R.STEP_MS) / 100000));
      u.x += Math.trunc(((m.x - u.x) * go) / d); u.y += Math.trunc(((m.y - u.y) * go) / d); return;
    }
    if (u.wait > 0) return;
    u.wait = Math.max(0, u.wait + (u.f.path < 0 ? 1000 : R.ATTACK_MS[u.f.path]!)); this.attack(u, m);
  }
  private finish(): void {
    const alive = [0, 1].map((s) => this.units.some((u) => u.side === s && u.kind === "man" && u.state === FIGHTING));
    if (alive[0] && alive[1] && this.now < R.BATTLE_MS) return;
    this.over = true; this.win = alive[0]! && !alive[1];
  }
  result(): BattleResult { return { win: this.win, ms: this.now, mine: this.units.slice(0, this.setup.mine.length).map((u) => u.state), hp: this.units.slice(0, this.setup.mine.length).map((u) => Math.max(0, Math.floor((u.hp * 100) / Math.max(1, u.max)))), left: this.units.filter((u) => u.side === 1 && u.kind === "man" && u.state === FIGHTING).length, used: this.units.slice(0, this.setup.mine.length).map((u) => [...u.used]) }; }
}
/** Chạy hết trận, trả kết quả. */
export function fight(setup: BattleSetup): BattleResult { const b = new Battle(setup); while (!b.over) b.step(); return b.result(); }

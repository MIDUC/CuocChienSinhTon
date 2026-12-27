import { bless, essenceReward } from "./relic.js";
import { equipped, SLOTS } from "./gear.js";
/** Lính, đội đi ải, và việc xảy ra sau trận. */
import { ARTS, BUILDINGS, TRAINS, type ArtRow, type EffectKey } from "./catalog.js";
import { library, practise, writing } from "./books.js";
import { fight, type BattleSetup, type Fighter } from "./battle.js";
import { actionRng, byId, count, gain, isAdult, person, remove, share, sumOf, type Clan, type YearLog } from "./clan.js";
import { personFighter, power } from "./fighters.js";
import type { Prize } from "./gacha.js";
import { cellId, cellLevel, strengths, type Tally } from "./land.js";
import { FLAG, KNOWN, ageOf, has, healOne, heavy, nameOf, setFlag, type Person } from "./people.js";
import * as R from "./rules.js";
import { STAGES, chapterOf, foesOf, isBoss } from "./stages.js";
import { GameError } from "../game/model.js";

// ── Lính ──
const TRAIN: EffectKey = "huan_luyen";
/** Chỗ luyện theo từng binh chủng, của các trại đang chạy. */
function camps(t: Clan): number[] {
  const out: number[] = [], pow = strengths(t.cells,t.extra.lots);
  t.cells.forEach((cell, at) => {
    if (!cell) return;
    const b = BUILDINGS.get(cellId(cell))!; if (b.effect !== TRAIN || !t.runs[at]) return;
    const n = Math.max(1, share(share(R.TRAIN_SLOTS[cellLevel(cell) - 1]!, pow[at]!), t.runs[at]!)), arm = TRAINS.get(b.id) ?? 0;
    for (let k = 0; k < n; k++) out.push(arm);
  });
  return out;
}
export const soldiers = (t: Clan): number => t.people.reduce((n, p) => n + (p.flags & FLAG.SOLDIER ? 1 : 0), 0);
/** Mỗi năm: ai hết tuổi hoặc bước vào tu luyện thì thôi lính, chỗ trống nhận người giỏi võ nhất, rồi cả trại luyện thêm. */
export function trainYear(t: Clan): void {
  const slots = camps(t), army = t.people.filter((p) => has(p, FLAG.SOLDIER));
  if (!slots.length && !army.length) return;
  const adults = t.people.reduce((n, p) => n + (isAdult(p, t.year) ? 1 : 0), 0), max = Math.min(slots.length, share(adults, R.SOLDIER_MAX_PCT)), free = [...slots]; let n = 0;
  for (const p of army.sort((a, b) => b.drill - a.drill || a.id - b.id)) {
    const at = free.indexOf(p.arm);
    if (at < 0 || n >= max || p.realm > 0 || ageOf(p, t.year) >= R.SOLDIER_END) setFlag(p, FLAG.SOLDIER, false); else { free.splice(at, 1); n++; }
  }
  if (n < max) {
    const keepers = new Set(t.keepers), ok = t.people.filter((p) => !p.roots && !has(p, FLAG.SOLDIER) && !keepers.has(p.id) && ageOf(p, t.year) >= R.SOLDIER_FROM && ageOf(p, t.year) <= R.SOLDIER_TO).sort((a, b) => b.voc[5]! - a.voc[5]! || a.id - b.id);
    for (const p of ok.slice(0, max - n)) { setFlag(p, FLAG.SOLDIER, true); p.arm = free.shift()!; }
  }
  for (const p of t.people) if (has(p, FLAG.SOLDIER)) p.drill = Math.min(R.DRILL_MAX, p.drill + R.DRILL_STEP + Math.floor(p.voc[5]! / R.DRILL_VOC));
}
export function healYear(t: Clan): void { for (const p of t.people) healOne(p); }
/** Xưởng binh khí, giáp trụ cộng cho lính bấy nhiêu %. */
export const armoury = (t: Clan, sum: Tally = sumOf(t)): number => { const n = Math.max(1, soldiers(t)); return Math.floor((R.ARMOURY_PCT * Math.min(n, sum.served.chi_so_linh ?? 0)) / n); };

// ── Đội ──
export interface Seat { id: number; row: number }
export const teamMax = (stage: number): number => R.TEAM_MAX[chapterOf(stage)]!;
/** Người đang bế quan vẫn ra trận được, đánh xong lại vào bế quan. */
export function cannotFight(t: Clan, p: Person): string | undefined {
  if (!isAdult(p, t.year)) return "còn nhỏ hoặc đã già"; if (heavy(p)) return `bị thương nặng, còn ${100 - p.hurt}% máu`; if (p.rest) return `đang nghỉ ${p.rest} năm`;
  if (writing(t, p.id)) return "đang viết sách";
  return undefined;
}
const named = (t: Clan, p: Person) => nameOf(t.seed, p.id, p.sex, p.surname);
export interface Muster { books: readonly ArtRow[]; armoury: number }
export const muster = (t: Clan): Muster => ({ books: library(t), armoury: armoury(t) });
export const fighterOf = (t: Clan, p: Person, m: Muster, row?: number): Fighter => bless(t, p, equipped(personFighter(p, named(t, p), m.books, m.armoury, row), t.worn.get(p.id)));
/** Sức hiện cho người chơi: chưa biết hệ hợp thì không tính thể chất, để con số không làm lộ. */
export const shownFighter = (t: Clan, p: Person, m: Muster): Fighter => fighterOf(t, p.known & KNOWN.PATH || !p.traits.length ? p : { ...p, traits: p.traits.filter((x) => x & 1) }, m);
export function seatOf(t: Clan, p: Person, m: Muster): Seat & { power: number } {
  const f = shownFighter(t, p, m);
  return { id: p.id, row: f.row, power: power(f) };
}
/** Đội mạnh nhất đang ra trận được. */
export function bestTeam(t: Clan, size: number, m: Muster = muster(t)): Seat[] {
  return t.people.filter((p) => !cannotFight(t, p)).map((p) => seatOf(t, p, m)).sort((a, b) => b.power - a.power || a.id - b.id).slice(0, size).map(({ id, row }) => ({ id, row }));
}
/** Lực chiến để xếp hạng: tổng sức của 10 người mạnh nhất, kể cả người đang dưỡng thương, nên không tụt sau mỗi trận.
 *  Tính mỗi lần lưu nên chỉ xét 60 người đứng đầu theo cảnh giới, tầng rồi tới lính luyện lâu; dân thường không bao giờ lọt vào. */
export function strengthOf(t: Clan): number {
  const m = muster(t);
  const key = (p: Person) => (p.realm * 100 + p.layer) * 1000 + p.drill;
  return t.people.filter((p) => isAdult(p, t.year)).sort((a, b) => key(b) - key(a) || a.id - b.id).slice(0, 60).map((p) => seatOf(t, p, m).power).sort((a, b) => b - a).slice(0, 10).reduce((n, x) => n + x, 0);
}
const fail = (why: string): never => { throw new GameError(why); };
/** Kiểm tra đội và dựng trận; không đổi gì trong bộ lạc. */
export function prepare(t: Clan, stage: number, team: readonly Seat[], retreat: number, seed: number): BattleSetup {
  if (stage < 0 || stage >= STAGES || stage > t.stage) fail("Chưa mở ải này. Thắng ải trước đã.");
  if (chapterOf(stage) > t.tier) fail("Chương này mở khi lên cấp tiếp theo.");
  if (!team.length) fail("Chọn ít nhất một người."); if (team.length > teamMax(stage)) fail(`Ải này đi tối đa ${teamMax(stage)} người.`);
  if (new Set(team.map((s) => s.id)).size !== team.length) fail("Có người bị chọn hai lần.");
  const m = muster(t);
  return { seed, retreat, foes: [...foesOf(stage)], mine: team.map((s) => { const p = person(t, s.id) ?? fail("Có người không còn trong bộ lạc."), why = cannotFight(t, p); if (why) fail(`${named(t, p)} ${why}.`); const f = fighterOf(t, p, m, s.row); if (p.hurt) f.now = Math.floor((f.hp * (100 - p.hurt)) / 100); return f; }) };
}

export interface Fallen { id: number; name: string; fate: "hurt" | "down" | "dead"; /** % máu còn lại. */ hp: number }
export interface StageResult { stage: number; setup: BattleSetup; win: boolean; first: boolean; losses: Fallen[] }
/** Đi ải: đánh, tính thương vong, trao thưởng. */
export function runStage(t: Clan, stage: number, team: readonly Seat[], retreat: number, log: YearLog): { battle: StageResult; prizes: Prize[] } {
  const first = stage === t.stage;
  if (!first && stage < t.stage && t.replays >= R.REPLAYS_PER_DAY) fail(`Hôm nay đã đánh lại đủ ${R.REPLAYS_PER_DAY} ải. Ngày mai đánh tiếp được.`);
  const rng = actionRng(t), setup = prepare(t, stage, team, retreat, rng.nextU32()), out = fight(setup), losses: Fallen[] = [], dead = new Set<number>();
  t.team = team.map((s) => ({ ...s })); t.retreat = retreat; count(t, "fights");
  team.forEach((s, k) => {
    const p = person(t, s.id)!, state = out.mine[k]!; if (!state) { p.hurt = Math.min(R.HURT_MAX, 100 - out.hp[k]!); return; } // còn đứng: giữ số máu còn lại
    const add = (fate: Fallen["fate"], hp: number) => { p.hurt = Math.min(R.HURT_MAX, 100 - hp); losses.push({ id: p.id, name: named(t, p), fate, hp: 100 - p.hurt }); };
    if (state === 1) add("hurt", out.hp[k]!); else if (has(p, FLAG.SUMMONED) || rng.int(100) >= R.FALL_DEATH_PCT) add("down", R.DOWN_LEFT_PCT); else { dead.add(p.id); add("dead", 0); }
  });
  team.forEach((x, k) => { if (!dead.has(x.id)) practise(t, person(t, x.id)!, out.used[k]!); });
  for (const id of dead) log.events.push({ kind: "fallen", who: person(t, id)!, n: stage });
  if (dead.size) { log.deaths += dead.size; remove(t, dead, byId(t)); }
  const prizes = out.win ? reward(t, rng, stage, first) : [];
  if (out.win && first) { t.stage++; count(t, "stages"); if (isBoss(stage)) log.events.push({ kind: "stage", n: stage }); } else if (out.win) t.replays++;
  return { battle: { stage, setup, win: out.win, first, losses }, prizes };
}
function reward(t: Clan, rng: ReturnType<typeof actionRng>, stage: number, first: boolean): Prize[] {
  const c = chapterOf(stage), out: Prize[] = [], part = (n: number) => first ? n * (isBoss(stage) ? R.BOSS_TIMES : 1) : Math.floor(n / R.REPLAY_DIV);
  if (first) {
    // Lần đầu qua ải nhận một món theo vòng, ải đầu lĩnh cho phẩm cao hơn.
    const code = (stage % SLOTS.length) * 2 + (isBoss(stage) ? 2 : 1);
    t.gear[code-1]!++; out.push({ kind: "gear", code });
  }
  const essence = essenceReward(first, isBoss(stage));
  t.essence += essence; out.push({ kind: "essence", count: essence });
  const goods = (good: number, n: number) => { if (n) { gain(t, good, n * R.CENT); out.push({ kind: "goods", good, count: n }); } };
  if (first) { const n = part(R.STAGE_GOLD[c]!); t.gold += n; out.push({ kind: "gold", count: n }); }
  const silver = part(R.STAGE_SILVER[c]!); t.silver += silver * R.CENT; out.push({ kind: "silver", count: silver });
  goods(16, part(R.STAGE_STONES[c]!)); goods(14, part(R.STAGE_HERBS[c]!));
  if (first || rng.int(100) < R.REPLAY_BOOK_PCT) {
    // Hết sách phẩm này của các hệ đã chọn thì lấy phẩm thấp hơn.
    for (let grade = R.STAGE_BOOK[c]! + (isBoss(stage) ? 1 : 0); grade > 0; grade--) {
      const list = [...ARTS.values()].filter((a) => a.grade === grade && !t.books.includes(a.id)); if (!list.length) continue;
      const a = rng.pick(list); t.books = [...t.books, a.id]; out.push({ kind: "book", id: a.id }); break;
    }
  }
  return out;
}

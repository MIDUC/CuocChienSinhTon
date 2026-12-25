/** Từ người dân, lính, tu sĩ hoặc địch ra chỉ số trong trận. */
import { ARMS, ARTS, PATHS, PATH_ATTRS, PATH_ROOTS, type ArtRow } from "./catalog.js";
import type { Fighter } from "./battle.js";
import { activeFx, sumFx, type Person } from "./people.js";
import * as R from "./rules.js";

const share = (n: number, pct: number) => Math.floor((n * pct) / 100);
const MA = PATHS.indexOf("Ma"), SOUND = PATHS.indexOf("Âm Luật"), VU = PATHS.indexOf("Vu");
const BONE = 0, BODY = 1, AGILE = 2, EYE = 3, CALM = 5;
/** Hệ lấy công từ thuộc tính khác Căn cốt. */
const ATK_FROM: readonly (number | undefined)[] = PATHS.map((n) => ({ "Họa": EYE, "Âm Luật": EYE, "Vu": EYE, "Nho": CALM, "Phật": BODY, "Ngự Thú": CALM } as Record<string, number>)[n]);

/** Thuộc tính sau khi cộng phần của mọi tầng đã qua. */
export function grown(attrs: readonly number[], path: number, realm: number, layer: number): number[] {
  const add = [0, 0, 0], own = PATH_ATTRS[path];
  for (let r = 1; r <= realm; r++) { const times = r < realm ? R.LAYERS : r === R.LAYER_ATTR.length - 1 ? 1 : layer; for (let k = 0; k < 3; k++) add[k]! += R.LAYER_ATTR[r]![k]! * times; }
  return attrs.map((n, k) => n + (own && k === own[0] ? add[0]! : own && k === own[1] ? add[1]! : add[2]!));
}
/** Máu, công, thủ cộng thêm qua các lần đột phá. byBone: tính theo căn cốt gốc của người đó; quái luôn tính như căn cốt chuẩn. */
export function layerStats(bone: number, realm: number, layer: number, byBone = true): [number, number, number] {
  const out: [number, number, number] = realm > 0 ? [...R.FIRST_STATS] : [0, 0, 0], pct = byBone ? Math.max(R.BONE_MIN_PCT, (bone * 100) / R.BONE_STD) : 100;
  for (let r = 1; r <= realm && r < R.LAYER_STATS.length; r++) { const times = r < realm ? R.LAYERS : r === R.LAYER_STATS.length - 1 ? 1 : layer; for (let k = 0; k < 3; k++) out[k]! += R.LAYER_STATS[r]![k]! * times; }
  return out.map((n) => Math.floor((n * pct) / 100)) as [number, number, number];
}
/** Công pháp một người dùng được: đúng hệ, đủ cảnh giới, có linh căn cần thiết. */
export const canLearn = (a: ArtRow, path: number, roots: number, realm: number, layer: number): boolean =>
  a.path === path && realm >= [1, 1, 2, 3, 4][a.grade]! && (a.grade !== 1 || realm > 1 || layer >= 5) && (!a.roots || (a.roots & roots) !== 0);

export const activeArt = (learned: readonly ArtRow[], kind: number, chosen = 0): ArtRow | undefined =>
  learned.reduce<ArtRow | undefined>((best, x) => x.kind !== kind || best?.id === chosen ? best : x.id === chosen || !best || x.grade > best.grade ? x : best, undefined);
export const skillOf = (skills: readonly number[], art: number): number => { for (let k = 0; k < skills.length; k += 2) if (skills[k] === art) return skills[k + 1]!; return 0; };
export const skillLevel = (points: number): number => { let n = 0; while (n < R.SKILL_POINTS.length - 1 && points >= R.SKILL_POINTS[n + 1]!) n++; return n; };

export interface Maker { id?: number; name: string; attrs: readonly number[]; path: number; realm: number; layer: number; roots: number; arts: readonly ArtRow[]; arm?: number; drill?: number; armoury?: number; row?: number; evil?: boolean; beast?: boolean; heart?: number; feet?: number; skills?: readonly number[]; /** Cộng khi đột phá theo căn cốt riêng (người trong bộ lạc). */ bone?: boolean; fx?: { dmg: number; hp: number; def: number; eva: number; haste: number } }
export function makeFighter(m: Maker): Fighter {
  const a = grown(m.attrs, m.path, m.realm, m.layer), drill = m.drill ?? 0, tu = m.realm > 0 && m.path >= 0, fx = m.fx ?? { dmg: 0, hp: 0, def: 0, eva: 0, haste: 0 };
  const [upHp, upAtk, upDef] = layerStats(m.attrs[BONE] ?? R.BONE_STD, tu ? m.realm : 0, m.layer, !!m.bone);
  a[BODY]! += drill; a[BONE]! += drill >> 1;
  const learn = m.arts.filter((x) => canLearn(x, m.path, m.roots, m.realm, m.layer));
  const moves = learn.filter((x) => x.kind === 1 || x.kind === 3);
  // Mỗi lúc chỉ vận một tâm pháp và một bộ pháp: cuốn người chơi chọn, không thì cuốn phẩm cao nhất.
  const heart = activeArt(learn, 0, m.heart)?.fx ?? {}, feet = activeArt(learn, 2, m.feet)?.fx ?? {};
  const from = tu ? ATK_FROM[m.path] : undefined, arm = tu ? 0 : m.arm ?? 0, [armAtk, armDef, armRange, armRun] = arm || !tu ? R.ARM_STATS[arm]! : [0, 0, 0, 0], armoury = 100 + (m.armoury ?? 0);
  const atk = Math.max(share(a[BONE]!, R.ATK_BONE), from === undefined ? 0 : share(a[from]!, from === BODY ? R.ATK_BODY : m.path === SOUND ? R.ATK_SOUND : R.ATK_OTHER)) + armAtk + upAtk;
  const range = tu ? R.PATH_RANGE[m.path]! : armRange;
  return {
    id: m.id ?? 0, name: m.name, layer: m.layer, row: m.row ?? defaultRow(m.path, m.realm, arm), path: tu ? m.path : -1, realm: m.realm, arm,
    atk: share(share(share(atk, 100 + (heart.atk ?? 0) + (tu && m.roots & PATH_ROOTS[m.path]! ? R.SUIT_ROOT_PCT : 0)), 100 + fx.dmg), armoury),
    def: share(share(share(a[BODY]! + armDef + upDef, 100 + (heart.def ?? 0)), 100 + fx.def), armoury), hp: Math.max(1, share(share(a[BODY]! * R.HP_PER_BODY + upHp, 100 + (heart.hp ?? 0)), 100 + fx.hp)),
    eva: share(share(a[AGILE]!, 100 + (feet.eva ?? 0)), 100 + fx.eva), acc: share(a[EYE]!, 100 + (heart.acc ?? 0)), haste: 100 + Math.floor((100 * a[AGILE]!) / (a[AGILE]! + R.HASTE_HALF)) + (heart.haste ?? 0) + fx.haste, run: armRun, range, calm: a[CALM]!,
    pierce: heart.pierce ?? 0, leech: heart.leech ?? 0, pet: heart.pet ?? 0, rank: drill >= R.RANK_DRILL, beast: !!m.beast, evil: !!m.evil || (tu && m.path === MA),
    arts: moves.map((x) => x.id), skill: moves.map((x) => R.SKILL_PCT[skillLevel(skillOf(m.skills ?? [], x.id))]!),
  };
}
/** Hệ đánh xa và cung đứng sau, Nho đứng sau cùng đồng đội, còn lại ra trước. */
export function defaultRow(path: number, realm: number, arm: number): number {
  const range = realm > 0 && path >= 0 ? R.PATH_RANGE[path]! : R.ARM_STATS[arm]![2];
  return range >= 500 ? 2 : ARMS[arm] === "Khiên" || PATHS[path] === "Phật" || PATHS[path] === "Thể" ? 0 : range > 150 ? 1 : 0;
}
export const personFighter = (p: Person, name: string, books: readonly ArtRow[], armoury: number, row?: number): Fighter => {
  const fx = p.traits.length ? activeFx(p) : [], soldier = p.drill > 0;
  return makeFighter({ id: p.id, name, attrs: p.attrs, path: p.way, realm: p.way < 0 ? 0 : p.realm, layer: p.layer, roots: p.roots, arts: books, arm: p.arm, drill: p.drill, heart: p.heart, feet: p.feet, skills: p.skills, bone: true, armoury: soldier ? armoury : 0, row, fx: { dmg: sumFx(fx, "dmg"), hp: sumFx(fx, "hp"), def: sumFx(fx, "def"), eva: sumFx(fx, "eva"), haste: sumFx(fx, "haste") } });
};
const refs = new Map<string, Fighter>();
/** Người chuẩn cùng hệ, cảnh giới, tầng: mọi thuộc tính bằng căn cốt chuẩn, không công pháp. */
function refOf(f: Fighter): Fighter {
  const key = `${f.path}:${f.realm}:${f.layer ?? 0}`; let r = refs.get(key);
  if (!r) { r = makeFighter({ name: "", attrs: Array<number>(7).fill(R.BONE_STD), path: f.path, realm: f.realm, layer: f.layer ?? 0, roots: 0, arts: [], bone: true }); refs.set(key, r); }
  return r;
}
/** Lực chiến: sức đánh và sức chịu đòn so với người chuẩn cùng bậc, gộp theo tỉ trọng trong cau-hinh/chien-dau.json. */
export function power(f: Fighter): number {
  const ref = refOf(f), art = f.arts.reduce((n, id, k) => { const a = ARTS.get(id)!; return n + Math.floor(share(a.pct ?? 120, f.skill[k]!) / a.cd!); }, 0);
  const hit = (acc: number, eva: number) => Math.max(R.HIT_MIN / 100, Math.min(1, acc / Math.max(1, eva)));
  const low = (atk: number) => (atk * R.POWER_MIN_PCT) / 100;
  const each = Math.max(f.atk - ref.def, f.path === VU ? (f.atk * R.POISON_PCT) / 100 : low(f.atk));
  const rate = (f.haste / 100) * (1000 / (R.ATTACK_MS[f.path] ?? 1000)) * R.SPLASH[f.realm]! * (1 + art / 100);
  const deal = each * hit(f.acc, ref.eva) * rate;
  const taken = Math.max(ref.atk - f.def, ref.path === VU ? (ref.atk * R.POISON_PCT) / 100 : low(ref.atk)) * hit(ref.acc, f.eva);
  const bear = (f.hp * ref.atk) / Math.max(1, taken);
  return Math.floor(Math.pow(deal, R.POWER_ATK_W) * Math.pow(bear, 1 - R.POWER_ATK_W) * R.POWER_MUL);
}

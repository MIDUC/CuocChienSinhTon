/** Quay chung, rương miễn phí và ghép thẻ. */
import type { Rng } from "@gameque/shared";
import { ALCHEMY_GOODS, ARTS, B, BUILDINGS, GOODS, type BuildingRow, isHome, isOpen } from "./catalog.js";
import { actionRng, addCard, count, storeCap, type Clan } from "./clan.js";
import { ground, spin } from "./adventure.js";
import { FLAG, newHero, rollCardTrait, setFlag, weighted, type Person } from "./people.js";
import * as R from "./rules.js";

export type Prize =
  | { kind: "goods"; good: number; count: number } | { kind: "silver"; count: number } | { kind: "building"; id: number; grade: number }
  | { kind: "hero"; id: number; grade: number } | { kind: "speed"; years: number } | { kind: "trait"; id: number } | { kind: "gold"; count: number } | { kind: "essence"; count: number } | { kind: "gear"; code: number } | { kind: "book"; id: number } | { kind: "wheel"; sector: number };

/** Công trình cơ bản ra từ rương dân sinh, không nằm trong quay chung. */
/** Xếp theo TERRAINS: đồng bằng, nước, núi. */
const HOMES_POOL = [B.house, B.floatHouse, B.stoneHouse], FIELDS_POOL = [B.field, B.terrace];
export const BASICS: readonly number[] = [...HOMES_POOL, B.apartment, ...FIELDS_POOL, 40, 73, 75, 111, B.store, 470, 471, 472, B.logging, B.quarry, 685];
/** Bộ lạc đang dùng được loại này: đã mở cấp, đã có hệ thống, đúng hệ đã chọn. */
export const allowed = (t: Clan, b: BuildingRow): boolean => b.tier <= t.tier && isOpen(b);
const others = (t: Clan): BuildingRow[] => [...BUILDINGS.values()].filter((b) => !BASICS.includes(b.id) && allowed(t, b));

/** Ô trống theo địa hình, trừ các ô đã đặt trong danh sách chờ xây. */
export function freeCells(t: Clan): number[] {
  const out = [0, 0, 0], waiting = new Set(t.queue.map((q) => q.cell));
  t.cells.forEach((cell, at) => { if (!cell && !t.extra.plots.has(at) && !waiting.has(at)) { const k = ground(t, at); out[k] = out[k]! + 1; } });
  return out;
}

export function addHero(t: Clan, rng: Rng, grade: number): Person {
  const p = newHero(rng, t.nextId++, t.year, t.paths, grade);
  // Còn chỗ ghim thì ghim luôn để người chơi thấy.
  if (pinned(t) < R.PINS[t.tier]!) setFlag(p, FLAG.PINNED, true);
  t.people.push(p);
  return p;
}
export const pinned = (t: Clan): number => t.people.reduce((n, p) => n + (p.flags & FLAG.PINNED ? 1 : 0), 0);

function roll(t: Clan, rng: Rng, kind: number, minGrade = 0): Prize {
  const value = R.WHITE_VALUE[t.tier]!;
  const goods = (good: number): Prize => {
    const n = Math.max(1, Math.floor(value / GOODS[good]!.price)), room = Math.max(0, storeCap(t, good) - t.goods[good]!);
    // Kho đầy thì phần không chứa được đổi ra bạc theo giá cửa hàng.
    const kept = Math.min(room, n * R.CENT); t.goods[good] = t.goods[good]! + kept; t.silver += Math.floor((((n * R.CENT - kept) * GOODS[good]!.price) * R.STORE_SELL_PCT) / 100);
    return { kind: "goods", good, count: n };
  };
  switch (kind) {
    case 0: return goods(rng.pick(GOODS.map((_, i) => i).filter((i) => GOODS[i]!.price <= value && !(ALCHEMY_GOODS as readonly number[]).includes(i))));
    case 1: t.silver += value * R.CENT; return { kind: "silver", count: value };
    case 2: return goods(rng.pick(ALCHEMY_GOODS));
    case 3: {
      const grade = Math.max(minGrade, weighted(rng, R.GRADE_PERMILLE)), b = rng.pick(others(t));
      addCard(t, b.id, grade); if (grade >= 3) t.pity[1] = 0; if (grade >= 4) t.pity[3] = 0;
      return { kind: "building", id: b.id, grade };
    }
    case 4: { const grade = weighted(rng, R.HERO_PERMILLE), p = addHero(t, rng, grade); t.pity[0] = 0; return { kind: "hero", id: p.id, grade }; }
    case 5: case 6: t.speed[kind - 5] = t.speed[kind - 5]! + 1; t.pity[2] = 0; return { kind: "speed", years: R.SPEED_YEARS[kind - 5]! };
    case 9: return { kind: "wheel", sector: spin(t, 0, rng.int(8)) };
    case 8: { const grade = weighted(rng, R.BOOK_PERMILLE), a = rng.pick([...ARTS.values()].filter((x) => x.grade === grade)); t.books = [...t.books, a.id]; return { kind: "book", id: a.id }; }
    default: { const id = rollCardTrait(rng); t.traitCards.push(id); return { kind: "trait", id }; }
  }
}
/** Một lượt quay ra PULL_ITEMS món (giờ là 1). Tới gần mốc đảm bảo thì món đó nhường cho phần đảm bảo. */
export function pull(t: Clan): Prize[] {
  const rng = actionRng(t), out: Prize[] = [];
  for (let k = 0; k < R.PITY.length; k++) t.pity[k] = t.pity[k]! + 1;
  const due = (k: number) => t.pity[k]! >= R.PITY[k]! - R.PITY_EARLY;
  for (let k = 0; k < R.PULL_ITEMS; k++) {
    const left = R.PULL_ITEMS - k, must = ([[3, 3, 4], [1, 3, 3], [0, 4, 0], [2, 5, 0]] as const).filter(([i]) => due(i) && !(i === 1 && due(3)));
    out.push(must.length >= left ? roll(t, rng, must[0]![1], must[0]![2]) : roll(t, rng, weighted(rng, R.PULL_PERMILLE)));
  }
  count(t, "pulls");
  return out;
}

/** Rương dân sinh: chắc chắn hai nhà hợp địa hình còn trống và một ruộng. */
export function openHomeChest(t: Clan): Prize[] {
  const rng = actionRng(t), out: Prize[] = [], free = freeCells(t), give = (id: number) => { addCard(t, id); out.push({ kind: "building", id, grade: 0 }); };
  const pick = () => HOMES_POOL[free.some(Boolean) ? weighted(rng, free) : 0]!;
  give(pick()); give(t.tier >= 2 ? B.apartment : pick());
  give(t.tier >= 1 && free[0]! === 0 && free[2]! > 0 ? B.terrace : B.field);
  const pool = BASICS.map((id) => BUILDINGS.get(id)!).filter((b) => !isHome(b) && b.tier <= t.tier && (!b.site || free[b.site - 1]! > 0));
  while (out.length < R.HOME_CHEST_CARDS) give(rng.pick(pool.length ? pool : [BUILDINGS.get(B.store)!]).id);
  t.homeChests--; count(t, "homeChests");
  return out;
}
/** Các công trình thuộc chuỗi của một món hàng: nơi làm ra, nơi dùng tới, và nơi làm nguyên liệu cho nó. */
export function chainOf(t: Clan, good: number): BuildingRow[] {
  const all = [...BUILDINGS.values()].filter((b) => allowed(t, b)), makers = all.filter((b) => b.makes === good), inputs = new Set(makers.flatMap((b) => b.needs ?? []));
  return all.filter((b) => b.makes === good || b.needs?.includes(good) || (b.makes !== undefined && b.makes > 2 && inputs.has(b.makes)));
}
/** Rương nghề: 10 thẻ ngoài dân sinh, ít nhất 4 thẻ thuộc chuỗi đã chọn. */
export function openTradeChest(t: Clan, good: number): Prize[] {
  const rng = actionRng(t), out: Prize[] = [], chain = chainOf(t, good), rest = others(t);
  for (let k = 0; k < R.TRADE_CHEST_CARDS; k++) { const b = rng.pick(k < R.TRADE_CHEST_CHAIN && chain.length ? chain : rest); addCard(t, b.id); out.push({ kind: "building", id: b.id, grade: 0 }); }
  t.tradeChests--;
  return out;
}

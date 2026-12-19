import { fitOf } from "./climate.js";
/**
 * T29 — Nguồn thức ăn theo năm (thay cho săn mồi từng nhịp).
 * Mỗi ô có lượng thức ăn mỗi năm theo loại ô (cỏ, khoáng, nước, ánh sáng); đàn ăn cỏ (không ăn thịt) cung cấp thịt,
 * mọi con trên ô cung cấp xác. Mỗi con cần một lượng thức ăn mỗi năm theo chỉ số FOOD.
 * Ăn không hết thì cộng dồn vào kho của ô (tối đa STOCK_YEARS năm cung), năm thiếu thì lấy kho ra bù.
 * Cầu vượt cung → không đẻ (và đói thì không hồi máu, kém lên cấp); cầu dưới cung → được sinh thêm đến khi vừa đủ.
 * Mọi số ×100, số nguyên, xác định.
 */
import { STAGE, STAT_INDEX as S, TICKS_PER_YEAR, lifeStage, type FoodSource, type GameConfig } from "@gameque/shared";
import { dietOf } from "./diet.js";
import { buildingLevel, hasBuilding, levelScale } from "./plots.js";
import type { Individual, Territory, Tile } from "./types.js";

export const FOOD_SOURCES: readonly FoodSource[] = ["CO", "DA", "NUOC", "SANG", "XAC", "THIT"];
/** Mỗi con cần 10 đơn vị thức ăn mỗi năm khi FOOD = 1,00 (×100). */
export const NEED_PER_YEAR = 10;
/** Thức ăn mỗi năm của ô = (tối đa trong bảng loại ô) ÷ 4. Đồng cỏ 400 → 100 cỏ/năm → nuôi 10 con ăn cỏ. */
export const SUPPLY_DIVISOR = 4;
/** Mỗi con không ăn thịt cung cấp 5 thịt/năm: đàn 10 con ăn cỏ → 50 thịt → nuôi 5 con ăn thịt. */
export const MEAT_PER_PREY = 5;
/** Kẻ ăn thịt săn cả sang ô kề: mỗi con không ăn thịt ở 4 ô kề cho thêm 2 thịt/năm. */
export const MEAT_PER_NEIGHBOR_PREY = 2;
/** Mỗi con trên ô để lại 1 xác/năm (chết già, rụng, thải) cho loài ăn xác. */
export const CARRION_PER_HEAD = 1;
/** Sơ sinh ăn nửa suất, con non 80%. */
export const STAGE_NEED = [50, 80, 100, 100];
/**
 * Mỗi kiểu ăn đóng góp một thứ cho lãnh thổ (đa dạng lối chơi):
 * - ăn cỏ: thịt cho kẻ ăn thịt (MEAT_PER_PREY);
 * - ăn thịt: giữ đàn ăn cỏ không phá đồng (+5% cỏ mỗi con, tối đa +30%) và nanh vuốt → tinh chất gene (0,5/con/năm);
 * - ăn xác: dọn xác thành phân bón (+3 cỏ/con/năm cho ô);
 * - uống nước: giữ ẩm đất (+2 cỏ/con/năm cho ô);
 * - ăn khoáng: đào ra đá (1 đá/con/năm);
 * - quang hợp: toả linh khí (0,5 tín ngưỡng/con/năm).
 */
export const CASCADE_PER_CARNIVORE = 5, CASCADE_MAX = 30;
export const COMPOST_PER_SCAVENGER = 3, MOIST_PER_DRINKER = 2;
export const PRODUCT_DNA_PER_CARNIVORE = 50, PRODUCT_STONE_PER_MINER = 100, PRODUCT_FAITH_PER_GRAZER = 50; // ×100 mỗi năm

/** Cây Thần: +30% thức ăn thực vật mỗi cấp-hệ-số. Khẩu phần: +20 thức ăn mỗi loại cho ô đến hết năm. */
export const TREE_BONUS = 30;
export const RATION_FOOD = 20;

export type Supply = Record<FoodSource, number>;
/** Kho thức ăn của ô giữ tối đa 5 năm cung để không phình vô hạn. */
export const STOCK_YEARS = 5;
/** Thứ tự lưu kho trong DB (int[]): chỉ thêm vào cuối. */
export const STOCK_KEYS: readonly FoodSource[] = ["CO", "DA", "NUOC", "SANG", "XAC", "THIT"];
const zero = (): Supply => ({ CO: 0, DA: 0, NUOC: 0, SANG: 0, XAC: 0, THIT: 0 });

const carnivoreCache = new WeakMap<Individual, boolean>();
/** Chỉ ăn thịt/xác: không cung cấp thịt cho ô. */
export function isCarnivore(cfg: GameConfig, ind: Individual): boolean {
  let v = carnivoreCache.get(ind);
  if (v === undefined) { const d = dietOf(cfg, ind.genes); v = d.length > 0 && d.every((x) => x.source === "THIT" || x.source === "XAC"); carnivoreCache.set(ind, v); }
  return v;
}

/** Suất ăn mỗi năm (×100) theo FOOD và giai đoạn đời. */
export const needPerYear = (ind: Individual): number =>
  Math.floor((NEED_PER_YEAR * Math.max(0, ind.stats[S.FOOD]!) * STAGE_NEED[lifeStage(ind.age, ind.stats[S.LIF]!)]!) / 100);

const adultNeed = (ind: Individual): number => Math.floor((NEED_PER_YEAR * Math.max(0, ind.stats[S.FOOD]!) * STAGE_NEED[STAGE.ADULT]!) / 100);

/** Thức ăn mỗi năm của ô (×100) từ địa hình, cấp ô, công trình, khẩu phần và đàn đang sống trên ô. */
export function tileSupply(cfg: GameConfig, tile: Tile, members: readonly Individual[], bonus?: Partial<Record<FoodSource, { max: number }>>, neighborPrey = 0): Supply {
  const out = zero();
  const def = cfg.sim.terrains.find((x) => x.code === tile.terrain);
  const scale = 100 + ((tile.level ?? 1) - 1) * 50;
  for (const [r, v] of Object.entries(def?.resources ?? {}) as [FoodSource, { max: number }][]) out[r] += v.max;
  for (const [r, v] of Object.entries(bonus ?? {}) as [FoodSource, { max: number }][]) out[r] = Math.max(0, out[r] + v.max);
  for (const r of ["CO", "DA", "NUOC", "SANG"] as const) {
    out[r] = Math.floor((out[r] * scale) / SUPPLY_DIVISOR);
    if (hasBuilding(tile, "CT001") && (r === "CO" || r === "SANG")) out[r] += Math.floor((out[r] * TREE_BONUS * levelScale(buildingLevel(tile, "CT001"))) / 10000);
  }
  let prey = 0, carn = 0, scav = 0, drink = 0;
  for (const i of members) {
    if (!isCarnivore(cfg, i)) prey++; else carn++;
    const src = sourcesOf(cfg, i);
    if (src.has("XAC")) scav++;
    if (src.has("NUOC")) drink++;
  }
  // kẻ ăn thịt giữ đàn ăn cỏ không phá đồng; ăn xác và uống nước bón, giữ ẩm cho cỏ
  out.CO = Math.floor((out.CO * (100 + Math.min(CASCADE_MAX, carn * CASCADE_PER_CARNIVORE))) / 100) + (scav * COMPOST_PER_SCAVENGER + drink * MOIST_PER_DRINKER) * 100;
  out.THIT = (prey * MEAT_PER_PREY + neighborPrey * MEAT_PER_NEIGHBOR_PREY) * 100;
  out.XAC = members.length * CARRION_PER_HEAD * 100;
  const ration = tile.buildingState?.[2] ?? 0; // khẩu phần còn hiệu lực trong năm
  if (ration > 0) for (const r of FOOD_SOURCES) out[r] += ration * 100;
  return out;
}

/** Phần nhu cầu của một con trên từng nguồn: chia đều cho các mục trong chế độ ăn; lượng thô = suất × 100/eff. */
function rawShares(cfg: GameConfig, ind: Individual, need: number): [FoodSource, number, number][] {
  const diet = dietOf(cfg, ind.genes);
  if (!diet.length) return [];
  return diet.map(({ source, eff }) => [source, Math.floor((need * 100) / Math.max(1, eff) / diet.length), eff] as [FoodSource, number, number]);
}

export interface FoodState {
  needPct: Map<Individual, number>;
  supply: Supply;
  /** Kho đầu nhịp (×100) theo nguồn. */
  stock: Supply;
  demand: Supply;
  /** Cầu khi mọi con đã lớn (suất trưởng thành): dùng để quyết định còn đẻ được không, tránh đẻ quá rồi thiếu khi con non lớn lên. */
  planned: Supply;
  /** % no của từng con (0..100). */
  fed: Map<Individual, number>;
}

/** Tính cung, cầu và mức no của cả đàn trên ô: thiếu thì mọi con ăn nguồn đó chia đều theo tỉ lệ cung/cầu. */
export function foodState(cfg: GameConfig, tile: Tile, members: readonly Individual[], bonus?: Partial<Record<FoodSource, { max: number }>>, neighborPrey = 0): FoodState {
  const supply = tileSupply(cfg, tile, members, bonus, neighborPrey), demand = zero(), planned = zero(), fed = new Map<Individual, number>();
  const stock = zero(); STOCK_KEYS.forEach((r, k) => { stock[r] = Math.max(0, tile.stock?.[k] ?? 0); });
  // Còn kho thì nhịp này coi như đủ ăn theo nhịp năm: cung + kho × số nhịp một năm.
  const avail = (r: FoodSource) => supply[r] + stock[r] * TICKS_PER_YEAR;
  // Ưu đãi khẩu phần chỉ phụ thuộc gene và loại ô, không đổi theo mùa.
  const needPct = new Map(members.map(i => [i, fitOf(cfg, i, tile, 0).needPct]));
  const shares = members.map(i => rawShares(cfg, i, Math.floor(needPerYear(i) * needPct.get(i)! / 100)));
  for (const list of shares) for (const [r, raw] of list) demand[r] += raw;
  for (const i of members) for (const [r, raw] of rawShares(cfg, i, Math.floor(adultNeed(i) * needPct.get(i)! / 100))) planned[r] += raw;
  members.forEach((i, k) => {
    const list = shares[k]!;
    if (!list.length) { fed.set(i, 100); return; }
    let pct = 0;
    for (const [r, raw] of list) pct += demand[r] <= avail(r) || raw === 0 ? 100 : Math.floor((100 * avail(r)) / demand[r]);
    fed.set(i, Math.min(100, Math.floor(pct / list.length)));
  });
  return { supply, stock, demand, planned, fed, needPct };
}

/** Còn chỗ cho một con mới cùng chế độ ăn không (cung còn dư ≥ suất của con trưởng thành). Có thì ghi luôn phần cầu của nó. */
export function reserveChild(cfg: GameConfig, state: FoodState, parent: Individual): boolean {
  const list = rawShares(cfg, parent, Math.floor(adultNeed(parent) * (state.needPct.get(parent) ?? 100) / 100));
  if (!list.length) return true;
  // Nhiều nguồn (ăn tạp): đủ nếu tổng phần dư quy ra thức ăn ≥ suất.
  let room = 0, need = 0;
  for (const [r, raw, eff] of list) { room += Math.floor((Math.max(0, state.supply[r] + state.stock[r] - state.planned[r]) * eff) / 100); need += Math.floor((raw * eff) / 100); }
  if (room < need) return false;
  for (const [r, raw] of list) state.planned[r] += raw;
  return true;
}

/** Thức ăn của từng ô cho màn hình lãnh thổ. */
export function territoryFood(cfg: GameConfig, t: Territory, bonusOf: (tile: Tile) => Partial<Record<FoodSource, { max: number }>> | undefined): Map<number, { supply: Supply; demand: Supply; stock: Supply; hungry: number }> {
  const out = new Map<number, { supply: Supply; demand: Supply; stock: Supply; hungry: number }>();
  const near = neighborPreyCounts(cfg, t);
  for (const tile of t.tiles) {
    const members = t.individuals.filter((i) => (i.tileId ?? t.tiles[0]!.id) === tile.id);
    const st = foodState(cfg, tile, members, bonusOf(tile), near.get(tile.id) ?? 0);
    let hungry = 0; for (const v of st.fed.values()) if (v < 100) hungry++;
    out.set(tile.id, { supply: st.supply, demand: st.demand, stock: st.stock, hungry });
  }
  return out;
}

/** Số con không ăn thịt ở 4 ô kề của từng ô (kẻ ăn thịt săn được sang đó). */
export function neighborPreyCounts(cfg: GameConfig, t: Territory): Map<number, number> {
  const prey = new Map<number, number>();
  for (const i of t.individuals) if (!isCarnivore(cfg, i)) { const id = i.tileId ?? t.tiles[0]?.id ?? 0; prey.set(id, (prey.get(id) ?? 0) + 1); }
  const at = new Map(t.tiles.map((x) => [`${x.x ?? 0},${x.y ?? 0}`, x.id]));
  const out = new Map<number, number>();
  for (const tile of t.tiles) {
    let n = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const id = at.get(`${(tile.x ?? 0) + dx!},${(tile.y ?? 0) + dy!}`); if (id !== undefined) n += prey.get(id) ?? 0; }
    out.set(tile.id, n);
  }
  return out;
}

const sourceCache = new WeakMap<Individual, Set<FoodSource>>();
function sourcesOf(cfg: GameConfig, ind: Individual): Set<FoodSource> {
  let v = sourceCache.get(ind);
  if (!v) { v = new Set(dietOf(cfg, ind.genes).map((d) => d.source)); sourceCache.set(ind, v); }
  return v;
}

export interface Products { DNA: number; STONE: number; faith: number }
/** Sản vật một năm của đàn (×100); con chưa no chỉ cho một nửa. */
export function yearlyProducts(cfg: GameConfig, individuals: readonly Individual[]): Products {
  const out: Products = { DNA: 0, STONE: 0, faith: 0 };
  for (const i of individuals) {
    const k = i.hunger > 0 ? 50 : 100, src = sourcesOf(cfg, i);
    if (isCarnivore(cfg, i)) out.DNA += (PRODUCT_DNA_PER_CARNIVORE * k) / 100;
    if (src.has("DA")) out.STONE += (PRODUCT_STONE_PER_MINER * k) / 100;
    if (src.has("SANG")) out.faith += (PRODUCT_FAITH_PER_GRAZER * k) / 100;
  }
  return { DNA: Math.floor(out.DNA), STONE: Math.floor(out.STONE), faith: Math.floor(out.faith) };
}

/** Cập nhật kho sau một nhịp: dư thì cộng dồn (tối đa STOCK_YEARS năm cung), thiếu thì rút kho. */
export function updateStock(tile: Tile, st: FoodState): void {
  const out = STOCK_KEYS.map((r) => {
    const delta = Math.trunc((st.supply[r] - st.demand[r]) / TICKS_PER_YEAR);
    return Math.max(0, Math.min(st.supply[r] * STOCK_YEARS, st.stock[r] + delta));
  });
  tile.stock = out.some((v) => v > 0) ? out : undefined;
}

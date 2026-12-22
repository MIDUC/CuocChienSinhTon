/**
 * T34 — Hình quái lắp ghép: từ gene đang hiệu lực chọn ra 1 khung thân + các mảnh ghép + màu.
 * Kế hoạch: docs/viec-can-lam/T34-quai-lap-ghep.md. Danh mục mảnh: design/hinh-anh/manh-ghep-danh-sach.csv
 * (`pnpm parts` → config/parts.json). Khung, quạt cổ, cấm ghép: config/chassis.json; nguyên tố: config/elements.json.
 *
 * Hàm thuần, không dùng số ngẫu nhiên: cùng bộ gene → cùng kết quả. Gene vẫn như cũ; gene thua slot vẫn cho chỉ số, chỉ không vẽ.
 */

export const PART_SLOTS = ["torso", "head", "headExtra", "neck", "fore", "hind", "back", "tail"] as const;
export type PartSlot = (typeof PART_SLOTS)[number];
export const PART_FAMILIES = ["bi", "quad", "arth", "serp", "amor"] as const;
export type PartFamily = (typeof PART_FAMILIES)[number];
export const CHASSIS_IDS = ["K1", "K2", "K2N", "K3", "K4", "K5"] as const;
export type ChassisId = (typeof CHASSIS_IDS)[number];
/** Lớp con: Lưng (shell, wing), phụ kiện đầu (top, ear, mouth, brow), cổ (mane, segment). */
export type PartLayer = "shell" | "wing" | "top" | "ear" | "mouth" | "brow" | "mane" | "segment";
export const EXTRA_GROUPS = ["top", "ear", "mouth", "brow"] as const;

export interface PartDef {
  id: string;
  slot: PartSlot;
  layer: PartLayer | null;
  name: string;
  /** Các cách kích hoạt; mỗi cách là danh sách mã gene phải có đủ. "@tudia" = chỉ Thú Tử Địa (opts.undead). */
  triggers: string[][];
  /** Mảnh mặc định của các khung này khi không có gene nào thắng slot. */
  defaultFor: ChassisId[];
  /** Chỉ dùng trên các khung này (rỗng = mọi khung theo họ). */
  only: ChassisId[];
  /** Không chọn khi đã có các mảnh này (vd Mũ nấm khi đã là Đầu nấm). */
  excludes: string[];
  families: PartFamily[] | "all";
  segments: number;
  far: boolean;
  stage: number;
  note: string;
}

export interface ChassisPlan {
  plan: string;
  chassis: ChassisId;
  name: string;
  fore: PartFamily | null;
  hind: PartFamily | null;
  variant: string | null;
  maxHeads: number;
  neck: boolean;
}
export interface ChassisConfig {
  plans: ChassisPlan[];
  bans: { part: string; chassis: ChassisId; variant: string | null }[];
  neckFan: { heads: number; segments: number; subHeadPct: number; spread: number; rows: number }[];
  headCount: Record<string, number>;
  colorMutation: Record<string, string>;
}
export type PartHome = "head" | "torso" | "backShell" | "backWing" | "fore" | "tail" | "hind";
export interface ElementDef { code: string; name: string; base: string; accent: string; glow: string; fx: string }
export interface ElementConfig {
  elements: ElementDef[];
  genes: Record<string, { element: string; home: PartHome }>;
  fallback: Partial<Record<PartHome, PartHome[]>>;
  wholeBody: string[];
  clash: [string, string][];
  maxPerCreature: number;
}
interface GeneInfo { rarity: string; tier: number; line: string; role: string }

export interface PartsContext {
  parts: PartDef[];
  byId: Map<string, PartDef>;
  chassis: ChassisConfig;
  elements: ElementConfig;
  genes: Map<string, GeneInfo>;
}

export function makePartsContext(
  parts: PartDef[], chassis: ChassisConfig, elements: ElementConfig,
  genes: Iterable<{ code: string; rarity: string; tier: number; line: string; role: string }>,
): PartsContext {
  const g = new Map<string, GeneInfo>();
  for (const x of genes) g.set(x.code, { rarity: x.rarity, tier: x.tier, line: x.line, role: x.role });
  return { parts, byId: new Map(parts.map((p) => [p.id, p])), chassis, elements, genes: g };
}

/** Một mảnh đã chọn. tier = bậc của gene thắng trong dòng (Sừng nhỏ 1 → Sừng xoắn 3) để phóng mảnh. */
export interface PartPick {
  id: string;
  /** Gene thắng slot (không có = mảnh mặc định của khung). */
  gene?: string;
  tier: number;
  element?: string;
  /** 0,7 nguyên tố riêng; 0,4 nhuốm từ thân toàn thân. */
  elementWeight?: number;
  /** Nhuốm nhẹ ở mép nối từ bộ phận kề (15% màu nhấn). */
  edge?: { element: string; weight: number };
}
export interface HeadPick extends PartPick {
  /** 100 = đầu chính; đầu phụ nhỏ hơn theo bảng quạt cổ. */
  scalePct: number;
  extras: PartPick[];
}
export interface BossLook {
  heads?: { type: string; element?: string }[];
  /** Ghi thẳng nguyên tố cho bộ phận khác. */
  elements?: Partial<Record<"torso" | "fore" | "hind" | "backShell" | "backWing" | "tail", string>>;
}
export interface ResolveOptions {
  /** Thú Tử Địa: mở các mảnh @tudia (Thân xương, Đầu sọ, Tay xương). */
  undead?: boolean;
  boss?: BossLook;
  /** Nét dáng cá thể theo LOOK_KEYS: backCurve, limbLen, headSize, shade. */
  look?: readonly number[];
}

export interface ResolvedParts {
  plan: string;
  chassis: ChassisId;
  variant: string | null;
  /** Thân trên người ghép lên khung không phải người (nhện người, rắn người…): chi trước dùng họ bi. */
  upperHuman: boolean;
  size: "S" | "M" | "L";
  /** Hệ số cỡ chung cho mọi mảnh (S/M/L và bậc). */
  sizeScale: number;
  scaleX: number;
  headScale: number;
  backCurve: number;
  limbLen: number;
  torso: PartPick;
  heads: HeadPick[];
  neck: { segment: string | null; count: number; lift: number; mane: PartPick | null } | null;
  fore: PartPick | null;
  hind: PartPick | null;
  back: { shell: PartPick | null; wings: PartPick | null };
  tail: PartPick | null;
  /** Số chi vẽ ra (đã nhân theo gene thêm tay/chân). */
  limbs: { fore: number; hind: number };
  /** Gene màu chính (NH001–NH015). */
  tint: string;
  shade: number;
  pattern: string | null;
  /** Đột biến hình: albino, melanin, metallic, chimera2, nightglow. */
  mutations: string[];
  /** Nguyên tố đang hiện (≤ 3 trừ boss). */
  elements: string[];
  /** Gene bộ phận có mảnh nhưng thua slot hoặc không có bản cho khung: vẫn cho chỉ số, không vẽ. */
  unshown: string[];
}

const RANK: Record<string, number> = { "Thường": 0, "Ít gặp": 1, "Hiếm": 2, "Sử thi": 3, "Huyền thoại": 4 };
const DEFAULT_PLAN = "HT039";
const HUMAN_UPPER = "HT056";
const MAIN_FAMILY: Record<ChassisId, PartFamily> = { K1: "bi", K2: "quad", K2N: "quad", K3: "arth", K4: "serp", K5: "amor" };
/** Đốt cổ theo chất liệu thân. */
const NECK_BY_TORSO: Record<string, string> = {
  torso_skin: "neck_skin", torso_fur: "neck_fur", torso_scale: "neck_scale", torso_hide: "neck_skin",
  torso_chitin: "neck_chitin", torso_rock: "neck_rock", torso_slime: "neck_slime", torso_wood: "neck_rock",
  torso_flame: "neck_skin", torso_ice: "neck_rock", torso_shadow: "neck_slime", torso_crystal: "neck_rock", torso_bone: "neck_rock",
};
/** Kiểu đầu hợp với nguyên tố (khi kiểu đầu không do gene quyết định). */
const ELEMENT_HEAD: Record<string, string> = { fire: "head_reptile", ice: "head_reptile", poison: "head_snake", acid: "head_snake" };
/** Phụ kiện thêm theo nguyên tố nếu nhóm đó còn trống. */
const ELEMENT_EXTRA: Record<string, string> = { water: "hx_finear", light: "hx_eye3" };
// Tham số dáng (mục 3 Slot 1 + 4.1): dòng gene → hệ số theo bậc.
const SIZE_S: Record<string, number[]> = { HT002: [85, 70, 55] }; // Thân lùn · tí hon · hạt bụi
const SIZE_L: Record<string, number[]> = { HT005: [115, 130, 150, 175] }; // Thân cao · cao lớn · khổng lồ · titan
const SCALE_X: Record<string, number[]> = { HT009: [85, 75], HT011: [115, 125], HT030: [120, 130], HT029: [110] };
const HEAD_SCALE: Record<string, number[]> = { HT017: [115, 130], HT019: [85] };
const NECK_GENES: Record<string, number[]> = { HT015: [1, 3] }; // Cổ dài +1, Cổ hươu +3 đốt
const EXTRA_ARMS: Record<string, number[]> = { CB008: [1, 2, 4] }; // Tay thứ ba · Bốn tay · Sáu tay
const EXTRA_LEGS: Record<string, number[]> = { CB011: [1, 2, 6] }; // Chân thứ ba · Bốn chân · Tám chân
const PATTERN_GENES = ["NH016", "NH017", "NH018", "NH042"];
const COLOR_GENES = /^NH0(0\d|1[0-5])$/;
const MAX_NECK = 6;

interface Cand { part: PartDef; gene?: string; combo: boolean; rank: number; tier: number; base: boolean; idx: number }

/** Chọn hình từ gene. `codes` = mã gene đang hiệu lực (đã lọc ẩn, điều kiện, xung đột). */
export function resolveParts(input: readonly string[], ctx: PartsContext, opts: ResolveOptions = {}): ResolvedParts {
  const codes = [...new Set(input)].sort(); // thứ tự gene không ảnh hưởng kết quả
  const has = new Set(codes);
  const info = (c: string) => ctx.genes.get(c);
  const lineTier = (table: Record<string, number[]>): number | undefined => {
    let best: number | undefined;
    for (const c of codes) {
      const g = info(c);
      const t = g && table[g.line];
      if (t) best = t[Math.min(t.length, g.tier) - 1];
    }
    return best;
  };

  // ---- khung ----
  let plan = ctx.chassis.plans.find((p) => has.has(p.plan)) ?? ctx.chassis.plans.find((p) => p.plan === DEFAULT_PLAN)!;
  let upperHuman = false;
  if (has.has(HUMAN_UPPER)) {
    if (plan.chassis === "K2") plan = ctx.chassis.plans.find((p) => p.chassis === "K2N") ?? plan;
    else if (plan.chassis !== "K1" && plan.chassis !== "K2N") upperHuman = true;
  }
  const chassis = plan.chassis;
  const variant = plan.variant;
  const famOf = (slot: PartSlot): PartFamily | null => {
    if (slot === "fore") return upperHuman ? "bi" : plan.fore;
    if (slot === "hind") return plan.hind;
    return MAIN_FAMILY[chassis];
  };
  const banned = (id: string) => ctx.chassis.bans.some((b) =>
    b.chassis === chassis && (b.variant === null || b.variant === variant)
    && (b.part.endsWith("*") ? id.startsWith(b.part.slice(0, -1)) : id === b.part));
  const fits = (p: PartDef, fam: PartFamily | null) =>
    (p.families === "all" || (fam !== null && p.families.includes(fam))) && (p.only.length === 0 || p.only.includes(chassis));

  const unshown = new Set<string>();
  const shown = new Set<string>();
  /** Ứng viên cho slot/lớp, đã xếp: gene không phải nền (2 gene > hiếm > bậc > thứ tự CSV) → mặc định khung → gene nền. */
  const candidates = (slot: PartSlot, layer: PartLayer | null, fam: PartFamily | null): Cand[] => {
    const out: Cand[] = [];
    ctx.parts.forEach((part, idx) => {
      if (part.slot !== slot || (layer !== null && part.layer !== layer)) return;
      let best: Cand | undefined;
      for (const alt of part.triggers) {
        if (alt.length === 1 && alt[0] === "@tudia") {
          if (opts.undead && (!best || 5 > best.rank)) best = { part, combo: false, rank: 5, tier: 1, base: false, idx };
          continue;
        }
        if (!alt.every((c) => has.has(c))) continue;
        const gs = alt.map((c) => ({ c, g: info(c) }));
        const rank = Math.max(...gs.map((x) => RANK[x.g?.rarity ?? ""] ?? 0));
        const tier = Math.max(...gs.map((x) => x.g?.tier ?? 1));
        const top = gs.reduce((a, b) => ((RANK[b.g?.rarity ?? ""] ?? 0) > (RANK[a.g?.rarity ?? ""] ?? 0) ? b : a));
        const c: Cand = { part, gene: top.c, combo: alt.length > 1, rank, tier, base: gs.every((x) => x.g?.role === "Nền"), idx };
        if (!best || better(c, best)) best = c;
      }
      if (best) out.push(best);
      else if (part.defaultFor.includes(chassis)) out.push({ part, combo: false, rank: -1, tier: 1, base: false, idx });
    });
    out.sort((a, b) => order(a) - order(b) || (better(a, b) ? -1 : better(b, a) ? 1 : 0));
    void fam;
    return out;
    function order(c: Cand) { return c.rank < 0 ? 1 : c.base ? 2 : 0; }
  };
  const pick = (slot: PartSlot, layer: PartLayer | null, fam = famOf(slot), skip: (p: PartDef) => boolean = () => false): PartPick | null => {
    const list = candidates(slot, layer, fam);
    let chosen: Cand | undefined;
    for (const c of list) {
      const ok = fits(c.part, fam) && !skip(c.part) && (c.rank < 0 || !banned(c.part.id));
      if (ok && !chosen) chosen = c;
      else if (c.gene && !c.base) unshown.add(c.gene);
    }
    if (!chosen) return null;
    if (chosen.gene) shown.add(chosen.gene);
    return chosen.gene ? { id: chosen.part.id, gene: chosen.gene, tier: chosen.tier } : { id: chosen.part.id, tier: 1 };
  };

  // ---- tham số dáng ----
  const look = opts.look ?? [];
  const sPct = lineTier(SIZE_S), lPct = lineTier(SIZE_L);
  const sizeScale = (lPct ?? sPct ?? 100) / 100;
  const size: ResolvedParts["size"] = lPct ? "L" : sPct ? "S" : "M";
  const scaleX = (lineTier(SCALE_X) ?? 100) / 100;
  let headScale = (lineTier(HEAD_SCALE) ?? 100) * (has.has("HT043") ? 1.2 : 1) * ((look[2] ?? 100) / 100) / 100;
  headScale = Math.min(1.3, Math.max(0.85, headScale));
  const backCurve = (look[0] ?? 5) + (has.has("HT013") ? 15 : 0);
  const limbLen = (look[1] ?? 100) / 100;

  // ---- mảnh ----
  const torso = pick("torso", null) ?? { id: chassis === "K5" ? "torso_slime" : "torso_skin", tier: 1 };
  const fore = plan.fore || upperHuman ? pick("fore", null) : null;
  const hind = plan.hind ? pick("hind", null) : null;
  const shell = pick("back", "shell");
  const wings = fore?.id === "fore_wingarm" ? null : pick("back", "wing");
  if (fore?.id === "fore_wingarm") candidates("back", "wing", null).forEach((c) => c.gene && unshown.add(c.gene));
  const tail = chassis === "K5" ? null : pick("tail", null);

  // ---- số đầu + kiểu đầu ----
  const fanSizes = ctx.chassis.neckFan.map((f) => f.heads);
  let nHeads = opts.boss?.heads?.length ?? Math.max(1, ...codes.map((c) => ctx.chassis.headCount[c] ?? 1));
  if (!opts.boss?.heads) nHeads = Math.min(nHeads, plan.maxHeads);
  nHeads = opts.boss?.heads ? nHeads : Math.max(...fanSizes.filter((n) => n <= nHeads));
  const fan = [...ctx.chassis.neckFan].reverse().find((f) => f.heads <= nHeads) ?? ctx.chassis.neckFan[0]!;
  const mainHead = pick("head", null, MAIN_FAMILY[chassis]) ?? { id: "head_humanoid", tier: 1 };
  const headFromGene = mainHead.gene !== undefined;

  // ---- nguyên tố (mục 11.2 + 13) ----
  const isBoss = !!opts.boss;
  const partEl: Record<string, string | undefined> = {}; // khóa: torso, fore, hind, backShell, backWing, tail, head0..n
  const present: Record<string, boolean> = {
    torso: true, fore: !!fore, hind: !!hind, backShell: !!shell, backWing: !!wings, tail: !!tail,
  };
  const adj = (k: string): string[] => {
    if (k.startsWith("head") || k === "fore" || k === "hind" || k === "tail" || k === "backShell") return ["torso"];
    if (k === "backWing") return present.backShell ? ["backShell"] : ["torso"];
    // thân kề mọi thứ
    return ["fore", "hind", "tail", "backShell", ...(present.backShell ? [] : ["backWing"]), ...Array.from({ length: nHeads }, (_, i) => `head${i}`)];
  };
  const clashes = (a: string, b: string) => ctx.elements.clash.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const distinct = () => new Set(Object.values(partEl).filter(Boolean));
  const canPlace = (k: string, el: string) => {
    if (partEl[k] || (!k.startsWith("head") && !present[k])) return false;
    if (adj(k).some((n) => partEl[n] && clashes(partEl[n]!, el))) return false;
    const d = distinct();
    return isBoss || d.has(el) || d.size < ctx.elements.maxPerCreature;
  };
  let headTypes: string[] = [];
  if (opts.boss?.heads) {
    opts.boss.heads.forEach((h, i) => { headTypes[i] = h.type; if (h.element) partEl[`head${i}`] = h.element; });
  }
  if (opts.boss?.elements) for (const [k, el] of Object.entries(opts.boss.elements)) if (el && present[k]) partEl[k] = el;
  const elGenes = codes.filter((c) => ctx.elements.genes[c])
    .sort((a, b) => (RANK[info(b)?.rarity ?? ""] ?? 0) - (RANK[info(a)?.rarity ?? ""] ?? 0) || (a < b ? -1 : a > b ? 1 : 0));
  let torsoWhole = false;
  if (!opts.boss?.heads) {
    for (const c of elGenes) {
      const { element, home } = ctx.elements.genes[c]!;
      if (home === "head") {
        for (let i = 0; i < nHeads; i++) if (canPlace(`head${i}`, element)) { partEl[`head${i}`] = element; break; }
        continue;
      }
      const chain = [home, ...(ctx.elements.fallback[home] ?? [])];
      const target = chain.find((k) => present[k]);
      if (target && canPlace(target, element)) {
        partEl[target] = element;
        if (target === "torso" && ctx.elements.wholeBody.includes(c)) torsoWhole = true;
      }
    }
  }
  const weightOf = (k: string) => (partEl[k] ? 0.7 : undefined);
  const decorate = (k: string, p: PartPick): PartPick => {
    const out: PartPick = { ...p };
    if (partEl[k]) { out.element = partEl[k]; out.elementWeight = weightOf(k); }
    else if (torsoWhole && partEl.torso && k !== "torso") { out.element = partEl.torso; out.elementWeight = 0.4; }
    else {
      const src = adj(k).find((n) => partEl[n]);
      if (src) out.edge = { element: partEl[src]!, weight: 0.15 };
    }
    return out;
  };

  // ---- dựng từng đầu ----
  const extraLimit = (i: number): number => (i === 0 || nHeads <= 2 ? 4 : nHeads <= 5 ? 2 : 1);
  const heads: HeadPick[] = [];
  for (let i = 0; i < nHeads; i++) {
    const el = partEl[`head${i}`];
    let type = headTypes[i] ?? mainHead.id;
    if (!headTypes[i] && !headFromGene && el) {
      if (ELEMENT_HEAD[el]) type = ELEMENT_HEAD[el]!;
      if (el === "dark" && opts.undead) type = "head_skull";
    }
    const byGroup: (PartPick & { rank: number })[] = [];
    for (const grp of EXTRA_GROUPS) {
      const list = candidates("headExtra", grp, null).filter((c) => c.gene || c.part.triggers.some((t) => t[0] === "@tudia"));
      const c = list.find((x) => !x.part.excludes.includes(type) && (x.rank < 0 || !banned(x.part.id)));
      for (const x of list) if (x !== c && x.gene && i === 0) unshown.add(x.gene);
      if (c) { if (c.gene) shown.add(c.gene); byGroup.push({ id: c.part.id, gene: c.gene, tier: c.tier, rank: c.rank }); }
      else if (el && ELEMENT_EXTRA[el] && ctx.byId.get(ELEMENT_EXTRA[el]!)?.layer === grp) byGroup.push({ id: ELEMENT_EXTRA[el]!, tier: 1, rank: -1 });
    }
    const lim = extraLimit(i);
    let extras = byGroup;
    if (lim === 1) extras = byGroup.filter((x) => ctx.byId.get(x.id)?.layer === "top");
    else if (lim < extras.length) extras = [...byGroup].sort((a, b) => b.rank - a.rank).slice(0, lim);
    extras = byGroup.filter((x) => extras.includes(x));
    const base: PartPick = { id: type, tier: i === 0 ? mainHead.tier : 1, ...(i === 0 && mainHead.gene ? { gene: mainHead.gene } : {}) };
    heads.push({
      ...decorate(`head${i}`, base),
      scalePct: i === 0 ? 100 : fan.subHeadPct,
      extras: extras.map(({ rank: _r, ...x }) => x),
    });
  }

  // ---- cổ ----
  let neck: ResolvedParts["neck"] = null;
  const neckExtra = lineTier(NECK_GENES) ?? 0;
  if (plan.neck) {
    const k45 = chassis === "K4" || chassis === "K5";
    neck = {
      segment: NECK_BY_TORSO[torso.id] ?? "neck_skin",
      count: Math.min(MAX_NECK, fan.segments + (k45 ? 0 : neckExtra)),
      lift: k45 ? neckExtra : 0,
      mane: pick("neck", "mane", MAIN_FAMILY[chassis]),
    };
  } else if (nHeads > 1 || neckExtra) {
    neck = { segment: null, count: 0, lift: neckExtra, mane: null };
  }

  // ---- số chi ----
  const arms = 2 + (lineTier(EXTRA_ARMS) ?? 0);
  const legs = lineTier(EXTRA_LEGS) ?? 0;
  let limbs = { fore: 0, hind: 0 };
  switch (chassis) {
    case "K1": limbs = { fore: arms, hind: 2 + legs }; break;
    case "K2": limbs = { fore: 2, hind: 2 + 2 * Math.ceil(legs / 2) }; break;
    case "K2N": limbs = { fore: arms, hind: 4 + 2 * Math.ceil(legs / 2) }; break;
    case "K3": limbs = { fore: 2, hind: variant === "spider" || legs >= 6 ? 8 : 6 }; break;
    case "K4": limbs = { fore: upperHuman ? arms : fore ? 2 : 0, hind: 0 }; break;
    case "K5": limbs = { fore: variant === "octopus" ? 8 : 4, hind: 0 }; break;
  }
  if (!fore) limbs.fore = 0;
  if (!hind) limbs.hind = 0;

  // ---- màu ----
  const tint = codes.find((c) => COLOR_GENES.test(c)) ?? "NH001";
  const rarest = (list: string[]) => list.filter((c) => has.has(c))
    .sort((a, b) => (RANK[info(b)?.rarity ?? ""] ?? 0) - (RANK[info(a)?.rarity ?? ""] ?? 0) || (a < b ? -1 : 1))[0] ?? null;
  const pattern = rarest(PATTERN_GENES);
  const mutations = Object.keys(ctx.chassis.colorMutation).filter((c) => has.has(c)).map((c) => ctx.chassis.colorMutation[c]!);
  const elements = [...new Set([...heads.map((h) => partEl[`head${heads.indexOf(h)}`]), ...Object.entries(partEl).filter(([k]) => !k.startsWith("head")).map(([, v]) => v)]
    .filter((x): x is string => !!x))];

  for (const g of shown) unshown.delete(g);
  return {
    plan: plan.plan, chassis, variant, upperHuman, size, sizeScale, scaleX, headScale, backCurve, limbLen,
    torso: decorate("torso", torso),
    heads,
    neck,
    fore: fore && decorate("fore", fore),
    hind: hind && decorate("hind", hind),
    back: { shell: shell && decorate("backShell", shell), wings: wings && decorate("backWing", wings) },
    tail: tail && decorate("tail", tail),
    limbs,
    tint,
    shade: look[3] ?? 0,
    pattern,
    mutations,
    elements,
    unshown: [...unshown].sort(),
  };
}

function better(a: Cand, b: Cand): boolean {
  if (a.combo !== b.combo) return a.combo;
  if (a.rank !== b.rank) return a.rank > b.rank;
  if (a.tier !== b.tier) return a.tier > b.tier;
  return a.idx < b.idx;
}

/** Khóa cache texture: cùng khóa = cùng hình (không gồm tham số dáng liên tục của từng cá thể). */
export function partsKey(r: ResolvedParts): string {
  const p = (x: PartPick | null) => (x ? `${x.id}:${x.tier}${x.element ? "/" + x.element + (x.elementWeight ?? "") : ""}` : "-");
  return [
    r.plan, r.upperHuman ? "u" : "", r.size, p(r.torso),
    r.heads.map((h) => p(h) + "[" + h.extras.map(p).join(",") + "]").join(";"),
    r.neck ? `${r.neck.segment}x${r.neck.count}+${r.neck.lift}${r.neck.mane ? "m" : ""}` : "-",
    p(r.fore), p(r.hind), p(r.back.shell), p(r.back.wings), p(r.tail),
    `${r.limbs.fore}/${r.limbs.hind}`, r.tint, r.pattern ?? "-", r.mutations.join("+"),
  ].join("|");
}

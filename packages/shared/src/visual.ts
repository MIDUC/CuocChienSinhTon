/**
 * Dữ liệu hình của gene (gene loại Bộ phận và Hình ảnh). Đặc tả đầy đủ: docs/hinh-anh-gene.md.
 * Chỉ client dùng để vẽ; server không đọc. Hoạt ảnh được dùng sin/cos vì không phải logic game.
 *
 * Hệ tọa độ: đơn vị = 1% chiều cao người que chuẩn (cao 100). Gốc (0,0) ở mặt đất giữa hai chân,
 * x dương = hướng mặt (người que nhìn sang phải, góc 3/4), y dương = hướng xuống (y âm là lên trên).
 */

/** Khớp của bộ xương chuẩn. Khớp có cặp (L = phía gần người xem, R = phía xa). */
export const JOINTS = [
  "pelvis", "chest", "neck", "head", "eye", "mouth", "back", "tailBase",
  "shoulderL", "elbowL", "handL", "shoulderR", "elbowR", "handR",
  "hipL", "kneeL", "footL", "hipR", "kneeR", "footR",
] as const;
export type Joint = (typeof JOINTS)[number];

/** Vị trí khớp của bộ xương chuẩn (gene nền Thân chuẩn + Tay que + Chân que + Mắt que). */
export const BASE_SKELETON: Record<Joint, [number, number]> = {
  pelvis: [0, -40], chest: [0, -68], neck: [0, -76], head: [0, -88], eye: [5, -90], mouth: [8, -85],
  back: [-3, -62], tailBase: [-3, -40],
  shoulderL: [1, -70], elbowL: [7, -56], handL: [11, -43],
  shoulderR: [-1, -70], elbowR: [-6, -56], handR: [-9, -43],
  hipL: [1, -40], kneeL: [5, -20], footL: [8, 0],
  hipR: [-1, -40], kneeR: [-4, -20], footR: [-6, 0],
};
export const BASE_HEAD_RADIUS = 10;
export const BASE_LINE_WIDTH = 3;

/** Xương: cặp khớp nối với nhau. */
export const BONES: [Joint, Joint][] = [
  ["pelvis", "chest"], ["chest", "neck"],
  ["shoulderL", "elbowL"], ["elbowL", "handL"], ["shoulderR", "elbowR"], ["elbowR", "handR"],
  ["hipL", "kneeL"], ["kneeL", "footL"], ["hipR", "kneeR"], ["kneeR", "footR"],
];

export const LAYERS = ["shadow", "back", "farLimb", "body", "nearLimb", "head", "front", "fx"] as const;
export type Layer = (typeof LAYERS)[number];

/** Màu: vai trò (đổi theo gene màu của loài) hoặc mã hex cố định. */
export type ColorRef = "line" | "fill" | "accent" | "eye" | "none" | `#${string}`;

export type Shape =
  | { t: "line"; p: [number, number, number, number] }
  | { t: "poly"; p: number[]; closed?: boolean }
  | { t: "curve"; p: [number, number, number, number, number, number] } // x1,y1, điều khiển cx,cy, x2,y2
  | { t: "circle"; c: [number, number]; r: number }
  | { t: "ellipse"; c: [number, number]; rx: number; ry: number }
  | { t: "arc"; c: [number, number]; r: number; a0: number; a1: number }; // độ, 0 = hướng mặt, chiều kim đồng hồ

export const LIMBS = ["arm", "leg", "tail", "head", "wing", "tentacle", "eye", "neck"] as const;
export type Limb = (typeof LIMBS)[number];
export const SCALE_TARGETS = ["all", "body", "neck", "head", "arms", "legs", "tail", "eyes"] as const;

export type SkeletonOp =
  | { op: "scale"; target: (typeof SCALE_TARGETS)[number]; x?: number; y?: number } // % (100 = giữ nguyên)
  | { op: "addLimb"; limb: Limb; count: number; at?: Joint }
  | { op: "removeLimb"; limb: Limb }
  | { op: "segments"; target: "body" | "arms" | "legs" | "tail" | "neck"; count: number };

export interface Part {
  id: string;
  /** Khớp gắn. Tọa độ shapes tính từ khớp này. */
  anchor: Joint;
  /** Xoay theo xương đi vào khớp (vd sừng xoay theo đầu, móng theo tay). */
  follow?: boolean;
  /** Vẽ cả hai bên: định nghĩa cho bên L, bên R tự lật và vẽ ở lớp farLimb, tối hơn. */
  pair?: boolean;
  layer: Layer;
  shapes: Shape[];
  stroke?: ColorRef;
  fill?: ColorRef;
  /** Độ dày nét, % so với nét chuẩn. */
  width?: number;
  alpha?: number; // %
  /** Vẽ cả khi thu nhỏ trên bản đồ. Mỗi gene tối đa 1 part có far = true. */
  far?: boolean;
}

export const PATTERNS = ["stripes", "spots", "scales", "fur", "tattoo", "cracks", "feathers", "veins", "glyphs"] as const;
export interface StyleOp {
  line?: ColorRef;
  fill?: ColorRef;
  accent?: ColorRef;
  eye?: ColorRef;
  width?: number; // % nét
  alpha?: number; // % độ trong
  dash?: [number, number];
  jitter?: number; // nét run như vẽ tay, 0–5
  pattern?: (typeof PATTERNS)[number];
  patternColor?: ColorRef;
  rainbow?: boolean;
  glow?: { color: ColorRef; size: number };
}

export const STANCES = ["upright", "hunched", "quadruped", "crouch", "float", "slither", "oneLeg", "proud", "sway"] as const;
export interface PoseOp {
  stance?: (typeof STANCES)[number];
  lean?: number; // độ, dương = ngả về trước
  headTilt?: number; // độ
  armsSpread?: number; // độ dang tay thêm
}

export const ANIM_KINDS = ["bob", "shake", "tremble", "waddle", "hop", "flap", "pulse", "spin", "flicker", "stretch", "sway", "twitch"] as const;
export const ANIM_ON = ["idle", "walk", "attack", "hurt", "always"] as const;
export interface AnimOp {
  on: (typeof ANIM_ON)[number];
  kind: (typeof ANIM_KINDS)[number];
  amp: number; // biên độ, đơn vị tọa độ hoặc độ
  speed: number; // %, 100 = chuẩn
  target?: Joint | "all" | `part:${string}`;
}

export const FX_KINDS = ["aura", "fire", "smoke", "sparkle", "drip", "glow", "shadow", "bubbles", "lightning", "ghost", "frost", "leaves", "blood"] as const;
export interface FxOp {
  kind: (typeof FX_KINDS)[number];
  color: ColorRef;
  at: Joint | "all";
  size: number; // đơn vị tọa độ
  density?: number; // 1–10
}

export interface VisualDef {
  code: string;
  skeleton?: SkeletonOp[];
  parts?: Part[];
  style?: StyleOp;
  pose?: PoseOp;
  anim?: AnimOp[];
  fx?: FxOp[];
  note?: string;
}

/** Giới hạn để vẽ nhanh hàng nghìn con trên bản đồ. */
export const VISUAL_LIMITS = {
  shapesPerGene: 12,
  partsPerGene: 4,
  coordMin: -80,
  coordMax: 80,
  maxFxPerIndividual: 2,
  maxShapesPerIndividual: 80,
};

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isColor = (v: unknown) => typeof v === "string" && (["line", "fill", "accent", "eye", "none"].includes(v) || /^#[0-9a-fA-F]{6}$/.test(v));

/** Kiểm tra một VisualDef. Trả về danh sách lỗi (rỗng = hợp lệ). */
export function validateVisual(v: VisualDef, knownCodes?: Set<string>): string[] {
  const e: string[] = [];
  const at = (m: string) => e.push(`${v.code ?? "?"}: ${m}`);
  if (!v || typeof v.code !== "string" || !/^[A-Z]{2}\d{3}$/.test(v.code)) {
    at("code sai định dạng");
    return e;
  }
  if (knownCodes && !knownCodes.has(v.code)) at("mã gene không có trong genes.json");
  const allowed = ["code", "skeleton", "parts", "style", "pose", "anim", "fx", "note"];
  for (const k of Object.keys(v)) if (!allowed.includes(k)) at(`trường lạ "${k}"`);
  const inRange = (n: unknown) => isNum(n) && n >= VISUAL_LIMITS.coordMin && n <= VISUAL_LIMITS.coordMax;
  let shapes = 0;
  for (const s of v.skeleton ?? []) {
    if (s.op === "scale") {
      if (!SCALE_TARGETS.includes(s.target)) at(`scale.target sai: ${s.target}`);
      for (const n of [s.x, s.y]) if (n !== undefined && (!isNum(n) || n < 30 || n > 400)) at("scale x/y phải 30–400 (%)");
      if (s.x === undefined && s.y === undefined) at("scale cần x hoặc y");
    } else if (s.op === "addLimb") {
      if (!LIMBS.includes(s.limb)) at(`addLimb.limb sai: ${s.limb}`);
      if (!isNum(s.count) || s.count < 1 || s.count > 8) at("addLimb.count phải 1–8");
      if (s.at && !JOINTS.includes(s.at)) at(`addLimb.at sai: ${s.at}`);
    } else if (s.op === "removeLimb") {
      if (!LIMBS.includes(s.limb)) at(`removeLimb.limb sai: ${s.limb}`);
    } else if (s.op === "segments") {
      if (!isNum(s.count) || s.count < 2 || s.count > 12) at("segments.count phải 2–12");
    } else at(`skeleton.op lạ: ${(s as { op: string }).op}`);
  }
  if ((v.parts?.length ?? 0) > VISUAL_LIMITS.partsPerGene) at(`quá ${VISUAL_LIMITS.partsPerGene} part`);
  if ((v.parts ?? []).filter((p) => p.far).length > 1) at("chỉ 1 part được far = true");
  for (const p of v.parts ?? []) {
    if (!p.id) at("part thiếu id");
    if (!JOINTS.includes(p.anchor)) at(`part ${p.id}: anchor sai ${p.anchor}`);
    if (!LAYERS.includes(p.layer)) at(`part ${p.id}: layer sai ${p.layer}`);
    if (p.stroke && !isColor(p.stroke)) at(`part ${p.id}: stroke sai`);
    if (p.fill && !isColor(p.fill)) at(`part ${p.id}: fill sai`);
    if (!Array.isArray(p.shapes) || p.shapes.length === 0) at(`part ${p.id}: không có shape`);
    for (const s of p.shapes ?? []) {
      shapes++;
      const nums: unknown[] =
        s.t === "line" || s.t === "poly" || s.t === "curve" ? s.p : s.t === "circle" || s.t === "ellipse" || s.t === "arc" ? s.c : [];
      if (!["line", "poly", "curve", "circle", "ellipse", "arc"].includes(s.t)) at(`part ${p.id}: shape lạ ${(s as { t: string }).t}`);
      if (!Array.isArray(nums) || !nums.every(inRange)) at(`part ${p.id}: tọa độ ngoài ${VISUAL_LIMITS.coordMin}..${VISUAL_LIMITS.coordMax}`);
      if (s.t === "line" && s.p.length !== 4) at(`part ${p.id}: line cần 4 số`);
      if (s.t === "curve" && s.p.length !== 6) at(`part ${p.id}: curve cần 6 số`);
      if (s.t === "poly" && (s.p.length < 4 || s.p.length % 2)) at(`part ${p.id}: poly cần số chẵn ≥ 4`);
      if (s.t === "circle" && !(isNum(s.r) && s.r > 0 && s.r <= 40)) at(`part ${p.id}: r phải 0–40`);
      if (s.t === "ellipse" && !(isNum(s.rx) && isNum(s.ry) && s.rx > 0 && s.ry > 0)) at(`part ${p.id}: rx/ry sai`);
      if (s.t === "arc" && !(isNum(s.r) && isNum(s.a0) && isNum(s.a1))) at(`part ${p.id}: arc cần r, a0, a1`);
    }
  }
  if (shapes > VISUAL_LIMITS.shapesPerGene) at(`quá ${VISUAL_LIMITS.shapesPerGene} shape`);
  const st = v.style;
  if (st) {
    for (const k of ["line", "fill", "accent", "eye", "patternColor"] as const) if (st[k] && !isColor(st[k])) at(`style.${k} sai màu`);
    if (st.pattern && !PATTERNS.includes(st.pattern)) at(`style.pattern lạ: ${st.pattern}`);
    if (st.jitter !== undefined && !(isNum(st.jitter) && st.jitter >= 0 && st.jitter <= 5)) at("style.jitter phải 0–5");
    if (st.glow && !isColor(st.glow.color)) at("style.glow.color sai");
  }
  if (v.pose?.stance && !STANCES.includes(v.pose.stance)) at(`pose.stance lạ: ${v.pose.stance}`);
  for (const a of v.anim ?? []) {
    if (!ANIM_KINDS.includes(a.kind)) at(`anim.kind lạ: ${a.kind}`);
    if (!ANIM_ON.includes(a.on)) at(`anim.on lạ: ${a.on}`);
    if (!isNum(a.amp) || !isNum(a.speed)) at("anim cần amp, speed");
  }
  for (const f of v.fx ?? []) {
    if (!FX_KINDS.includes(f.kind)) at(`fx.kind lạ: ${f.kind}`);
    if (!isColor(f.color)) at("fx.color sai");
    if (f.at !== "all" && !JOINTS.includes(f.at)) at(`fx.at sai: ${f.at}`);
  }
  if (!v.skeleton && !v.parts && !v.style && !v.pose && !v.anim && !v.fx) at("không có nội dung hình nào");
  return e;
}

const RARITY_RANK: Record<string, number> = { "Thường": 0, "Ít gặp": 1, "Hiếm": 2, "Sử thi": 3, "Huyền thoại": 4 };

export interface ComposedVisual {
  skeleton: SkeletonOp[];
  parts: (Part & { gene: string })[];
  style: StyleOp;
  pose: PoseOp;
  anim: AnimOp[];
  fx: FxOp[];
}

/**
 * Gộp hình của các gene ĐANG HIỆU LỰC của một cá thể (đã lọc qua effectiveGenes, theo đúng thứ tự).
 * Quy tắc ưu tiên: độ hiếm cao hơn thắng; bằng nhau thì gene đứng sau thắng.
 */
export function composeVisual(
  genes: { code: string; rarity: string }[],
  visuals: Map<string, VisualDef>,
): ComposedVisual {
  const ordered = genes
    .map((g, i) => ({ g, i, v: visuals.get(g.code) }))
    .filter((x): x is { g: { code: string; rarity: string }; i: number; v: VisualDef } => !!x.v)
    .sort((a, b) => (RARITY_RANK[a.g.rarity] ?? 0) - (RARITY_RANK[b.g.rarity] ?? 0) || a.i - b.i); // thấp → cao, cao ghi đè
  const out: ComposedVisual = { skeleton: [], parts: [], style: {}, pose: {}, anim: [], fx: [] };
  const patterns: StyleOp["pattern"][] = [];
  for (const { g, v } of ordered) {
    if (v.skeleton) out.skeleton.push(...v.skeleton);
    for (const p of v.parts ?? []) out.parts.push({ ...p, gene: g.code });
    if (v.style) {
      const { pattern, ...rest } = v.style;
      Object.assign(out.style, rest);
      if (pattern) patterns.push(pattern);
    }
    if (v.pose) {
      const { lean, headTilt, armsSpread, stance } = v.pose;
      if (stance) out.pose.stance = stance;
      out.pose.lean = (out.pose.lean ?? 0) + (lean ?? 0);
      out.pose.headTilt = (out.pose.headTilt ?? 0) + (headTilt ?? 0);
      out.pose.armsSpread = (out.pose.armsSpread ?? 0) + (armsSpread ?? 0);
    }
    for (const a of v.anim ?? []) {
      // cùng loại + cùng mục tiêu + cùng lúc: giữ cái biên độ lớn hơn
      const same = out.anim.findIndex((x) => x.kind === a.kind && x.on === a.on && (x.target ?? "all") === (a.target ?? "all"));
      if (same < 0) out.anim.push(a);
      else if (Math.abs(a.amp) >= Math.abs(out.anim[same]!.amp)) out.anim[same] = a;
    }
    out.fx.push(...(v.fx ?? []));
  }
  // chỉ 1 hoa văn và tối đa 2 fx, lấy của gene hiếm nhất (cuối danh sách)
  if (patterns.length) out.style.pattern = patterns[patterns.length - 1];
  out.fx = out.fx.slice(-VISUAL_LIMITS.maxFxPerIndividual);
  // bỏ part gắn vào chi đã bị xóa
  const removed = new Set(out.skeleton.filter((s) => s.op === "removeLimb").map((s) => (s as { limb: Limb }).limb));
  const limbOf = (j: Joint): Limb | null =>
    j.startsWith("shoulder") || j.startsWith("elbow") || j.startsWith("hand") ? "arm"
      : j.startsWith("hip") || j.startsWith("knee") || j.startsWith("foot") ? "leg"
        : j === "tailBase" ? "tail" : null;
  out.parts = out.parts.filter((p) => {
    const l = limbOf(p.anchor);
    return !l || !removed.has(l);
  });
  return out;
}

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
  "wingBase",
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
  wingBase: [-3, -62],
};
export const BASE_HEAD_RADIUS = 10;
export const BASE_LINE_WIDTH = 3;

/**
 * Nét dáng riêng từng cá thể (không phải gene). Thứ tự cố định = chỉ mục cột look smallint[] trong DB, chỉ thêm vào cuối.
 * Con non = trung bình cha mẹ ± ngẫu nhiên nhỏ. Chỉ ảnh hưởng hình, không ảnh hưởng chỉ số.
 */
export const LOOK_KEYS = ["backCurve", "limbLen", "headSize", "shade"] as const;
export type LookKey = (typeof LOOK_KEYS)[number];
export const LOOK_RANGE: Record<LookKey, { min: number; max: number; def: number; drift: number }> = {
  backCurve: { min: 0, max: 40, def: 5, drift: 3 }, // độ cong lưng (độ); gene Lưng gù, tính cách cộng thêm khi vẽ
  limbLen: { min: 85, max: 115, def: 100, drift: 3 }, // % độ dài tay chân
  headSize: { min: 85, max: 115, def: 100, drift: 3 }, // % cỡ đầu
  shade: { min: -20, max: 20, def: 0, drift: 4 }, // % độ sáng màu so với màu gene
};

/**
 * Dáng cơ thể: mỗi con có đúng 1 gene trong khe "Dáng cơ thể". Dáng thay vị trí khớp của bộ xương chuẩn;
 * gene bộ phận gắn theo TÊN khớp nên tự đi theo dáng. Tọa độ cùng hệ với BASE_SKELETON.
 */
export interface BodyPlan {
  code: string;
  name: string;
  stance: (typeof STANCES)[number];
  joints: Record<Joint, [number, number]>;
  /** Vị trí hông của các cặp chân THÊM (ngoài hipL/hipR), mỗi cặp vẽ như chân L/R. */
  extraLegHips: [number, number][];
  /** Tay chạm đất làm chân trước. */
  armsAreLegs: boolean;
  /** Không có chân (bỏ hip/knee/foot). */
  noLegs: boolean;
  /** Thân vẽ thành chuỗi đốt qua các điểm này (thay cho một nét pelvis→chest). */
  spine?: [number, number][];
  gait: "walk2" | "trot4" | "gallop" | "wave" | "slither" | "ooze" | "crawl8";
  /** Chân kiểu côn trùng/nhện: danh sách chân PHÍA GẦN, mỗi chân là chuỗi điểm hông → … → bàn chân.
   *  Bên xa tự sinh (lùi sau, cao hơn, tối hơn). Khi có thì bỏ qua hip/knee/foot + extraLegHips khi vẽ. */
  legs?: [number, number][][];
  /** Hệ số độ dày thân tại từng điểm spine (kiến: bụng to, eo thắt, ngực nhỏ). */
  spineW?: number[];
  /** Hệ số cỡ đầu của dáng (đầu kiến, nhện nhỏ hơn). */
  headScale?: number;
  /** Thân vẽ đặc biệt, không phải que: blob = khối nhớt, octopus = túi thân + xúc tu. */
  form?: "blob" | "octopus";
  /** Số xúc tu (form octopus). */
  tentacles?: number;
  /** Không vẽ tay (bạch tuộc: xúc tu thay tay). */
  noArms?: boolean;
  /** Chỗ thân trên người mọc lên khi ghép gene Thân trên người (mặc định: khớp chest). */
  upperAt?: [number, number];
  /** Dáng ghép: điểm gốc của thân trên người (thân dưới vẽ như cũ, thân người từ đây lên tới chest). */
  upper?: [number, number];
  /** Dáng ghép có form: chỗ vẽ khối nhớt / túi bạch tuộc (vì khớp head đã lên đầu người). */
  formAt?: [number, number];
}

const J = (o: Partial<Record<Joint, [number, number]>>): Record<Joint, [number, number]> => ({ ...BASE_SKELETON, ...o });

export const BODY_PLANS: Record<string, BodyPlan> = {
  HT039: { code: "HT039", name: "Đứng thẳng", stance: "upright", joints: J({}), extraLegHips: [], armsAreLegs: false, noLegs: false, gait: "walk2" },
  HT038: {
    code: "HT038", name: "Bò bốn chân", stance: "quadruped", armsAreLegs: true, noLegs: false, extraLegHips: [], gait: "trot4",
    joints: J({
      pelvis: [-14, -30], chest: [12, -32], neck: [18, -38], head: [24, -46], eye: [29, -48], mouth: [32, -43], back: [-2, -34], tailBase: [-16, -30],
      shoulderL: [13, -32], elbowL: [15, -16], handL: [16, 0], shoulderR: [11, -32], elbowR: [10, -16], handR: [9, 0],
      hipL: [-13, -30], kneeL: [-11, -15], footL: [-10, 0], hipR: [-15, -30], kneeR: [-17, -15], footR: [-18, 0],
    }),
  },
  HT052: {
    code: "HT052", name: "Nhân mã", stance: "centaur", armsAreLegs: false, noLegs: false, extraLegHips: [[12, -34]], gait: "gallop",
    spine: [[-18, -34], [12, -36], [14, -62]],
    joints: J({
      pelvis: [-18, -34], chest: [14, -62], neck: [14, -70], head: [15, -82], eye: [20, -84], mouth: [23, -79], back: [-4, -38], tailBase: [-20, -34],
      shoulderL: [15, -64], elbowL: [22, -54], handL: [27, -44], shoulderR: [13, -64], elbowR: [8, -54], handR: [6, -44],
      hipL: [-17, -34], kneeL: [-15, -17], footL: [-14, 0], hipR: [-19, -34], kneeR: [-21, -17], footR: [-22, 0],
    }),
  },
  HT051: {
    // kiến / rết: bụng to phía sau, eo thắt, ngực nhỏ mang 3 cặp chân tỏa ra; tay thành râu/hàm ngắn trước đầu
    code: "HT051", name: "Bò nhiều chân", stance: "multiLeg", armsAreLegs: false, noLegs: false, extraLegHips: [], gait: "wave",
    spine: [[-25, -15], [-18, -15], [-11, -14], [-4, -15], [5, -16]],
    spineW: [2.2, 2.9, 0.7, 1.7, 1.4],
    headScale: 0.8,
    legs: [
      [[4, -15], [11, -24], [19, 1]],
      [[0, -15], [3, -25], [4, 0]],
      [[-4, -15], [-11, -24], [-20, 1]],
    ],
    joints: J({
      pelvis: [-18, -15], chest: [5, -16], neck: [9, -18], head: [15, -20], eye: [19, -22], mouth: [22, -18], back: [-12, -19], tailBase: [-28, -15],
      shoulderL: [14, -16], elbowL: [19, -13], handL: [23, -9], shoulderR: [13, -16], elbowR: [17, -12], handR: [21, -8],
      hipL: [0, -15], kneeL: [3, -25], footL: [4, 0], hipR: [-1, -16], kneeR: [1, -27], footR: [1, -3],
    }),
  },
  HT055: {
    // nhện: bụng tròn to, đầu ngực nhỏ, 4 cặp chân dài gối cao vượt lưng; tay thành chân xúc giác ngắn
    code: "HT055", name: "Nhện", stance: "spider", armsAreLegs: false, noLegs: false, extraLegHips: [], gait: "crawl8",
    spine: [[-19, -17], [-13, -17], [-7, -15], [2, -15]],
    spineW: [3.0, 3.3, 0.8, 2.1],
    headScale: 0.6,
    legs: [
      [[3, -15], [11, -31], [20, -18], [25, 1]],
      [[1, -15], [6, -33], [11, -14], [12, 2]],
      [[-1, -15], [-4, -33], [-9, -14], [-10, 2]],
      [[-3, -15], [-12, -30], [-21, -15], [-26, 1]],
    ],
    joints: J({
      pelvis: [-13, -17], chest: [2, -15], neck: [5, -16], head: [8, -17], eye: [11, -19], mouth: [12, -15], back: [-14, -23], tailBase: [-22, -17],
      shoulderL: [7, -14], elbowL: [11, -16], handL: [14, -11], shoulderR: [6, -14], elbowR: [9, -15], handR: [12, -10],
      hipL: [1, -15], kneeL: [6, -33], footL: [12, 0], hipR: [0, -16], kneeR: [4, -34], footR: [9, -3],
    }),
  },
  HT053: {
    // giọt nhớt (slime): một khối tròn mềm, mặt trên khối, giả chi ngắn hai bên
    code: "HT053", name: "Giọt nhớt", stance: "blob", armsAreLegs: false, noLegs: true, extraLegHips: [], gait: "ooze", form: "blob", upperAt: [1, -24],
    joints: J({
      pelvis: [0, -6], chest: [0, -18], neck: [2, -24], head: [4, -20], eye: [8, -22], mouth: [10, -16], back: [-8, -30], tailBase: [-16, -6],
      shoulderL: [15, -7], elbowL: [20, -5], handL: [24, -2], shoulderR: [-15, -7], elbowR: [-20, -5], handR: [-24, -2],
    }),
  },
  HT054: {
    // bạch tuộc: túi thân to ngả ra sau là đầu-thân, mắt ở dưới túi, 8 xúc tu cong vừa tay vừa chân
    code: "HT054", name: "Bạch tuộc", stance: "octopus", armsAreLegs: false, noLegs: true, noArms: true, extraLegHips: [], gait: "crawl8", form: "octopus", tentacles: 8,
    headScale: 1.5, upperAt: [-2, -44],
    joints: J({
      pelvis: [0, -10], chest: [0, -16], neck: [-1, -22], head: [-3, -32], eye: [3, -26], mouth: [5, -20], back: [-12, -40], tailBase: [-14, -24],
      shoulderL: [6, -14], elbowL: [14, -8], handL: [22, -2], shoulderR: [-6, -14], elbowR: [-14, -8], handR: [-22, -2],
    }),
  },
  CB014: {
    code: "CB014", name: "Không chân", stance: "slither", armsAreLegs: false, noLegs: true, extraLegHips: [], gait: "slither",
    spine: [[-40, 0], [-26, -3], [-10, -4], [2, -14], [6, -30]],
    joints: J({
      pelvis: [-10, -4], chest: [6, -30], neck: [8, -38], head: [12, -48], eye: [17, -50], mouth: [20, -45], back: [2, -24], tailBase: [-40, 0],
      shoulderL: [7, -32], elbowL: [14, -24], handL: [18, -14], shoulderR: [5, -32], elbowR: [0, -24], handR: [-2, -14],
    }),
  },
};
export const DEFAULT_BODY_PLAN = "HT039";

/** Gene Thân trên người: ghép thân người (đứng thẳng, hai tay rảnh) lên phía trước thân dưới của mọi dáng. */
export const HUMAN_UPPER = "HT056";
/** Khớp thân trên người, tính từ chest (lấy theo BASE_SKELETON). */
const UPPER_JOINTS: Joint[] = ["chest", "neck", "head", "eye", "mouth", "back", "wingBase", "shoulderL", "elbowL", "handL", "shoulderR", "elbowR", "handR"];
const hybridCache = new Map<string, BodyPlan>();
/** Dáng ghép: thân dưới của `lower` + thân trên người. Đứng thẳng / nhân mã giữ nguyên; bò bốn chân thành nhân mã. */
export function hybridPlan(lower: BodyPlan): BodyPlan {
  if (lower.stance === "upright" || lower.stance === "centaur") return lower;
  const key = lower.code;
  const hit = hybridCache.get(key);
  if (hit) return hit;
  let out: BodyPlan;
  if (lower.code === "HT038") out = { ...BODY_PLANS.HT052!, code: `${lower.code}+${HUMAN_UPPER}`, name: "Nhân mã (ghép)" };
  else {
    const at = lower.upperAt ?? lower.joints.chest;
    const chest: [number, number] = [at[0] + 2, at[1] - 26];
    const base = BASE_SKELETON.chest;
    const joints = { ...lower.joints };
    for (const k of UPPER_JOINTS) joints[k] = [chest[0] + BASE_SKELETON[k][0] - base[0], chest[1] + BASE_SKELETON[k][1] - base[1]];
    out = {
      ...lower, code: `${lower.code}+${HUMAN_UPPER}`, name: `${lower.name} thân người`, joints,
      armsAreLegs: false, noArms: false, headScale: undefined, upper: at, formAt: lower.joints.head,
    };
  }
  hybridCache.set(key, out);
  return out;
}
/** Tư thế chỉ gene dáng cơ thể được dùng. */
export const PLAN_STANCES = new Set<string>(Object.values(BODY_PLANS).map((p) => p.stance));

/** Bảng màu của khe Màu (gene NH001–NH015): màu nét chuẩn. */
export const COLOR_PALETTE: Record<string, string> = {
  NH001: "#1e1e1e", NH002: "#d93b3b", NH003: "#3fa34d", NH004: "#2f6fd6", NH005: "#e6c229", NH006: "#8e4fc2", NH007: "#ff8c1a",
  NH008: "#f2f2f2", NH009: "#f07fb0", NH010: "#8a8a8a", NH011: "#8b5a2b", NH012: "#d4af37", NH013: "#c0c7cf", NH014: "#ff4fa0",
  NH015: "#0a0a0a",
};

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
  /** % (100 = giữ nguyên). Với body/arms/legs/neck/tail: x = ĐỘ DÀY, y = ĐỘ DÀI. Với all/head/eyes: x, y là kích thước. */
  | { op: "scale"; target: (typeof SCALE_TARGETS)[number]; x?: number; y?: number }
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

/**
 * Lớp phủ: thay đổi ĐƯỜNG VIỀN của que (không chỉ màu). Vẽ dọc theo thân, tay chân, đầu.
 * length / density: 1–10. where: phủ ở đâu. Mỗi con hiện tối đa 2 lớp phủ (khác vị trí), lấy gene hiếm nhất.
 */
export const COVERS = [
  "fur", "shaggy", "mane", "feathers", "scales", "spikes", "quills", "plates", "bark", "rock", "crystal",
  "slime", "wisps", "leaves", "moss", "hide", "metal", "flame",
] as const;
export const COVER_WHERE = ["all", "body", "head", "limbs", "back", "neck"] as const;
export interface CoverOp {
  kind: (typeof COVERS)[number];
  where?: (typeof COVER_WHERE)[number];
  length?: number;
  density?: number;
  color?: ColorRef;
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
  cover?: CoverOp;
}

export const STANCES = ["upright", "hunched", "quadruped", "centaur", "multiLeg", "crouch", "float", "slither", "oneLeg", "proud", "sway", "blob", "octopus", "spider"] as const;
export interface PoseOp {
  stance?: (typeof STANCES)[number];
  lean?: number; // độ, dương = ngả về trước
  headTilt?: number; // độ
  armsSpread?: number; // độ dang tay thêm
  /** Tư thế cầm vũ khí (trang bị cầm tay): đặt lại tay gần (và tay xa với cung/nỏ). Món đồ sau thắng. */
  grip?: (typeof GRIPS)[number];
  /** Dáng lúc nghỉ (không đánh) của vũ khí cầm tay; thiếu thì lúc nghỉ cũng như lúc đánh. */
  rest?: RestOp;
}
export interface RestOp {
  /** Dáng tay lúc nghỉ; "none" = tay buông tự nhiên. */
  grip: (typeof GRIPS)[number] | "none";
  /** Xoay vũ khí quanh bàn tay (độ, chiều kim đồng hồ) so với hình vẽ lúc đánh. */
  turn: number;
  /** Chống xuống đất: trượt vũ khí theo chiều dọc để điểm thấp nhất chạm nền. */
  plant?: boolean;
}
/** ready: giơ kiếm/rìu/gậy chếch lên trước · spear: hai tay cầm giáo chéo · bow: giương cung, tay xa kéo dây
 *  shoulder: vác búa lên vai · staff: chống trượng · crossbow: hai tay nâng nỏ ngang · plant: tay nắm cán dựng đứng ngang ngực */
export const GRIPS = ["ready", "spear", "bow", "shoulder", "staff", "crossbow", "plant"] as const;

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

export const MOODS = ["neutral", "happy", "angry", "sad", "fear", "crazy", "sleepy", "proud", "calm"] as const;
export const EYE_KINDS = ["dot", "round", "big", "slit", "compound", "glow", "squint", "wink", "none", "cross"] as const;
export const MOUTH_KINDS = ["none", "line", "smile", "frown", "fangs", "open", "beak", "grin", "zigzag"] as const;
/** Khuôn mặt: biểu cảm (tính cách), kiểu mắt (giác quan), kiểu miệng. Gene hiếm hơn thắng từng thuộc tính. */
export interface FaceOp {
  headShape?: "round" | "square" | "triangle" | "star";
  mood?: (typeof MOODS)[number];
  eyes?: (typeof EYE_KINDS)[number];
  mouth?: (typeof MOUTH_KINDS)[number];
  eyeColor?: ColorRef;
}

export interface VisualDef {
  code: string;
  face?: FaceOp;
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
  const allowed = ["code", "skeleton", "parts", "style", "pose", "anim", "fx", "face", "note"];
  if (v.face) {
    if(v.face.headShape&&!["round","square","triangle","star"].includes(v.face.headShape))at("face.headShape sai");
    if (v.face.mood && !MOODS.includes(v.face.mood)) at(`face.mood lạ: ${v.face.mood}`);
    if (v.face.eyes && !EYE_KINDS.includes(v.face.eyes)) at(`face.eyes lạ: ${v.face.eyes}`);
    if (v.face.mouth && !MOUTH_KINDS.includes(v.face.mouth)) at(`face.mouth lạ: ${v.face.mouth}`);
    if (v.face.eyeColor && !isColor(v.face.eyeColor)) at("face.eyeColor sai");
  }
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
    if (st.cover) {
      if (!COVERS.includes(st.cover.kind)) at(`style.cover.kind lạ: ${st.cover.kind}`);
      if (st.cover.where && !COVER_WHERE.includes(st.cover.where)) at(`style.cover.where lạ: ${st.cover.where}`);
      for (const n of [st.cover.length, st.cover.density]) if (n !== undefined && !(isNum(n) && n >= 1 && n <= 10)) at("cover length/density phải 1–10");
      if (st.cover.color && !isColor(st.cover.color)) at("style.cover.color sai");
    }
  }
  if (v.pose?.stance && !STANCES.includes(v.pose.stance)) at(`pose.stance lạ: ${v.pose.stance}`);
  if (v.pose?.grip && !GRIPS.includes(v.pose.grip)) at(`pose.grip lạ: ${v.pose.grip}`);
  if (v.pose?.rest) {
    const r = v.pose.rest;
    if (!v.pose.grip) at("pose.rest cần pose.grip");
    if (r.grip !== "none" && !GRIPS.includes(r.grip)) at(`pose.rest.grip lạ: ${r.grip}`);
    if (!isNum(r.turn) || r.turn < -180 || r.turn > 180) at("pose.rest.turn phải -180–180");
  }
  if (v.pose?.stance && PLAN_STANCES.has(v.pose.stance) && !BODY_PLANS[v.code])
    at(`pose.stance "${v.pose.stance}" là dáng cơ thể, chỉ gene dáng (HT039, HT038, HT052, HT051, CB014) được đặt`);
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
  if (!v.skeleton && !v.parts && !v.style && !v.pose && !v.anim && !v.fx && !v.face) at("không có nội dung hình nào");
  return e;
}

const RARITY_RANK: Record<string, number> = { "Thường": 0, "Ít gặp": 1, "Hiếm": 2, "Sử thi": 3, "Huyền thoại": 4 };

/** Bao gồm cả gene không có bộ phận vẽ, không tính trang bị. */
export function highestRarity(genes:readonly {rarity:string}[]):string {
  return genes.reduce((best,g)=>(RARITY_RANK[g.rarity]??0)>RARITY_RANK[best]! ? g.rarity : best,"Thường");
}

export interface ComposedVisual {
  highestRarity?: string;
  slippery?: boolean;
  headKind?: "beast" | "bird" | "insect" | "reptile" | "dragon";
  /** Chỉ một đôi cánh có hiệu lực; gene hiếm hơn thay hình của đôi cánh gốc. */
  wingKind?: "bat" | "feather" | "dragon" | "insect" | "fallen";
  wingGene?: string;
  materialKind?: "rock" | "crystal" | "metal" | "wood";
  asymmetricArms?: boolean;
  bodyPlan: BodyPlan;
  look: Record<LookKey, number>;
  /** weapon: mã món đặt grip (các part của nó xoay theo rest lúc nghỉ). */
  pose: PoseOp & { posture?: (typeof STANCES)[number]; weapon?: string };
  skeleton: SkeletonOp[];
  parts: (Part & { gene: string })[];
  style: StyleOp;
  covers: CoverOp[];
  face: FaceOp;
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
  look?: ArrayLike<number>,
  /** Trang bị đang đeo (mã TB…): vẽ sau mọi gene nên đè lên (giáp thay lớp phủ thân, mũ trên đầu, vũ khí trong tay). */
  equip: string[] = [],
): ComposedVisual {
  const lower = BODY_PLANS[genes.find((g) => BODY_PLANS[g.code])?.code ?? DEFAULT_BODY_PLAN]!;
  const plan = genes.some((g) => g.code === HUMAN_UPPER) ? hybridPlan(lower) : lower;
  const lk = Object.fromEntries(LOOK_KEYS.map((k, i) => [k, look?.[i] ?? LOOK_RANGE[k].def])) as Record<LookKey, number>;
  const ordered = genes
    .map((g, i) => ({ g, i, v: visuals.get(g.code) }))
    .filter((x): x is { g: { code: string; rarity: string }; i: number; v: VisualDef } => !!x.v)
    .sort((a, b) => (RARITY_RANK[a.g.rarity] ?? 0) - (RARITY_RANK[b.g.rarity] ?? 0) || a.i - b.i); // thấp → cao, cao ghi đè
  for (const code of equip) {
    const v = visuals.get(code);
    if (v) ordered.push({ g: { code, rarity: "Trang bị" }, i: ordered.length, v });
  }
  const out: ComposedVisual = { slippery:genes.some(g=>g.code==="PT026"), highestRarity:highestRarity(genes), bodyPlan: plan, look: lk, skeleton: [], parts: [], style: {}, covers: [], face: {}, pose: { stance: plan.stance }, anim: [], fx: [] };
  const headKinds = { HT057: "beast", HT058: "insect", HT059: "bird", HT060: "reptile" } as const;
  for (const { g } of ordered) if (g.code in headKinds) out.headKind = headKinds[g.code as keyof typeof headKinds];
  if (out.headKind === "reptile" && genes.some((g) => g.code === "CB006" || g.code === "HY004")) out.headKind = "dragon";
  const wings = { CB004: "bat", CB005: "feather", CB006: "dragon", CB007: "insect", BD003: "feather", HY004: "dragon", HY010: "fallen" } as const;
  for (const { g } of ordered) if (g.code in wings) {
    out.wingKind = wings[g.code as keyof typeof wings];
    out.wingGene = g.code;
  }
  const materials = { BD011: "rock", BD015: "crystal", BD016: "metal", BD017: "wood" } as const;
  for (const { g } of ordered) if (g.code in materials) out.materialKind = materials[g.code as keyof typeof materials];
  out.asymmetricArms=genes.some((g)=>g.code==="NH047");
  const patterns: StyleOp["pattern"][] = [];
  for (const { g, v } of ordered) {
    if (v.skeleton) out.skeleton.push(...v.skeleton);
    if (v.face) Object.assign(out.face, v.face);
    for (const p of v.parts ?? []) out.parts.push({ ...p, gene: g.code });
    if (v.style?.cover) {
      const c = v.style.cover;
      const where = c.where ?? "all";
      out.covers = out.covers.filter((x) => (x.where ?? "all") !== where); // cùng vị trí: gene sau/hiếm hơn thắng
      out.covers.push(c);
    }
    if (v.style) {
      const { pattern, cover: _c, ...rest } = v.style;
      Object.assign(out.style, rest);
      if (pattern) patterns.push(pattern);
    }
    if (v.pose) {
      const { lean, headTilt, armsSpread, stance, grip, rest } = v.pose;
      if (grip) {
        out.pose.grip = grip;
        out.pose.weapon = g.code;
        if (rest) out.pose.rest = rest;
        else delete out.pose.rest;
      }
      // dáng cơ thể chỉ do gene dáng quyết định; gene khác chỉ đổi tư thế (gù, khom, kiêu hãnh…)
      if (stance && !PLAN_STANCES.has(stance)) out.pose.posture = stance;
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
  out.covers = out.covers.slice(-2);
  out.fx = out.fx.slice(-VISUAL_LIMITS.maxFxPerIndividual);
  // bỏ part gắn vào chi đã bị xóa
  const removed = new Set(out.skeleton.filter((s) => s.op === "removeLimb").map((s) => (s as { limb: Limb }).limb));
  if (plan.noLegs) removed.add("leg");
  if (plan.noArms) removed.add("arm");
  const birdHead = genes.some((g) => g.code === "HT059");
  const limbOf = (j: Joint): Limb | null =>
    j.startsWith("shoulder") || j.startsWith("elbow") || j.startsWith("hand") ? "arm"
      : j.startsWith("hip") || j.startsWith("knee") || j.startsWith("foot") ? "leg"
        : j === "tailBase" ? "tail" : null;
  out.parts = out.parts.filter((p) => {
    // Gene nâng cấp cánh thay đôi cũ, tránh chồng hai đôi trên cùng một khớp.
    if (p.anchor === "wingBase" && p.gene in wings && p.gene !== out.wingGene) return false;
    // Mỏ cứng gia cường mỏ có sẵn của đầu chim, không mọc thêm một mỏ thứ hai.
    if (birdHead && p.gene === "CB028") return false;
    const l = limbOf(p.anchor);
    return !l || !removed.has(l);
  });
  // Gene hiếm/ưu tiên cao đứng cuối: giữ chúng trước khi chạm ngân sách hình học.
  let remaining = VISUAL_LIMITS.maxShapesPerIndividual;
  out.parts = out.parts.slice().reverse().filter((p) => {
    if (p.shapes.length > remaining) return false;
    remaining -= p.shapes.length;
    return true;
  }).reverse();
  // Miệng có hình bộ phận riêng thì không vẽ thêm miệng mặc định trên mặt.
  if (genes.some((g) => ["HT057", "HT058", "HT059", "HT060"].includes(g.code)) || out.parts.some((p) => p.anchor === "mouth" && ["CB023", "CB024", "CB025", "CB028"].includes(p.gene))) out.face.mouth = "none";
  return out;
}

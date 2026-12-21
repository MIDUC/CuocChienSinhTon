/**
 * Dựng bộ xương 2D của một cá thể từ ComposedVisual: vị trí khớp theo dáng cơ thể, nét dáng (cong lưng,
 * dài chi, cỡ đầu), gene đổi bộ xương; cùng bảng màu đã tính. Dùng chung cho mọi bộ vẽ (SVG xem trước, PixiJS).
 */
import { BASE_HEAD_RADIUS, BASE_LINE_WIDTH, type ColorRef, type ComposedVisual, type Joint } from "@gameque/shared";

export type P = [number, number];
export const rot = ([x, y]: P, [cx, cy]: P, deg: number): P => {
  const a = (deg * Math.PI) / 180;
  const dx = x - cx, dy = y - cy;
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
};
const scaleFrom = ([x, y]: P, [cx, cy]: P, k: number): P => [cx + (x - cx) * k, cy + (y - cy) * k];

export function shadeHex(hex: string, pct: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
    Math.round(pct >= 0 ? c + (255 - c) * (pct / 100) : c * (1 + pct / 100)),
  );
  return "#" + ch.map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, "0")).join("");
}
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

/** Tư thế cầm: [khuỷu, bàn tay] tính từ vai, đơn vị bộ xương chuẩn. R = tay xa (cung, nỏ). */
const GRIP_POSE: Record<NonNullable<ComposedVisual["pose"]["grip"]>, { L: [P, P]; R?: [P, P] }> = {
  ready: { L: [[4, 13], [12, 8]] },
  spear: { L: [[0, 14], [11, 10]], R: [[-4, 12], [6.6, 17.7]] }, // hai tay trên cán, giáo chéo 40°
  bow: { L: [[8, 6], [17, 4]], R: [[5, 8], [9, 2]] },
  shoulder: { L: [[6, 11], [7, 1]] },
  staff: { L: [[5, 12], [12, 10]] },
  crossbow: { L: [[7, 9], [15, 6]], R: [[6, 10], [13, 7]] },
  plant: { L: [[6, 12], [12, 6]] },
};
const UPPER: Joint[] = ["chest", "neck", "head", "eye", "mouth", "back", "wingBase", "shoulderL", "elbowL", "handL", "shoulderR", "elbowR", "handR"];

export interface Colors {
  line: string; // màu chính (thân, tay chân)
  dark: string; // màu tối của màu chính (mặt khuất, viền trong)
  light: string; // màu sáng (mặt được chiếu sáng)
  outline: string; // viền ngoài
  fill: string; // màu tô thân/đầu, "none" = không tô
  accent: string;
  eye: string;
  skin: string; // màu mặt/đầu
}

export interface Rig {
  spine?: P[];
  upper?: P;
  j: Record<Joint, P>;
  headR: number;
  lean: number;
  width: number; // độ dày nét chuẩn
  scale: number; // scale "all"
  thick: { body: number; arms: number; legs: number; neck: number };
  extraLegHips: P[];
  /** Chân kiểu côn trùng/nhện (phía gần), mỗi chân là chuỗi điểm. */
  legs: P[][];
  jointRot: Partial<Record<Joint, number>>;
  extraArms: number;
  colors: Colors;
  color: (c: ColorRef | undefined, def: string) => string;
  /** Vũ khí lúc nghỉ: xoay thêm (độ) và có chống xuống đất không. */
  weapon: { code?: string; turn: number; plant: boolean };
}

/** rest = đứng nghỉ (mặc định, như trên bản đồ), fight = đang đánh (cầm vũ khí thế đánh). */
export type Action = "rest" | "fight";

export function buildRig(v: ComposedVisual, baseLine: string, action: Action = "rest"): Rig {
  const plan = v.bodyPlan;
  const j = Object.fromEntries(Object.entries(plan.joints).map(([k, p]) => [k, [...p] as P])) as Record<Joint, P>;
  if (v.headKind === "dragon" && plan.stance === "quadruped") {
    // Thân rồng dồn khối ở ngực, cổ nâng đầu; chân gập ở khớp thay vì bốn cột thẳng.
    Object.assign(j, {
      pelvis: [-19, -25], chest: [9, -29], neck: [19, -38], head: [28, -44], back: [-4, -30], tailBase: [-21, -25],
      shoulderL: [10, -28], elbowL: [18, -15], handL: [20, 0],
      shoulderR: [7, -29], elbowR: [13, -17], handR: [13, -1],
      hipL: [-18, -25], kneeL: [-10, -13], footL: [-18, 0],
      hipR: [-21, -26], kneeR: [-16, -15], footR: [-24, -1],
    });
  }
  if (plan.stance === "quadruped" && v.headKind !== "dragon") {
    // Cổ thú liền vai, chân sau có đùi/gót; chim có chân gập và ngực nâng hơn.
    const bird = v.headKind === "bird";
    Object.assign(j, {
      elbowL: [16, -17], handL: [18, 0], elbowR: [10, -18], handR: [10, -1],
      kneeL: [-6, -17], footL: [-13, 0], kneeR: [-12, -18], footR: [-22, -1],
      neck: [16, bird ? -41 : -37], head: [23, bird ? -49 : -45],
    });
  }
  // Cánh thuộc vùng vai/ngực, không dùng mốc back của lưng thân dưới ở dáng nhân mã.
  const humanTorso = plan.stance === "upright" || plan.stance === "centaur" || !!plan.upper;
  j.wingBase = humanTorso ? [j.chest[0] - 3, j.chest[1] + 5]
    : plan.armsAreLegs ? [j.chest[0] - 6, j.chest[1] - 4] : [...j.back];
  // Răng/nanh bám cuối mõm, không dán lên má của đầu thú, chim hoặc bò sát.
  const headKind = v.parts.find((p) => ["HT057", "HT058", "HT059", "HT060"].includes(p.gene))?.gene;
  if (headKind) {
    const mouthX = v.headKind === "dragon" ? 25 : headKind === "HT060" ? 21 : headKind === "HT057" ? 19 : 15;
    j.mouth = [j.head[0] + mouthX, j.head[1] + 4];
  }
  const look = v.look;
  let all = 1, body = 1, arms = 1, legs = 1, head = 1, neck = 1, extraLegs = 0, extraArms = 0;
  const thick = { body: 1, arms: 1, legs: 1, neck: 1 };
  if (v.headKind === "dragon") { thick.body = 1.15; thick.neck = 2.6; thick.arms = thick.legs = 1.65; }
  else if (plan.stance === "quadruped") { thick.neck = v.headKind === "bird" ? 1.5 : 2.1; thick.arms = thick.legs = 1.35; }
  if (v.materialKind) {
    thick.body *= v.materialKind === "rock" ? 1.35 : 1.2;
    thick.arms *= v.materialKind === "rock" ? 1.75 : 1.45;
    thick.legs *= v.materialKind === "rock" ? 1.65 : 1.4;
    thick.neck *= 1.4;
  }
  for (const s of v.skeleton) {
    if (s.op === "scale") {
      // body/arms/legs/neck: x = độ dày, y = độ dài; all/head: cỡ
      const len = (s.y ?? (s.target === "all" || s.target === "head" ? s.x : undefined) ?? 100) / 100;
      const th = (s.x ?? 100) / 100;
      if (s.target === "all") all *= len;
      else if (s.target === "body") { body *= len; thick.body *= th; }
      else if (s.target === "arms") { arms *= len; thick.arms *= th; }
      else if (s.target === "legs") { legs *= len; thick.legs *= th; }
      else if (s.target === "head") head *= len;
      else if (s.target === "neck") { neck *= len; thick.neck *= th; }
    } else if (s.op === "addLimb" && s.limb === "leg") extraLegs += s.count;
    else if (s.op === "addLimb" && s.limb === "arm") extraArms += s.count;
  }
  const limbK = look.limbLen / 100;
  // tư thế cầm vũ khí: đặt lại khuỷu + bàn tay theo vai (chỉ dáng có tay rảnh)
  const hasArms = !plan.armsAreLegs && !plan.noArms;
  const rest = action === "rest" && hasArms ? v.pose.rest : undefined;
  const grip = !hasArms ? undefined : rest ? (rest.grip === "none" ? undefined : rest.grip) : v.pose.grip;
  if (grip) {
    const g = GRIP_POSE[grip];
    j.elbowL = [j.shoulderL[0] + g.L[0][0], j.shoulderL[1] + g.L[0][1]];
    j.handL = [j.shoulderL[0] + g.L[1][0], j.shoulderL[1] + g.L[1][1]];
    if (g.R) {
      j.elbowR = [j.shoulderR[0] + g.R[0][0], j.shoulderR[1] + g.R[0][1]];
      j.handR = [j.shoulderR[0] + g.R[1][0], j.shoulderR[1] + g.R[1][1]];
    }
  }
  if(!grip&&(v.pose.armsSpread??0)!==0){for(const side of ["L","R"]as const)for(const joint of [`elbow${side}`,`hand${side}`]as Joint[])j[joint]=rot(j[joint],j[`shoulder${side}`],(v.pose.armsSpread??0)*(side==="L"?-1:1));}
  if(v.asymmetricArms){for(const side of ["L","R"]as const)for(const joint of [`elbow${side}`,`hand${side}`]as Joint[])j[joint]=scaleFrom(j[joint],j[`shoulder${side}`],side==="L"?1.25:.75);}
  if(v.pose.posture==="oneLeg"&&!plan.noLegs){j.kneeL=[j.hipL[0]+12,j.hipL[1]+12];j.footL=[j.hipL[0]+2,j.hipL[1]+18];}
  for (const [b, ids] of [["shoulderL", ["elbowL", "handL"]], ["shoulderR", ["elbowR", "handR"]]] as const)
    for (const id of ids) j[id] = scaleFrom(j[id], j[b], arms * (plan.armsAreLegs ? 1 : limbK));
  for (const [b, ids] of [["hipL", ["kneeL", "footL"]], ["hipR", ["kneeR", "footR"]]] as const)
    for (const id of ids) j[id] = scaleFrom(j[id], j[b], legs * limbK);
  if (body !== 1) for (const id of UPPER) j[id] = scaleFrom(j[id], j.pelvis, body);
  if (neck !== 1) { // kéo dài đoạn ngực→cổ, đầu đi theo
    const nn = scaleFrom(j.neck, j.chest, neck), dx = nn[0] - j.neck[0], dy = nn[1] - j.neck[1];
    for (const id of ["neck", "head", "eye", "mouth"] as Joint[]) j[id] = [j[id][0] + dx, j[id][1] + dy];
  }
  const insect: P[][] = (plan.legs ?? []).map((pts) => pts.map((p) => scaleFrom([p[0], p[1]] as P, [pts[0]![0], pts[0]![1]] as P, legs * limbK)));
  // Cánh nằm trên ngực giữa hai cặp chân trước. Mốc back của côn trùng nằm trên bụng sau.
  // Dùng gốc chân để cánh không trượt khi gene kéo dài thân hoặc chân.
  const jointRot: Partial<Record<Joint, number>> = {};
  if (!humanTorso && insect.length >= 2) {
    const [x1, y1] = insect[0]![0]!;
    const [x2, y2] = insect[1]![0]!;
    j.wingBase = [(x1 + x2) / 2, (y1 + y2) / 2 - 4];
    // Nâng mép cánh rộng để khi nhìn ngang vẫn thấy rõ khoảng trống phía trên bụng.
    jointRot.wingBase = v.wingKind === "bat" || v.wingKind === "dragon" ? 29 : 10;
  }
  let footY = 0;
  if (!plan.noLegs) {
    footY = Math.max(j.footL[1], j.footR[1], plan.armsAreLegs ? Math.max(j.handL[1], j.handR[1]) : -999);
    for (const k of Object.keys(j) as Joint[]) j[k] = [j[k][0], j[k][1] - footY];
  }
  const lean = look.backCurve + (v.pose.lean ?? 0) + (v.pose.posture === "hunched" ? 15 : 0) + (v.pose.posture === "proud" ? -6 : 0);
  if (plan.stance === "upright" || plan.stance === "centaur") {
    const pivot = plan.stance === "centaur" ? j.chest : j.pelvis;
    const ids = plan.stance === "centaur" ? UPPER.filter((x) => x !== "chest") : UPPER;
    for (const id of ids) j[id] = rot(j[id], pivot, lean * 0.6);
    for (const id of ["neck", "head", "eye", "mouth"] as Joint[]) j[id] = rot(j[id], j.chest, lean * 0.4);
    for (const id of ids) jointRot[id] = lean * 0.6;
    for (const id of ["neck", "head", "eye", "mouth"] as Joint[]) jointRot[id] = lean;
  }
  const legsOut = insect.map((pts) => pts.map((p) => [p[0], p[1] - footY] as P));
  const extraLegHips: P[] = plan.extraLegHips.map((h) => [h[0], h[1] - footY] as P);
  for (let i = 0; i < extraLegs; i++) extraLegHips.push([j.pelvis[0] + (plan.stance === "upright" ? 2 : 8 + 6 * i), j.pelvis[1]]);

  const lineBase = v.style.line?.startsWith("#") ? v.style.line : baseLine;
  const line = shadeHex(lineBase, look.shade);
  const lum = luminance(line);
  const colors: Colors = {
    line,
    dark: shadeHex(line, -35),
    light: shadeHex(line, 35),
    outline: lum < 0.25 ? "#000000" : shadeHex(line, -65),
    fill: v.style.fill?.startsWith("#") ? v.style.fill : "none",
    accent: v.style.accent?.startsWith("#") ? v.style.accent : shadeHex(line, 30),
    eye: v.face.eyeColor?.startsWith("#") ? v.face.eyeColor : v.style.eye?.startsWith("#") ? v.style.eye : "#1b1b1b",
    skin: lum < 0.25 ? shadeHex(line, 18) : shadeHex(line, 55),
  };
  const color = (c: ColorRef | undefined, def: string) =>
    !c ? def : c === "line" ? colors.line : c === "fill" ? colors.fill : c === "accent" ? colors.accent : c === "eye" ? colors.eye : c === "none" ? "none" : c;
  return {
    spine:plan.spine?.map(([x,y])=>[x*all,(y-footY)*all]),upper:plan.upper?[plan.upper[0]*all,(plan.upper[1]-footY)*all]:undefined,
    j:Object.fromEntries(Object.entries(j).map(([k,p])=>[k,[p[0]*all,p[1]*all]]))as Record<Joint,P>, headR: BASE_HEAD_RADIUS * head * (plan.headScale ?? 1) * (look.headSize / 100)*all, lean, legs: legsOut.map((l)=>l.map(([x,y])=>[x*all,y*all])), jointRot,
    width: BASE_LINE_WIDTH * ((v.style.width ?? 100) / 100)*all, scale: all, thick, extraLegHips:extraLegHips.map(([x,y])=>[x*all,y*all]), extraArms, colors, color,
    weapon: { code: v.pose.weapon, turn: rest?.turn ?? 0, plant: !!rest?.plant },
  };
}

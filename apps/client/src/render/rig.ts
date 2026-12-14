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

const UPPER: Joint[] = ["chest", "neck", "head", "eye", "mouth", "back", "shoulderL", "elbowL", "handL", "shoulderR", "elbowR", "handR"];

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
  j: Record<Joint, P>;
  headR: number;
  lean: number;
  width: number; // độ dày nét chuẩn
  scale: number; // scale "all"
  extraLegHips: P[];
  extraArms: number;
  colors: Colors;
  color: (c: ColorRef | undefined, def: string) => string;
}

export function buildRig(v: ComposedVisual, baseLine: string): Rig {
  const plan = v.bodyPlan;
  const j = Object.fromEntries(Object.entries(plan.joints).map(([k, p]) => [k, [...p] as P])) as Record<Joint, P>;
  const look = v.look;
  let all = 1, body = 1, arms = 1, legs = 1, head = 1, neck = 1, extraLegs = 0, extraArms = 0;
  for (const s of v.skeleton) {
    if (s.op === "scale") {
      const k = ((s.y ?? s.x ?? 100) as number) / 100;
      if (s.target === "all") all *= k;
      else if (s.target === "body") body *= k;
      else if (s.target === "arms") arms *= k;
      else if (s.target === "legs") legs *= k;
      else if (s.target === "head") head *= k;
      else if (s.target === "neck") neck *= k;
    } else if (s.op === "addLimb" && s.limb === "leg") extraLegs += s.count;
    else if (s.op === "addLimb" && s.limb === "arm") extraArms += s.count;
  }
  const limbK = look.limbLen / 100;
  for (const [b, ids] of [["shoulderL", ["elbowL", "handL"]], ["shoulderR", ["elbowR", "handR"]]] as const)
    for (const id of ids) j[id] = scaleFrom(j[id], j[b], arms * (plan.armsAreLegs ? 1 : limbK));
  for (const [b, ids] of [["hipL", ["kneeL", "footL"]], ["hipR", ["kneeR", "footR"]]] as const)
    for (const id of ids) j[id] = scaleFrom(j[id], j[b], legs * limbK);
  if (body !== 1) for (const id of UPPER) j[id] = scaleFrom(j[id], j.pelvis, body);
  if (neck !== 1) for (const id of ["head", "eye", "mouth"] as Joint[]) j[id] = scaleFrom(j[id], j.neck, neck);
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
  }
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
    j, headR: BASE_HEAD_RADIUS * head * (look.headSize / 100), lean,
    width: BASE_LINE_WIDTH * ((v.style.width ?? 100) / 100), scale: all, extraLegHips, extraArms, colors, color,
  };
}

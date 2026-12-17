import type { ComposedVisual } from "@gameque/shared";
import { shadeHex, type P, type Rig } from "./rig.js";

/** Hai mép của một khối cong liên tục, tránh các viên que chồng lên nhau ở khớp thân. */
export function bodyContour(points: P[], widths: number[]): string {
  if (points.length < 2) return "";
  const side = (sign: number): P[] => points.map((p, i) => {
    const a = points[Math.max(0, i - 1)]!, b = points[Math.min(points.length - 1, i + 1)]!;
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy) || 1;
    return [p[0] - dy / length * widths[i]! * .5 * sign, p[1] + dx / length * widths[i]! * .5 * sign];
  });
  const ring = [...side(1), ...side(-1).reverse()];
  const point = (p: P) => p.map((n) => n.toFixed(2)).join(",");
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return `M${point(mid(ring.at(-1)!, ring[0]!))} ` + ring.map((p, i) => `Q${point(p)} ${point(mid(p, ring[(i + 1) % ring.length]!))}`).join(" ") + " Z";
}

/** Tỉ lệ thân theo giải phẫu; bộ phận giáp/lông/vảy vẫn bọc đúng trên cùng khối. */
export function anatomicalWidths(v: ComposedVisual, r: Rig, points: P[], W: number): number[] {
  const plan = v.bodyPlan;
  const k = W * r.thick.body;
  if (plan.spineW) return plan.spineW.map((n) => n * k * 2.2);
  if (plan.stance === "slither") return points.map((_, i) => k * (.55 + 3.4 * i / (points.length - 1)));
  if (plan.stance === "quadruped") {
    const sizes = v.headKind === "dragon" ? [4.3, 5.8, 6.5] : v.headKind === "bird" ? [3.1, 6.4, 5.8] : [3.9, 5.7, 5.9];
    return points.map((_, i) => k * sizes[Math.min(i, 2)]!);
  }
  if (plan.stance === "centaur") return [k * 5.8, k * 6.3, k * 3.4];
  return points.map((_, i) => k * (i === 0 ? 2.5 : i === points.length - 1 ? 3.6 : 2.3));
}

/** Nét khối vừa đủ: bụng, bả vai và nếp da. */
export function bodyDetails(v: ComposedVisual, r: Rig): string {
  const p = v.bodyPlan, j = r.j, C = r.colors;
  const stroke = `fill="none" stroke="${shadeHex(C.line, -25)}" stroke-width=".7" stroke-linecap="round" opacity=".6"`;
  if (p.stance === "quadruped") {
    const a = j.pelvis, b = j.chest;
    return `<g data-body-volume="${v.headKind ?? "beast"}"><path d="M${a[0]},${a[1] + 3} Q${(a[0] + b[0]) / 2},${a[1] + 11} ${b[0] - 3},${b[1] + 5}" ${stroke}/><path d="M${b[0] - 5},${b[1] - 5} q-4,5 -1,12 M${a[0] + 2},${a[1] - 4} q5,4 2,10" ${stroke}/></g>`;
  }
  return "";
}

/** Vật liệu nằm trong đường bao; không nhân hàng trăm gai quanh từng đoạn xương. */
export function materialFacets(v: ComposedVisual, points: P[], widths: number[], r: Rig, id: string): string {
  const kind = v.materialKind;
  if (!kind) return "";
  const C = r.colors;
  const o: string[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!, b = points[i + 1]!, w = widths[i]!;
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const T = (x: number, t: number) => `${(a[0] + dx * t - dy / L * w * x).toFixed(2)},${(a[1] + dy * t + dx / L * w * x).toFixed(2)}`;
    const contour = `M${T(-.43, .03)} L${T(.2, .01)} L${T(.48, .18)} L${T(.36, .86)} L${T(.07, 1)} L${T(-.34, .87)} Z`;
    if (kind === "wood") {
      o.push(`<path d="M${T(-.2, .08)} Q${T(.1, .3)} ${T(-.12, .6)} T${T(-.1, .95)} M${T(.2, .16)} Q${T(.06, .45)} ${T(.23, .8)}" fill="none" stroke="${C.dark}" stroke-width=".65" opacity=".8"/>`);
    } else {
      o.push(`<path d="${contour}" fill="url(#${id}-lim)" stroke="${C.outline}" stroke-width=".65" stroke-linejoin="round"/>`);
      o.push(`<path d="M${T(-.43, .03)} L${T(-.04, .27)} L${T(-.1, .86)} L${T(-.34, .87)} Z" fill="${C.light}" opacity=".5"/>`);
      o.push(`<path d="M${T(.48, .18)} L${T(.04, .38)} L${T(.07, 1)} L${T(.36, .86)} Z" fill="${C.dark}" opacity=".55"/>`);
      o.push(`<path d="M${T(-.4, .04)} L${T(-.04, .27)} L${T(.46, .18)} M${T(-.04, .27)} L${T(.07, .96)}" fill="none" stroke="${kind === "crystal" ? "#e0efdf" : C.outline}" stroke-width=".45" opacity=".7"/>`);
    }
  }
  return `<g data-material="${kind}">${o.join("")}</g>`;
}

/** Sọ và thân chung vật liệu; mắt được khắc vào khối, không dán mặt người lên trên. */
export function materialHead(v: ComposedVisual, r: Rig, radius: number, id: string): string {
  const kind = v.materialKind!, C = r.colors, h = r.j.head;
  const d = kind === "crystal" ? "M-8,7 L-10,-2 L-6,-11 L3,-12 L10,-5 L12,4 L6,10 L-3,11 Z"
    : kind === "wood" ? "M-8,8 Q-12,0 -8,-8 L-11,-17 L-6,-14 L-3,-9 L2,-11 L7,-16 L8,-9 Q12,-3 10,6 L5,11 L-3,10 Z"
    : "M-8,7 L-10,-4 L-6,-10 L5,-10 L10,-4 L11,6 L5,10 L-3,11 Z";
  const eyes = kind === "crystal" ? "#eefbd8" : kind === "wood" ? "#d8c076" : "#b4c7a4";
  return `<g data-material-head="${kind}" transform="translate(${h[0]},${h[1]}) scale(${radius / 10})"><path d="${d}" fill="url(#${id}-lim)" stroke="${C.outline}" stroke-width="1" stroke-linejoin="round"/><path d="M-6,-9 L-2,-1 L-3,9 M-2,-1 L8,-5 M-2,-1 L9,6" stroke="${C.dark}" stroke-width=".7" fill="none"/><path d="M-7,-7 L-3,-1 L-5,7 L-8,4 L-8,-4 Z" fill="${C.light}" opacity=".4"/><path d="M2,-2 l5,-1 l-1,2 l-4,1 Z" fill="${eyes}" stroke="${C.outline}" stroke-width=".5"/><path d="M2,5 l5,-.5" fill="none" stroke="${C.outline}" stroke-width=".7"/></g>`;
}

/** Đuôi dồn cơ ở gốc hông, thuôn đến chóp; không gắn thành một sợi dây. */
export function anatomicalTail(v: ComposedVisual, r: Rig, id: string): string {
  const a = r.j.tailBase, dragon = v.headKind === "dragon", C = r.colors;
  const d = dragon ? "M3,-3 Q-7,-6 -17,1 Q-30,11 -44,1 Q-39,14 -25,12 Q-14,11 -6,5 L3,4 Z" : "M2,-2 Q-9,-3 -18,4 Q-29,10 -34,4 Q-31,14 -20,10 Q-10,5 2,3 Z";
  return `<g data-anatomical-tail="${dragon ? "dragon" : "beast"}" transform="translate(${a[0]},${a[1]}) scale(${r.scale})"><path d="${d}" fill="url(#${id}-lim)" stroke="${C.outline}" stroke-width=".8"/><path d="M-2,-1 Q-16,1 -23,7" stroke="${C.light}" stroke-width=".7" fill="none" opacity=".7"/></g>`;
}

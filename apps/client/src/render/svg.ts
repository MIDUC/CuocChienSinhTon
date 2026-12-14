/**
 * Vẽ người que ra chuỗi SVG từ ComposedVisual (bộ xương theo dáng + nét dáng + hình gene).
 * Dùng để xem trước/kiểm tra hình gene; bộ vẽ PixiJS trên client sẽ theo cùng quy tắc.
 * Đây là phần hiển thị nên được dùng sin/cos.
 */
import {
  BASE_HEAD_RADIUS, BASE_LINE_WIDTH, type ColorRef, type ComposedVisual, type Joint, type Part, type Shape,
} from "@gameque/shared";

type P = [number, number];
const rot = ([x, y]: P, [cx, cy]: P, deg: number): P => {
  const a = (deg * Math.PI) / 180;
  const dx = x - cx, dy = y - cy;
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
};
const scaleFrom = ([x, y]: P, [cx, cy]: P, k: number): P => [cx + (x - cx) * k, cy + (y - cy) * k];

function shadeHex(hex: string, pct: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
    Math.round(pct >= 0 ? c + (255 - c) * (pct / 100) : c * (1 + pct / 100)),
  );
  return "#" + ch.map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, "0")).join("");
}

const UPPER: Joint[] = ["chest", "neck", "head", "eye", "mouth", "shoulderL", "elbowL", "handL", "shoulderR", "elbowR", "handR"];
const ARM_L: Joint[] = ["elbowL", "handL"], ARM_R: Joint[] = ["elbowR", "handR"];
const LEG_L: Joint[] = ["kneeL", "footL"], LEG_R: Joint[] = ["kneeR", "footR"];

export interface SvgOptions {
  palette: { line: string };
  size?: number; // px chiều cao khung
  label?: string;
}

export function stickmanSvg(v: ComposedVisual, opt: SvgOptions): string {
  const plan = v.bodyPlan;
  const j = Object.fromEntries(Object.entries(plan.joints).map(([k, p]) => [k, [...p] as P])) as Record<Joint, P>;
  const look = v.look;

  // --- bộ xương: scale theo gene ---
  let all = 1, body = 1, arms = 1, legs = 1, head = 1, neck = 1;
  let extraLegs = 0, extraArms = 0;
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
  for (const [base, ids] of [["shoulderL", ARM_L], ["shoulderR", ARM_R]] as const)
    for (const id of ids) j[id] = scaleFrom(j[id], j[base], arms * (plan.armsAreLegs ? 1 : limbK));
  for (const [base, ids] of [["hipL", LEG_L], ["hipR", LEG_R]] as const) for (const id of ids) j[id] = scaleFrom(j[id], j[base], legs * limbK);
  if (body !== 1) for (const id of UPPER) j[id] = scaleFrom(j[id], j.pelvis, body);
  if (neck !== 1) for (const id of ["head", "eye", "mouth"] as Joint[]) j[id] = scaleFrom(j[id], j.neck, neck);
  // chân dài/ngắn thì nâng/hạ cả thân cho chân chạm đất
  const footY = Math.max(j.footL[1], j.footR[1], plan.armsAreLegs ? Math.max(j.handL[1], j.handR[1]) : -999);
  if (!plan.noLegs && footY !== 0) for (const k of Object.keys(j) as Joint[]) j[k] = [j[k][0], j[k][1] - footY];

  // --- cong lưng: xoay thân trên về trước quanh hông (dáng đứng thẳng và nhân mã) ---
  const lean = look.backCurve + (v.pose.lean ?? 0) + (v.pose.posture === "hunched" ? 15 : 0) + (v.pose.posture === "proud" ? -6 : 0);
  if (plan.stance === "upright" || plan.stance === "centaur") {
    const pivot = plan.stance === "centaur" ? j.chest : j.pelvis;
    const ids = plan.stance === "centaur" ? UPPER.filter((x) => x !== "chest") : UPPER;
    for (const id of ids) j[id] = rot(j[id], pivot, lean * 0.6);
    // phần trên ngực cong thêm (lưng cong chứ không gãy)
    for (const id of ["neck", "head", "eye", "mouth"] as Joint[]) j[id] = rot(j[id], j.chest, lean * 0.4);
  }
  const headR = BASE_HEAD_RADIUS * head * (look.headSize / 100);

  // --- màu ---
  const lineBase = v.style.line && v.style.line.startsWith("#") ? v.style.line : opt.palette.line;
  const line = shadeHex(lineBase, look.shade);
  const fill = v.style.fill && v.style.fill.startsWith("#") ? v.style.fill : "none";
  const accent = v.style.accent && v.style.accent.startsWith("#") ? v.style.accent : shadeHex(line, 30);
  const dark = (lineBase.match(/[0-9a-f]{2}/gi) ?? []).reduce((s, h) => s + parseInt(h, 16), 0) < 300;
  const eye = v.style.eye && v.style.eye.startsWith("#") ? v.style.eye : dark ? "#ffffff" : "#111111";
  const color = (c: ColorRef | undefined, def: string) =>
    !c ? def : c === "line" ? line : c === "fill" ? fill : c === "accent" ? accent : c === "eye" ? eye : c === "none" ? "none" : c;
  const W = BASE_LINE_WIDTH * ((v.style.width ?? 100) / 100);
  const alpha = (v.style.alpha ?? 100) / 100;

  const out: string[] = [];
  const seg = (a: P, b: P, c = line, w = W, op = 1) =>
    out.push(`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`);
  const poly = (pts: P[], c = line, w = W) =>
    out.push(`<polyline points="${pts.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);

  const layer = (name: Part["layer"]) => {
    for (const p of v.parts.filter((x) => x.layer === name || (x.pair && name === "farLimb" && x.layer !== "fx"))) {
      const sides: { flip: boolean; at: P; op: number }[] = [];
      const near = p.layer === name;
      if (near) sides.push({ flip: false, at: j[p.anchor], op: 1 });
      if (p.pair && name === "farLimb") {
        const twin = (p.anchor.endsWith("L") ? p.anchor.slice(0, -1) + "R" : p.anchor) as Joint;
        sides.push({ flip: false, at: [j[twin][0] - 4, j[twin][1] - 1], op: 0.55 });
      }
      for (const s of sides) drawPart(p, s.at, s.op);
    }
  };
  const drawPart = (p: Part, at: P, op: number) => {
    const k = all;
    const st = color(p.stroke, line), fl = color(p.fill, "none");
    const w = W * ((p.width ?? 100) / 100);
    const a = ((p.alpha ?? 100) / 100) * op;
    const T = (x: number, y: number) => `${(at[0] + x * k).toFixed(1)},${(at[1] + y * k).toFixed(1)}`;
    for (const s of p.shapes as Shape[]) {
      const attr = `stroke="${st}" stroke-width="${w}" fill="${fl}" opacity="${a}" stroke-linejoin="round" stroke-linecap="round"`;
      if (s.t === "line") out.push(`<line x1="${T(s.p[0], s.p[1]).split(",")[0]}" y1="${T(s.p[0], s.p[1]).split(",")[1]}" x2="${T(s.p[2], s.p[3]).split(",")[0]}" y2="${T(s.p[2], s.p[3]).split(",")[1]}" ${attr}/>`);
      else if (s.t === "poly") {
        const pts = [] as string[];
        for (let i = 0; i < s.p.length; i += 2) pts.push(T(s.p[i]!, s.p[i + 1]!));
        out.push(`<${s.closed ? "polygon" : "polyline"} points="${pts.join(" ")}" ${attr}/>`);
      } else if (s.t === "curve") out.push(`<path d="M${T(s.p[0], s.p[1])} Q${T(s.p[2], s.p[3])} ${T(s.p[4], s.p[5])}" ${attr.replace(`fill="${fl}"`, 'fill="none"')}/>`);
      else if (s.t === "circle") out.push(`<circle cx="${T(...s.c).split(",")[0]}" cy="${T(...s.c).split(",")[1]}" r="${s.r * k}" ${attr}/>`);
      else if (s.t === "ellipse") out.push(`<ellipse cx="${T(...s.c).split(",")[0]}" cy="${T(...s.c).split(",")[1]}" rx="${s.rx * k}" ry="${s.ry * k}" ${attr}/>`);
      else if (s.t === "arc") {
        const r = s.r * k, a0 = (s.a0 * Math.PI) / 180, a1 = (s.a1 * Math.PI) / 180;
        const [cx, cy] = [at[0] + s.c[0] * k, at[1] + s.c[1] * k];
        out.push(`<path d="M${(cx + r * Math.cos(a0)).toFixed(1)},${(cy + r * Math.sin(a0)).toFixed(1)} A${r},${r} 0 ${Math.abs(s.a1 - s.a0) > 180 ? 1 : 0} 1 ${(cx + r * Math.cos(a1)).toFixed(1)},${(cy + r * Math.sin(a1)).toFixed(1)}" ${attr.replace(`fill="${fl}"`, 'fill="none"')}/>`);
      }
    }
  };

  // bóng
  out.push(`<ellipse cx="0" cy="1" rx="${plan.stance === "upright" ? 14 : 26}" ry="2.5" fill="#000" opacity="0.15"/>`);
  for (const f of v.fx) if (f.kind === "aura" || f.kind === "glow")
    out.push(`<circle cx="${(f.at === "all" ? j.chest : j[f.at])[0]}" cy="${(f.at === "all" ? j.chest : j[f.at])[1]}" r="${f.size}" fill="${color(f.color, accent)}" opacity="0.25"/>`);
  layer("back");
  // tay chân phía xa
  const farOp = 0.6;
  const legs4 = !plan.noLegs;
  if (legs4) poly([j.hipR, j.kneeR, j.footR], line, W), out[out.length - 1] = out[out.length - 1]!.replace("/>", ` opacity="${farOp}"/>`);
  poly([j.shoulderR, j.elbowR, j.handR], line, W), out[out.length - 1] = out[out.length - 1]!.replace("/>", ` opacity="${farOp}"/>`);
  layer("farLimb");
  // chân thêm (theo dáng + gene số chân)
  const hips: P[] = plan.extraLegHips.map((h) => [h[0], h[1] - (plan.noLegs ? 0 : footY)] as P);
  for (let i = 0; i < extraLegs; i++) hips.push([j.pelvis[0] + (plan.stance === "upright" ? 0 : 8 + 6 * i), j.pelvis[1]]);
  if (!plan.noLegs) for (const h of hips) {
    const dx = j.footL[0] - j.hipL[0], dy = j.footL[1] - j.hipL[1];
    poly([h, [h[0] + dx * 0.4 - (plan.stance === "multiLeg" ? 6 : 0), h[1] + dy * 0.5 - (plan.stance === "multiLeg" ? 8 : 0)], [h[0] + dx, h[1] + dy]]);
    poly([[h[0] - 2, h[1]], [h[0] - 2 + dx * 0.2, h[1] + dy * 0.5], [h[0] - 4 + dx * 0.6, h[1] + dy]], line, W);
    out[out.length - 1] = out[out.length - 1]!.replace("/>", ` opacity="${farOp}"/>`);
  }
  // thân
  if (plan.spine) {
    const sp = plan.spine.map((p) => [p[0], p[1] - (plan.noLegs ? 0 : footY)] as P);
    if (plan.stance === "centaur") sp[sp.length - 1] = j.chest;
    if (plan.stance === "slither") sp[sp.length - 1] = j.chest;
    poly(sp, line, W * (plan.stance === "slither" ? 1.6 : plan.stance === "upright" ? 1 : 1.3));
    if (plan.stance === "multiLeg") for (const p of sp.slice(0, -1)) out.push(`<circle cx="${(p[0] + 8).toFixed(1)}" cy="${p[1].toFixed(1)}" r="5" fill="${fill === "none" ? "none" : fill}" stroke="${line}" stroke-width="${W * 0.8}"/>`);
  } else {
    // lưng cong: đường cong hông → ngực
    const mid: P = [(j.pelvis[0] + j.chest[0]) / 2 - lean * 0.12, (j.pelvis[1] + j.chest[1]) / 2];
    out.push(`<path d="M${j.pelvis.join(",")} Q${mid.join(",")} ${j.chest.join(",")}" fill="none" stroke="${line}" stroke-width="${W}" stroke-linecap="round"/>`);
  }
  if (v.style.pattern) {
    const a = j.pelvis, b = j.chest;
    for (let i = 1; i <= 3; i++) {
      const p: P = [a[0] + ((b[0] - a[0]) * i) / 4, a[1] + ((b[1] - a[1]) * i) / 4];
      if (v.style.pattern === "spots") out.push(`<circle cx="${p[0] + 3}" cy="${p[1]}" r="1.6" fill="${accent}"/>`);
      else out.push(`<line x1="${p[0] - 4}" y1="${p[1] - 1}" x2="${p[0] + 4}" y2="${p[1] + 1}" stroke="${accent}" stroke-width="1.5"/>`);
    }
  }
  seg(j.chest, j.neck);
  layer("body");
  // tay chân phía gần
  if (legs4) poly([j.hipL, j.kneeL, j.footL]);
  poly([j.shoulderL, j.elbowL, j.handL]);
  for (let i = 0; i < extraArms; i++) poly([j.shoulderL, [j.elbowL[0] + 3, j.elbowL[1] + 4 + i * 3], [j.handL[0] + 5, j.handL[1] + 2 + i * 3]]);
  layer("nearLimb");
  // đầu
  out.push(`<circle cx="${j.head[0].toFixed(1)}" cy="${j.head[1].toFixed(1)}" r="${headR.toFixed(1)}" fill="${fill === "none" ? "#fffdf6" : fill}" stroke="${line}" stroke-width="${W}"/>`);
  const ex = j.head[0] + headR * 0.45, ey = j.head[1] - headR * 0.15;
  out.push(`<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${(1.6 * (look.headSize / 100)).toFixed(1)}" fill="${eye === "#ffffff" ? "#111" : eye}"/>`);
  layer("head");
  layer("front");
  for (const f of v.fx) if (f.kind === "fire") {
    for (const p of [j.head, j.chest, j.pelvis, j.handL]) out.push(`<path d="M${p[0] - 3},${p[1]} Q${p[0]},${p[1] - f.size} ${p[0] + 3},${p[1]}" fill="${color(f.color, "#ff7a00")}" opacity="0.7"/>`);
  }
  layer("fx");

  const glow = v.style.glow ? `<filter id="g"><feGaussianBlur stdDeviation="${v.style.glow.size / 3}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` : "";
  const rainbow = v.style.rainbow ? `<linearGradient id="rb" x1="0" x2="1"><stop offset="0" stop-color="#ff4f4f"/><stop offset=".33" stop-color="#ffd84f"/><stop offset=".66" stop-color="#4fd1ff"/><stop offset="1" stop-color="#b44fff"/></linearGradient>` : "";
  let body2 = out.join("\n");
  if (v.style.rainbow) body2 = body2.replaceAll(`stroke="${line}"`, 'stroke="url(#rb)"');
  const size = opt.size ?? 200;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -128 120 138" width="${size * 0.9}" height="${size}">
<defs>${glow}${rainbow}</defs>
<g opacity="${alpha}" ${glow ? 'filter="url(#g)"' : ""} transform="scale(${all}) translate(0,${(1 - all) * 0})">${body2}</g>
${opt.label ? `<text x="0" y="8" font-size="6" text-anchor="middle" font-family="sans-serif" fill="#444">${opt.label}</text>` : ""}
</svg>`;
}

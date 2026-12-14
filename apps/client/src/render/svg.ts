/**
 * Vẽ người que ra SVG từ ComposedVisual. Ba phong cách để so sánh:
 *  - "muc":  nét mực thuôn (dày ở khớp gốc, mảnh ở đầu chi), viền tối, khớp tròn, mặt có biểu cảm
 *  - "day":  người que đầy đặn: tay chân là khối bo tròn có viền, đổ bóng 2 tông (cel shading)
 *  - "neon": nét phát sáng trên nền tối
 * Dùng để xem trước hình gene; bộ vẽ PixiJS sẽ vẽ theo cùng cách rồi lưu thành texture cho từng cá thể.
 * Đây là phần hiển thị nên được dùng sin/cos.
 */
import type { ComposedVisual, Joint, Part, Shape } from "@gameque/shared";
import { buildRig, shadeHex, type P, type Rig } from "./rig.js";
import { coverHead, coverSegment, coversFor, type Region } from "./cover.js";

export type ArtStyle = "muc" | "day" | "neon";

export interface SvgOptions {
  palette: { line: string };
  size?: number;
  label?: string;
  style?: ArtStyle;
  ground?: boolean;
  id?: string; // tiền tố id cho defs (nhiều SVG trên một trang)
}

const f1 = (n: number) => n.toFixed(1);
const pt = (p: P) => `${f1(p[0])},${f1(p[1])}`;

/** Đoạn thuôn a→b, độ rộng wa→wb, đầu tròn. */
function taper(a: P, b: P, wa: number, wb: number): string {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  const q = [
    [a[0] + (nx * wa) / 2, a[1] + (ny * wa) / 2], [b[0] + (nx * wb) / 2, b[1] + (ny * wb) / 2],
    [b[0] - (nx * wb) / 2, b[1] - (ny * wb) / 2], [a[0] - (nx * wa) / 2, a[1] - (ny * wa) / 2],
  ] as P[];
  return `M${pt(q[0]!)} L${pt(q[1]!)} A${f1(wb / 2)},${f1(wb / 2)} 0 0 0 ${pt(q[2]!)} L${pt(q[3]!)} A${f1(wa / 2)},${f1(wa / 2)} 0 0 0 ${pt(q[0]!)} Z`;
}

interface Limb { pts: P[]; w: number[]; far?: boolean; region?: Region; salt?: number }

export function stickmanSvg(v: ComposedVisual, opt: SvgOptions): string {
  const style = opt.style ?? "muc"; // kiểu A là mặc định
  const id = opt.id ?? "s";
  const r = buildRig(v, opt.palette.line);
  const { j, colors: C } = r;
  const plan = v.bodyPlan;
  const defs: string[] = [];
  const out: string[] = [];
  const bg: string[] = []; // nền: nằm ngoài nhóm nhân vật để không bị mờ/phát sáng theo
  const neon = style === "neon";

  // ---- độ dày theo phong cách ----
  const k = style === "day" ? 1.9 : style === "muc" ? 1.15 : 0.75;
  const W = r.width * k;
  const OUT = style === "day" ? 1.3 : style === "muc" ? 0.9 : 0;
  const farTint = (c: string) => (neon ? c : shadeHex(c, -28));

  // ---- gradient & filter ----
  defs.push(`<linearGradient id="${id}-lim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.light}"/><stop offset=".55" stop-color="${C.line}"/><stop offset="1" stop-color="${C.dark}"/></linearGradient>`);
  defs.push(`<radialGradient id="${id}-head" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${style === "day" ? shadeHex(C.line, 55) : C.skin}"/><stop offset=".7" stop-color="${style === "day" ? C.line : shadeHex(C.skin, -8)}"/><stop offset="1" stop-color="${style === "day" ? C.dark : shadeHex(C.skin, -20)}"/></radialGradient>`);
  defs.push(`<radialGradient id="${id}-shadow"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`);
  defs.push(`<filter id="${id}-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${neon ? 2.2 : (v.style.glow?.size ?? 4) / 2}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`);
  defs.push(`<filter id="${id}-blur" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.2"/></filter>`);
  defs.push(`<linearGradient id="${id}-acc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shadeHex(C.accent, 25)}"/><stop offset="1" stop-color="${shadeHex(C.accent, -25)}"/></linearGradient>`);

  // ---- nền ô isometric ----
  if (opt.ground) {
    defs.push(`<linearGradient id="${id}-grass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${neon ? "#1c2340" : "#a9cf72"}"/><stop offset="1" stop-color="${neon ? "#111628" : "#6f9e45"}"/></linearGradient>`);
    bg.push(`<path d="M0,-22 L56,6 L0,34 L-56,6 Z" transform="translate(0,-6)" fill="url(#${id}-grass)" stroke="${neon ? "#2c3a66" : "#5f8a3a"}" stroke-width="1"/>`);
    bg.push(`<path d="M-56,0 L0,28 L56,0 L56,6 L0,34 L-56,6 Z" fill="${neon ? "#0b0f1d" : "#7a5a3a"}" opacity=".9"/>`);
    if (!neon) for (const [x, y] of [[-30, -4], [22, 8], [-8, 14], [34, -6], [-40, 4]] as P[])
      bg.push(`<path d="M${x},${y} l1.5,-4 l1,4 l1.5,-3 l0.5,3" fill="none" stroke="#5e8f36" stroke-width=".8"/>`);
  }
  // ---- bóng đổ (nắng chiếu từ trên-trái) ----
  const wide = plan.stance === "upright" ? 13 : plan.stance === "slither" ? 30 : 24;
  out.push(`<ellipse cx="${4}" cy="1" rx="${wide * r.scale}" ry="${3.2 * r.scale}" fill="url(#${id}-shadow)"/>`);

  // ---- phần (bộ phận gene) ----
  const drawPart = (p: Part, at: P, far: boolean) => {
    const st = r.color(p.stroke, C.line), fl0 = r.color(p.fill, "none");
    const fl = fl0 === "none" ? "none" : fl0 === C.accent ? `url(#${id}-acc)` : fl0;
    const w = Math.max(1, W * 0.55 * ((p.width ?? 100) / 100));
    const a = ((p.alpha ?? 100) / 100) * (far ? 0.6 : 1);
    const T = (x: number, y: number): P => [at[0] + x * r.scale, at[1] + y * r.scale];
    for (const pass of neon ? ["c"] : ["o", "c"]) {
      const sw = pass === "o" ? w + OUT * 2 : w;
      const sc = pass === "o" ? C.outline : far ? farTint(st) : st;
      const f = pass === "o" ? (fl === "none" ? "none" : C.outline) : far && fl !== "none" ? farTint(fl0) : fl;
      const attr = `stroke="${sc}" stroke-width="${f1(sw)}" fill="${f}" opacity="${a}" stroke-linejoin="round" stroke-linecap="round"${neon ? ` filter="url(#${id}-glow)"` : ""}`;
      const nofill = attr.replace(/fill="[^"]*"/, 'fill="none"');
      for (const s of p.shapes as Shape[]) {
        if (s.t === "line") out.push(`<path d="M${pt(T(s.p[0], s.p[1]))} L${pt(T(s.p[2], s.p[3]))}" ${nofill}/>`);
        else if (s.t === "poly") {
          const pts: string[] = [];
          for (let i = 0; i < s.p.length; i += 2) pts.push(pt(T(s.p[i]!, s.p[i + 1]!)));
          out.push(`<${s.closed ? "polygon" : "polyline"} points="${pts.join(" ")}" ${s.closed ? attr : nofill}/>`);
        } else if (s.t === "curve") out.push(`<path d="M${pt(T(s.p[0], s.p[1]))} Q${pt(T(s.p[2], s.p[3]))} ${pt(T(s.p[4], s.p[5]))}" ${nofill.replace(`stroke-width="${f1(sw)}"`, `stroke-width="${f1(sw * 1.6)}"`)}/>`);
        else if (s.t === "circle") { const c = T(...s.c); out.push(`<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(s.r * r.scale)}" ${attr}/>`); }
        else if (s.t === "ellipse") { const c = T(...s.c); out.push(`<ellipse cx="${f1(c[0])}" cy="${f1(c[1])}" rx="${f1(s.rx * r.scale)}" ry="${f1(s.ry * r.scale)}" ${attr}/>`); }
        else if (s.t === "arc") {
          const c = T(...s.c), rr = s.r * r.scale, a0 = (s.a0 * Math.PI) / 180, a1 = (s.a1 * Math.PI) / 180;
          out.push(`<path d="M${f1(c[0] + rr * Math.cos(a0))},${f1(c[1] + rr * Math.sin(a0))} A${f1(rr)},${f1(rr)} 0 ${Math.abs(s.a1 - s.a0) > 180 ? 1 : 0} 1 ${f1(c[0] + rr * Math.cos(a1))},${f1(c[1] + rr * Math.sin(a1))}" ${nofill}/>`);
        }
      }
    }
  };
  const layer = (name: Part["layer"]) => {
    for (const p of v.parts) {
      if (p.layer === name) drawPart(p, j[p.anchor], false);
      if (p.pair && name === "farLimb" && p.layer !== "fx") {
        const twin = (p.anchor.endsWith("L") ? p.anchor.slice(0, -1) + "R" : p.anchor) as Joint;
        drawPart(p, [j[twin][0] - 4, j[twin][1] - 1.5], true);
      }
    }
  };

  // ---- chi ----
  const drawLimb = (l: Limb) => {
    const col = l.far ? farTint(C.line) : C.line;
    if (neon) {
      out.push(`<polyline points="${l.pts.map(pt).join(" ")}" fill="none" stroke="${col}" stroke-width="${f1(W)}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${id}-glow)" opacity="${l.far ? 0.6 : 1}"/>`);
      return;
    }
    const segs = l.pts.slice(1).map((b, i) => taper(l.pts[i]!, b, l.w[i]!, l.w[i + 1]!));
    // lớp phủ nằm dưới que: làm đổi đường viền (lông xù, gai, vảy…)
    const cov = l.region ? coversFor(v.covers, l.region) : [];
    const covPass = (under: boolean) => {
      const CC = l.far ? { ...C, line: farTint(C.line), accent: farTint(C.accent) } : C;
      cov.forEach((c, ci) => l.pts.slice(1).forEach((b, i) =>
        out.push(coverSegment(c, l.pts[i]!, b, l.w[i]!, l.w[i + 1]!, CC, under, (l.salt ?? 0) * 101 + i * 17 + ci * 7))));
    };
    covPass(true);
    // viền
    for (const d of segs) out.push(`<path d="${d}" fill="${C.outline}" stroke="${C.outline}" stroke-width="${f1(OUT * 2)}" stroke-linejoin="round"/>`);
    // màu
    const fill = style === "day" && !l.far ? `url(#${id}-lim)` : col;
    for (const d of segs) out.push(`<path d="${d}" fill="${fill}"/>`);
    // khớp tròn
    if (style === "day") for (let i = 1; i < l.pts.length - 1; i++) out.push(`<circle cx="${f1(l.pts[i]![0])}" cy="${f1(l.pts[i]![1])}" r="${f1(l.w[i]! / 2)}" fill="${l.far ? col : C.line}"/>`);
    // ánh sáng: một nét sáng mảnh phía trên-trái
    if (!l.far) out.push(`<polyline points="${l.pts.map((p, i) => pt([p[0] - l.w[i]! * 0.2, p[1] - l.w[i]! * 0.2])).join(" ")}" fill="none" stroke="${C.light}" stroke-width="${f1(Math.min(1.1, Math.max(0.5, l.w[l.w.length - 1]! * 0.22)))}" stroke-linecap="round" opacity=".7"/>`);
    covPass(false);
  };
  let salt = 1;
  const TA = r.thick.arms, TL = r.thick.legs;
  const arm = (s: Joint, e: Joint, h: Joint, far = false): Limb => ({ pts: [j[s], j[e], j[h]], w: [W * 1.05 * TA, W * 0.85 * TA, W * (plan.armsAreLegs ? 0.8 : 0.65) * Math.sqrt(TA)], far, region: "limbs", salt: salt++ });
  const leg = (h: P, kn: P, f: P, far = false): Limb => ({ pts: [h, kn, f], w: [W * 1.25 * TL, W * 0.95 * TL, W * 0.75 * Math.sqrt(TL)], far, region: "limbs", salt: salt++ });

  layer("back");
  // tay chân phía xa
  if (!plan.noLegs) drawLimb(leg(j.hipR, j.kneeR, j.footR, true));
  drawLimb(arm("shoulderR", "elbowR", "handR", true));
  layer("farLimb");
  // chân thêm
  if (!plan.noLegs) for (const h of r.extraLegHips) {
    const dx = j.footL[0] - j.hipL[0], dy = j.footL[1] - j.hipL[1];
    const bend = plan.stance === "multiLeg" ? -9 : 0;
    drawLimb(leg([h[0] - 2, h[1]], [h[0] - 2 + dx * 0.3 - 4, h[1] + dy * 0.5 + bend], [h[0] - 5 + dx * 0.6, h[1] + dy], true));
    drawLimb(leg(h, [h[0] + dx * 0.4 + (bend ? 5 : 0), h[1] + dy * 0.5 + bend], [h[0] + dx, h[1] + dy]));
  }
  // thân
  const spine: P[] = plan.spine
    ? plan.spine.map((p, i, a) => (i === a.length - 1 && (plan.stance === "centaur" || plan.stance === "slither") ? j.chest : [p[0], p[1] - (plan.noLegs ? 0 : j.footL[1] - plan.joints.footL[1] + 0)] as P))
    : [j.pelvis, [(j.pelvis[0] + j.chest[0]) / 2 - r.lean * 0.12, (j.pelvis[1] + j.chest[1]) / 2], j.chest];
  if (plan.spine && !plan.noLegs) {
    const dy = j.footL[1] - plan.joints.footL[1];
    for (let i = 0; i < spine.length; i++) if (!(i === spine.length - 1 && plan.stance === "centaur")) spine[i] = [plan.spine[i]![0], plan.spine[i]![1] + dy];
  }
  const torsoW = (style === "day" ? (plan.stance === "upright" ? W * 2.4 : W * 2.6) : W * (plan.stance === "upright" ? 1.35 : 1.7)) * r.thick.body;
  const tw = spine.map((_, i, a) =>
    plan.stance === "slither" ? torsoW * (0.45 + (0.75 * i) / (a.length - 1)) : plan.stance === "upright" ? torsoW * (0.95 + ((0.15 + Math.max(0, r.thick.body - 1) * 0.35) * i) / (a.length - 1)) : torsoW); // vạm vỡ: ngực nở hình chữ V
  drawLimb({ pts: spine, w: tw, region: "body", salt: salt++ });
  if (plan.stance === "multiLeg" && !neon) for (const p of spine.slice(0, -1)) out.push(`<path d="M${f1(p[0] + 7)},${f1(p[1] - torsoW / 2)} l0,${f1(torsoW)}" stroke="${C.dark}" stroke-width="1"/>`);
  if (plan.stance === "slither" && !neon) for (let i = 0; i < spine.length - 1; i++) {
    const a = spine[i]!, b = spine[i + 1]!;
    out.push(`<path d="M${f1((a[0] + b[0]) / 2)},${f1((a[1] + b[1]) / 2 - tw[i]! / 2.4)} q1.5,${f1(tw[i]! / 2.4)} 0,${f1(tw[i]! / 1.2)}" stroke="${C.dark}" stroke-width=".9" fill="none"/>`);
  }
  // hoa văn trên thân
  if (v.style.pattern && !neon) {
    for (let i = 0; i < spine.length - 1; i++) {
      const a = spine[i]!, b = spine[i + 1]!;
      for (let t = 0.2; t < 1; t += 0.3) {
        const p: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const w = tw[i]!;
        if (v.style.pattern === "spots") out.push(`<circle cx="${f1(p[0] + w * 0.15)}" cy="${f1(p[1])}" r="${f1(w * 0.16)}" fill="${C.dark}" opacity=".8"/>`);
        else if (v.style.pattern === "scales") out.push(`<path d="M${f1(p[0] - w * 0.3)},${f1(p[1])} q${f1(w * 0.3)},${f1(w * 0.3)} ${f1(w * 0.6)},0" stroke="${C.dark}" stroke-width=".8" fill="none"/>`);
        else out.push(`<path d="M${f1(p[0] - w * 0.45)},${f1(p[1] - w * 0.2)} L${f1(p[0] + w * 0.45)},${f1(p[1] + w * 0.15)}" stroke="${C.dark}" stroke-width="${f1(w * 0.18)}" stroke-linecap="round"/>`);
      }
    }
  }
  // cổ
  drawLimb({ pts: [j.chest, j.neck], w: [W * 1.1 * r.thick.neck, W * 0.9 * r.thick.neck], region: "neck", salt: salt++ });
  layer("body");
  // tay chân phía gần
  if (!plan.noLegs) drawLimb(leg(j.hipL, j.kneeL, j.footL));
  drawLimb(arm("shoulderL", "elbowL", "handL"));
  for (let i = 0; i < r.extraArms; i++) drawLimb({ pts: [j.shoulderL, [j.elbowL[0] + 3, j.elbowL[1] + 4 + i * 3], [j.handL[0] + 5, j.handL[1] + 2 + i * 3]], w: [W * TA, W * 0.8 * TA, W * 0.6], region: "limbs", salt: salt++ });
  // bàn tay/bàn chân tròn nhỏ (phong cách đầy đặn)
  if (style === "day") for (const p of [j.handL, ...(plan.noLegs ? [] : [j.footL])]) out.push(`<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(W * 0.55)}" fill="${C.line}" stroke="${C.outline}" stroke-width="${OUT}"/>`);
  layer("nearLimb");

  // ---- đầu + mặt ----
  const h = j.head, R = r.headR * (style === "day" ? 1.3 : style === "muc" ? 1.15 : 1);
  const headCov = neon ? [] : coversFor(v.covers, "head");
  headCov.forEach((c, ci) => out.push(coverHead(c, h, R, C, true, 900 + ci * 53)));
  if (neon) out.push(`<circle cx="${f1(h[0])}" cy="${f1(h[1])}" r="${f1(R)}" fill="#0d1020" stroke="${C.line}" stroke-width="${f1(W)}" filter="url(#${id}-glow)"/>`);
  else {
    out.push(`<circle cx="${f1(h[0])}" cy="${f1(h[1])}" r="${f1(R + OUT)}" fill="${C.outline}"/>`);
    out.push(`<circle cx="${f1(h[0])}" cy="${f1(h[1])}" r="${f1(R)}" fill="url(#${id}-head)"/>`);
    if (style === "muc") out.push(`<circle cx="${f1(h[0])}" cy="${f1(h[1])}" r="${f1(R - W * 0.35)}" fill="none" stroke="${C.line}" stroke-width="${f1(W * 0.7)}"/>`);
    out.push(`<ellipse cx="${f1(h[0] - R * 0.35)}" cy="${f1(h[1] - R * 0.45)}" rx="${f1(R * 0.28)}" ry="${f1(R * 0.16)}" fill="#fff" opacity=".45" transform="rotate(-30 ${f1(h[0] - R * 0.35)} ${f1(h[1] - R * 0.45)})"/>`);
  }
  headCov.forEach((c, ci) => out.push(coverHead(c, h, R, C, false, 900 + ci * 53)));
  out.push(face(v, h, R, r, neon, id));
  layer("head");
  layer("front");
  // ---- hiệu ứng ----
  for (const fx of v.fx) {
    const at = fx.at === "all" ? j.chest : j[fx.at];
    const col = r.color(fx.color, C.accent);
    if (fx.kind === "glow" || fx.kind === "aura") {
      defs.push(`<radialGradient id="${id}-aura"><stop offset="0" stop-color="${col}" stop-opacity=".55"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`);
      out.unshift(`<circle cx="${f1(at[0])}" cy="${f1(at[1])}" r="${f1(fx.size * 1.6)}" fill="url(#${id}-aura)"/>`);
    } else if (fx.kind === "fire") {
      defs.push(`<linearGradient id="${id}-fire" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3a0"/><stop offset=".4" stop-color="${col}"/><stop offset="1" stop-color="#ff2a00" stop-opacity="0"/></linearGradient>`);
      const pts: P[] = fx.at === "all" ? [j.head, j.chest, j.pelvis, j.handL, j.elbowL, j.kneeL, j.shoulderL] : [at];
      pts.forEach((p, i) => {
        const s = fx.size * (0.7 + ((i * 37) % 10) / 20);
        out.push(`<path d="M${f1(p[0] - s * 0.35)},${f1(p[1] + 2)} C${f1(p[0] - s * 0.4)},${f1(p[1] - s * 0.6)} ${f1(p[0] + (i % 2 ? 2 : -2))},${f1(p[1] - s * 0.7)} ${f1(p[0] + 1)},${f1(p[1] - s * 1.2)} C${f1(p[0] + s * 0.3)},${f1(p[1] - s * 0.6)} ${f1(p[0] + s * 0.45)},${f1(p[1] - s * 0.3)} ${f1(p[0] + s * 0.35)},${f1(p[1] + 2)} Z" fill="url(#${id}-fire)" opacity=".85" filter="url(#${id}-blur)"/>`);
      });
    } else if (fx.kind === "sparkle") {
      for (let i = 0; i < (fx.density ?? 4); i++) {
        const a = i * 2.4, d = fx.size * (0.6 + (i % 3) * 0.2);
        const p: P = [at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d];
        out.push(`<path d="M${f1(p[0])},${f1(p[1] - 2)} L${f1(p[0] + 0.6)},${f1(p[1])} L${f1(p[0])},${f1(p[1] + 2)} L${f1(p[0] - 0.6)},${f1(p[1])} Z" fill="${col}"/>`);
      }
    }
  }
  layer("fx");

  let body = out.join("\n");
  if (v.style.rainbow) {
    defs.push(`<linearGradient id="${id}-rb" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ff4f4f"/><stop offset=".3" stop-color="#ffd84f"/><stop offset=".6" stop-color="#4fd1ff"/><stop offset="1" stop-color="#b44fff"/></linearGradient>`);
    body = body.replaceAll(`fill="url(#${id}-lim)"`, `fill="url(#${id}-rb)"`).replaceAll(`fill="${C.line}"`, `fill="url(#${id}-rb)"`).replaceAll(`stroke="${C.line}"`, `stroke="url(#${id}-rb)"`);
  }
  const glow = v.style.glow && !neon ? ` filter="url(#${id}-glow)"` : "";
  const size = opt.size ?? 200;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${opt.ground ? "-52 -116 104 148" : "-60 -128 120 138"}" width="${f1(size * 0.86)}" height="${size}"${neon ? ' style="background:#0a0d1a"' : ""}>
<defs>${defs.join("")}</defs>
${bg.join("")}
<g opacity="${(v.style.alpha ?? 100) / 100}"${glow}>${body}</g>
${opt.label ? `<text x="0" y="${opt.ground ? 30 : 8}" font-size="5.5" text-anchor="middle" font-family="sans-serif" fill="${neon ? "#9aa" : "#444"}">${opt.label}</text>` : ""}
</svg>`;
}

/** Mặt: mắt (2 mắt góc 3/4), lông mày theo biểu cảm, miệng. */
function face(v: ComposedVisual, h: P, R: number, r: Rig, neon: boolean, id: string): string {
  const f = v.face;
  const mood = f.mood ?? "neutral";
  const eyes = f.eyes ?? "round";
  const mouth = f.mouth ?? (mood === "happy" ? "smile" : mood === "angry" ? "fangs" : mood === "sad" ? "frown" : mood === "fear" ? "open" : "line");
  const ink = neon ? r.colors.line : "#1b1b1b";
  const o: string[] = [];
  const E: [P, number][] = [[[h[0] + R * 0.18, h[1] - R * 0.08], 1], [[h[0] + R * 0.66, h[1] - R * 0.1], 0.72]]; // gần, xa (nhỏ hơn)
  for (const [[x, y], s] of E) {
    const er = R * 0.2 * s * (eyes === "big" ? 1.45 : 1);
    if (eyes === "none") continue;
    if (eyes === "dot") { o.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(er * 0.5)}" fill="${ink}"/>`); continue; }
    if (eyes === "squint" || (eyes === "wink" && s === 1) || mood === "sleepy") {
      o.push(`<path d="M${f1(x - er)},${f1(y)} q${f1(er)},${f1(mood === "sleepy" ? er * 0.6 : -er * 0.6)} ${f1(er * 2)},0" stroke="${ink}" stroke-width="${f1(R * 0.07)}" fill="none" stroke-linecap="round"/>`);
      continue;
    }
    if (eyes === "compound") {
      for (const [dx, dy] of [[0, 0], [0.6, 0], [0.3, 0.5], [0.3, -0.5]]) o.push(`<circle cx="${f1(x + dx! * er)}" cy="${f1(y + dy! * er)}" r="${f1(er * 0.42)}" fill="${shadeHex(r.colors.eye, 20)}" stroke="${ink}" stroke-width=".3"/>`);
      continue;
    }
    const white = eyes === "glow" ? r.colors.eye : "#ffffff";
    o.push(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(er * 0.85)}" ry="${f1(er * (mood === "angry" ? 0.75 : 1))}" fill="${white}" stroke="${ink}" stroke-width="${f1(R * 0.045)}"${eyes === "glow" ? ` filter="url(#${id}-glow)"` : ""}/>`);
    if (eyes === "slit") o.push(`<ellipse cx="${f1(x + er * 0.2)}" cy="${f1(y)}" rx="${f1(er * 0.16)}" ry="${f1(er * 0.8)}" fill="${ink}"/>`);
    else if (eyes !== "glow") {
      const pr = er * (mood === "fear" ? 0.32 : mood === "crazy" && s < 1 ? 0.25 : 0.5);
      const off = mood === "crazy" && s < 1 ? -er * 0.3 : er * 0.3;
      o.push(`<circle cx="${f1(x + off)}" cy="${f1(y + (mood === "sad" ? er * 0.2 : 0))}" r="${f1(pr)}" fill="${eyes === "round" || eyes === "big" ? r.colors.eye : ink}"/>`);
      o.push(`<circle cx="${f1(x + off + pr * 0.35)}" cy="${f1(y - pr * 0.4)}" r="${f1(pr * 0.35)}" fill="#fff"/>`);
    }
    // lông mày
    const bw = er * 1.1, by = y - er * 1.35;
    const tilt = mood === "angry" ? er * 0.55 : mood === "sad" || mood === "fear" ? -er * 0.5 : mood === "proud" ? er * 0.2 : 0;
    if (mood !== "neutral" && mood !== "calm" && mood !== "happy")
      o.push(`<path d="M${f1(x - bw * 0.8)},${f1(by - tilt * 0.5)} L${f1(x + bw * 0.8)},${f1(by + tilt * 0.5)}" stroke="${ink}" stroke-width="${f1(R * 0.08)}" stroke-linecap="round"/>`);
  }
  const m: P = [h[0] + R * 0.5, h[1] + R * 0.45];
  const mw = R * 0.32, sw = f1(R * 0.065);
  const ms = `stroke="${ink}" stroke-width="${sw}" fill="none" stroke-linecap="round"`;
  if (mouth === "line") o.push(`<path d="M${f1(m[0] - mw * 0.6)},${f1(m[1])} l${f1(mw * 1.2)},${f1(-mw * 0.1)}" ${ms}/>`);
  else if (mouth === "smile" || mouth === "grin") o.push(`<path d="M${f1(m[0] - mw)},${f1(m[1] - mw * 0.3)} q${f1(mw)},${f1(mw * (mouth === "grin" ? 1.1 : 0.8))} ${f1(mw * 2)},0" ${ms}${mouth === "grin" ? ` fill="#fff"` : ""}/>`);
  else if (mouth === "frown") o.push(`<path d="M${f1(m[0] - mw * 0.8)},${f1(m[1] + mw * 0.2)} q${f1(mw * 0.8)},${f1(-mw * 0.6)} ${f1(mw * 1.6)},0" ${ms}/>`);
  else if (mouth === "open") o.push(`<ellipse cx="${f1(m[0])}" cy="${f1(m[1])}" rx="${f1(mw * 0.45)}" ry="${f1(mw * 0.6)}" fill="#3a1010" stroke="${ink}" stroke-width="${sw}"/>`);
  else if (mouth === "fangs") {
    o.push(`<path d="M${f1(m[0] - mw)},${f1(m[1])} l${f1(mw * 2)},${f1(-mw * 0.1)}" ${ms}/>`);
    o.push(`<path d="M${f1(m[0] - mw * 0.5)},${f1(m[1])} l${f1(mw * 0.2)},${f1(mw * 0.6)} l${f1(mw * 0.2)},${f1(-mw * 0.62)} M${f1(m[0] + mw * 0.3)},${f1(m[1] - mw * 0.05)} l${f1(mw * 0.2)},${f1(mw * 0.6)} l${f1(mw * 0.2)},${f1(-mw * 0.62)}" fill="#fff" stroke="${ink}" stroke-width="${f1(R * 0.035)}"/>`);
  } else if (mouth === "beak") o.push(`<path d="M${f1(h[0] + R * 0.85)},${f1(h[1] + R * 0.05)} l${f1(R * 0.55)},${f1(R * 0.18)} l${f1(-R * 0.55)},${f1(R * 0.2)} Z" fill="#e8a33a" stroke="${ink}" stroke-width="${sw}"/>`);
  return o.join("");
}

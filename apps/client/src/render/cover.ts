/**
 * Lớp phủ (lông, vảy, gai, lông vũ, giáp, đá, pha lê, nhớt, khói…) vẽ dọc theo từng đoạn que,
 * làm thay đổi đường viền. Ngẫu nhiên giả xác định theo vị trí (không dùng Math.random) để mỗi lần vẽ giống nhau.
 */
import type { CoverOp } from "@gameque/shared";
import { shadeHex, type Colors, type P } from "./rig.js";

const f1 = (n: number) => n.toFixed(1);
const pt = (p: P) => `${f1(p[0])},${f1(p[1])}`;
/** Ngẫu nhiên giả 0..1 theo số nguyên. */
export function hrand(i: number, salt = 0): number {
  let h = (i * 374761393 + salt * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export type Region = "body" | "neck" | "limbs" | "head";
export function coversFor(covers: CoverOp[], region: Region): CoverOp[] {
  return covers.filter((c) => {
    const w = c.where ?? "all";
    return w === "all" || w === region || (w === "back" && (region === "body" || region === "neck"));
  });
}

/** Lớp phủ cho một đoạn a→b, độ rộng wa→wb. `under` = phần nằm dưới thân que (tạo viền), còn lại vẽ đè lên. */
export function coverSegment(c: CoverOp, a: P, b: P, wa: number, wb: number, C: Colors, under: boolean, salt: number, backOnly = false): string {
  const o: string[] = [];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const tx = dx / L, ty = dy / L;
  let nx = -ty, ny = tx;
  // mặt "lưng/trên": pháp tuyến hướng lên (y âm) hoặc ra sau (x âm)
  if (ny + nx * 0.5 > 0) { nx = -nx; ny = -ny; }
  const len = ((c.length ?? 5) / 5) * 1.8; // đủ dài để đổi hẳn đường viền
  const dens = (c.density ?? 5) / 5;
  const col = c.color && c.color.startsWith("#") ? c.color : c.color === "accent" ? C.accent : c.color === "fill" && C.fill !== "none" ? C.fill : C.line;
  const dark = shadeHex(col, -30), light = shadeHex(col, 30);
  const out = C.outline;
  const ow = 0.7;
  const step = Math.max(1.2, 3.2 / dens);
  const n = Math.max(2, Math.round(L / step));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const r1 = hrand(i, salt), r2 = hrand(i, salt + 7), r3 = hrand(i, salt + 13);
    const w = (wa + (wb - wa) * t) / 2;
    const cx = a[0] + dx * t, cy = a[1] + dy * t;
    for (const side of backOnly ? [1] : [1, -1]) {
      const sx = nx * side, sy = ny * side;
      const e: P = [cx + sx * w * 0.8, cy + sy * w * 0.8]; // điểm trên mép
      const back = side === 1;
      switch (c.kind) {
        case "fur": case "shaggy": case "mane": {
          // túm lông: giọt cong, gốc rộng, ngọn lệch ngẫu nhiên. Hai lớp (tối dài phía dưới, màu chính ngắn hơn) cho có khối.
          if (!under) {
            if (r3 < 0.3) o.push(`<path d="M${pt([cx + sx * w * 0.1, cy + sy * w * 0.1])} q${f1(sx * 1.2 - tx * 1.4)},${f1(sy * 1.2 - ty * 1.4)} ${f1(sx * 1.5 - tx * 2.6)},${f1(sy * 1.5 - ty * 2.6)}" stroke="${dark}" stroke-width=".5" fill="none" stroke-linecap="round"/>`);
            break;
          }
          const base = c.kind === "fur" ? 2.6 : c.kind === "mane" ? 5 : 4.2;
          const grav = c.kind === "shaggy" ? 0.75 : c.kind === "mane" ? 0.15 : 0.3;
          for (const [layer, k, fill] of [[0, 1, dark], [1, 0.7, r2 > 0.5 ? col : light]] as [number, number, string][]) {
            const l = base * len * k * (0.65 + r1 * 0.7);
            const jit = (hrand(i, salt + 29 + layer) - 0.5) * 0.9; // lệch góc
            let ux = sx * (1 - grav) - tx * 0.35 + tx * jit, uy = sy * (1 - grav) - ty * 0.35 + ty * jit + grav;
            const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
            const bw = Math.max(1.4, step * 0.85) * (layer ? 0.8 : 1);
            const b1: P = [e[0] + tx * bw, e[1] + ty * bw], b2: P = [e[0] - tx * bw, e[1] - ty * bw];
            const tip: P = [e[0] + ux * l, e[1] + uy * l];
            const curl = (r2 - 0.5) * l * 0.5; // ngọn cong
            const m1: P = [(b1[0] + tip[0]) / 2 - uy * curl + ux * l * 0.1, (b1[1] + tip[1]) / 2 + ux * curl + uy * l * 0.1];
            const m2: P = [(b2[0] + tip[0]) / 2 - uy * curl, (b2[1] + tip[1]) / 2 + ux * curl];
            o.push(`<path d="M${pt(b1)} Q${pt(m1)} ${pt(tip)} Q${pt(m2)} ${pt(b2)} Z" fill="${fill}" stroke="${layer ? "none" : out}" stroke-width="${ow}" stroke-linejoin="round"/>`);
          }
          break;
        }
        case "feathers": {
          if (!under || i % 2 !== (side === 1 ? 0 : 1)) break;
          const l = 4.2 * len * (0.8 + r1 * 0.4);
          const tip: P = [e[0] + sx * l * 0.55 - tx * l, e[1] + sy * l * 0.55 - ty * l + l * 0.2];
          o.push(`<path d="M${pt(e)} Q${pt([e[0] + sx * l * 0.7, e[1] + sy * l * 0.7])} ${pt(tip)} Q${pt([e[0] - tx * l * 0.6, e[1] - ty * l * 0.6])} ${pt(e)} Z" fill="${r2 > 0.4 ? light : col}" stroke="${out}" stroke-width="${ow}"/>`);
          o.push(`<path d="M${pt(e)} L${pt(tip)}" stroke="${dark}" stroke-width=".4"/>`);
          break;
        }
        case "scales": case "hide": {
          const rr = (c.kind === "scales" ? 1.3 : 1.8) * len;
          if (under && i % 1 === 0) o.push(`<circle cx="${f1(e[0] + sx * rr * 0.3)}" cy="${f1(e[1] + sy * rr * 0.3)}" r="${f1(rr)}" fill="${col}" stroke="${out}" stroke-width="${ow}"/>`);
          if (!under && back && i % 2 === 0) o.push(`<path d="M${pt([cx - tx * rr, cy - ty * rr])} q${f1(tx * rr + sx * rr)},${f1(ty * rr + sy * rr)} ${f1(tx * rr * 2)},${f1(ty * rr * 2)}" stroke="${dark}" stroke-width=".5" fill="none"/>`);
          break;
        }
        case "spikes": case "quills": case "crystal": {
          if (!under) break;
          if (c.kind !== "crystal" && !back) break;
          if ((c.kind === "spikes" && i % 2) || r3 > 0.85) break;
          const l = (c.kind === "quills" ? 6 : c.kind === "crystal" ? 3.5 : 4) * len * (0.7 + r1 * 0.6);
          const bw = c.kind === "quills" ? 0.5 : c.kind === "crystal" ? 1.4 : 1.6;
          const lean = c.kind === "quills" ? 0.8 : c.kind === "crystal" ? (r2 - 0.5) * 1.2 : 0.35;
          const tip: P = [e[0] + sx * l - tx * l * lean, e[1] + sy * l - ty * l * lean];
          const fill = c.kind === "crystal" ? shadeHex(c.color?.startsWith("#") ? c.color : "#9fe8ff", r2 * 20) : c.kind === "quills" ? "#f2ead8" : light;
          o.push(`<path d="M${pt([e[0] + tx * bw, e[1] + ty * bw])} L${pt(tip)} L${pt([e[0] - tx * bw, e[1] - ty * bw])} Z" fill="${fill}" stroke="${out}" stroke-width="${ow}" stroke-linejoin="round" opacity="${c.kind === "crystal" ? 0.9 : 1}"/>`);
          if (c.kind === "quills") o.push(`<path d="M${pt([e[0] + (tip[0] - e[0]) * 0.75, e[1] + (tip[1] - e[1]) * 0.75])} L${pt(tip)}" stroke="#2a2a2a" stroke-width=".8"/>`);
          break;
        }
        case "plates": case "metal": case "bark": case "rock": {
          if (!under) {
            if (c.kind === "metal" && back && i % 3 === 0) o.push(`<circle cx="${f1(e[0] - sx * 0.8)}" cy="${f1(e[1] - sy * 0.8)}" r=".5" fill="${light}"/>`);
            if (c.kind === "bark" && i % 2 === 0) o.push(`<path d="M${pt([cx + sx * w * 0.6, cy + sy * w * 0.6])} l${f1(tx * 2.5)},${f1(ty * 2.5)}" stroke="${dark}" stroke-width=".6"/>`);
            break;
          }
          if ((c.kind === "plates" && (!back || i % 2)) || (c.kind === "metal" && i % 2)) break;
          const th = (c.kind === "rock" ? 2.6 : c.kind === "metal" ? 1.3 : 1.6) * len * (0.8 + r1 * 0.5);
          const q = c.kind === "rock"
            ? [[e[0] + tx * 2.2, e[1] + ty * 2.2], [e[0] + sx * th + tx * r2 * 1.5, e[1] + sy * th + ty * r2 * 1.5], [e[0] + sx * th * 0.7 - tx * 2.2, e[1] + sy * th * 0.7 - ty * 2.2], [e[0] - tx * 2.2, e[1] - ty * 2.2]]
            : c.kind === "bark"
              ? [[e[0] + tx * 1.2, e[1] + ty * 1.2], [e[0] + sx * th * (0.4 + r2), e[1] + sy * th * (0.4 + r2)], [e[0] - tx * 1.2, e[1] - ty * 1.2]]
              : [[e[0] + tx * 2.4, e[1] + ty * 2.4], [e[0] + tx * 1.8 + sx * th, e[1] + ty * 1.8 + sy * th], [e[0] - tx * 2 + sx * th, e[1] - ty * 2 + sy * th], [e[0] - tx * 2.4, e[1] - ty * 2.4]];
          const fill = c.kind === "rock" ? shadeHex(c.color?.startsWith("#") ? c.color : "#8d8a85", r2 * 30 - 15) : c.kind === "metal" ? shadeHex("#a7b0ba", r2 * 20) : c.kind === "bark" ? shadeHex("#7a5230", r2 * 20 - 10) : light;
          o.push(`<polygon points="${q.map((p) => pt(p as P)).join(" ")}" fill="${fill}" stroke="${out}" stroke-width="${ow}" stroke-linejoin="round"/>`);
          break;
        }
        case "slime": {
          if (under && r1 > 0.45) o.push(`<circle cx="${f1(e[0])}" cy="${f1(e[1])}" r="${f1(1.4 * len + r2)}" fill="${col}" opacity=".85"/>`);
          if (under && !back && r3 > 0.75) o.push(`<path d="M${pt([e[0] - 0.8, e[1]])} q0.8,${f1(3 * len + r1 * 3)} 1.6,0 Z" fill="${col}" opacity=".85"/>`);
          if (!under && back && i % 3 === 0) o.push(`<ellipse cx="${f1(cx + sx * w * 0.4)}" cy="${f1(cy + sy * w * 0.4)}" rx="1" ry=".5" fill="#fff" opacity=".6"/>`);
          break;
        }
        case "wisps": case "flame": {
          if (!under || r3 > 0.6) break;
          const l = 4 * len * (0.7 + r1 * 0.6);
          const up = c.kind === "flame" ? 1.2 : 0.6;
          const tip: P = [e[0] + sx * l * 0.4 - tx * l * 0.3 + (r2 - 0.5) * 2, e[1] + sy * l * 0.4 - l * up];
          const fill = c.kind === "flame" ? (r2 > 0.5 ? "#ffb347" : "#ff6a1f") : col;
          o.push(`<path d="M${pt([e[0] + tx, e[1] + ty])} Q${pt([e[0] + sx * l * 0.5, e[1] - l * 0.3])} ${pt(tip)} Q${pt([e[0] - tx * 1.5, e[1] - l * 0.2])} ${pt([e[0] - tx, e[1] - ty])} Z" fill="${fill}" opacity="${c.kind === "wisps" ? 0.45 : 0.85}"/>`);
          break;
        }
        case "leaves": case "moss": {
          if (!under || (c.kind === "moss" && !back) || r3 > (c.kind === "moss" ? 0.8 : 0.55)) break;
          const g = c.color?.startsWith("#") ? c.color : c.kind === "moss" ? "#6e9b3c" : "#4f9d3a";
          if (c.kind === "moss") { o.push(`<circle cx="${f1(e[0] + sx * 0.6)}" cy="${f1(e[1] + sy * 0.6)}" r="${f1(1 + r1 * len)}" fill="${shadeHex(g, r2 * 30 - 15)}" stroke="${out}" stroke-width=".4"/>`); break; }
          const l = 3.5 * len * (0.8 + r1 * 0.4);
          const ang = Math.atan2(sy, sx) + (r2 - 0.5) * 1.2;
          const tip: P = [e[0] + Math.cos(ang) * l, e[1] + Math.sin(ang) * l];
          const mx = (e[0] + tip[0]) / 2, my = (e[1] + tip[1]) / 2, px = -Math.sin(ang) * l * 0.3, py = Math.cos(ang) * l * 0.3;
          o.push(`<path d="M${pt(e)} Q${f1(mx + px)},${f1(my + py)} ${pt(tip)} Q${f1(mx - px)},${f1(my - py)} ${pt(e)} Z" fill="${shadeHex(g, r1 * 25 - 10)}" stroke="${out}" stroke-width=".5"/>`);
          break;
        }
      }
    }
  }
  return o.join("");
}

/** Lớp phủ quanh đầu (hình tròn tâm h bán kính R). */
export function coverHead(c: CoverOp, h: P, R: number, C: Colors, under: boolean, salt: number): string {
  // xấp xỉ đầu bằng các đoạn trên cung sau-trên của vòng tròn (mặt nhìn sang phải nên phủ phía sau/trên)
  const o: string[] = [];
  const from = c.kind === "mane" || c.kind === "shaggy" ? 40 : 160, to = c.kind === "mane" || c.kind === "shaggy" ? 330 : 300; // độ, 0 = phải, chiều kim đồng hồ
  const seg = 7;
  for (let i = 0; i < seg; i++) {
    const a0 = ((from + ((to - from) * i) / seg) * Math.PI) / 180, a1 = ((from + ((to - from) * (i + 1)) / seg) * Math.PI) / 180;
    const p0: P = [h[0] + Math.cos(a0) * R, h[1] + Math.sin(a0) * R], p1: P = [h[0] + Math.cos(a1) * R, h[1] + Math.sin(a1) * R];
    // đoạn đi ngược chiều để pháp tuyến "lưng" hướng ra ngoài
    o.push(coverSegment({ ...c, density: (c.density ?? 5) * 0.8 }, p1, p0, 2, 2, C, under, salt + i * 31, true));
  }
  return o.join("");
}

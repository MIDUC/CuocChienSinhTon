import { Graphics } from "pixi.js";
import { GRID, LINK_I0, LINK_I1, LINK_J0, LINK_J1, blockedCells, mountainPeaks } from "@gameque/shared";

/**
 * Vẽ một ô địa hình chi tiết (mặt cỏ có ngọn cỏ, rừng nhiều tầng tán, hồ có bờ cát và độ sâu,
 * núi nhiều mặt sáng tối, cát có đụn) tại gốc tọa độ: tâm mặt ô ở (0,0), nửa rộng 98, nửa cao 49.
 * Kết quả được nướng thành texture theo (loại ô, mùa, biến thể) nên chỉ vẽ một lần cho mỗi khóa.
 */
export const HALF_W = 98, HALF_H = 49, DEPTH = 18;

type Rand = () => number;
function rng(seed: number): Rand { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
const mix = (a: number, b: number, t: number) => { const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (ch(16) << 16) | (ch(8) << 8) | ch(0); };
const shade = (c: number, k: number) => k >= 0 ? mix(c, 0xffffff, k) : mix(c, 0x000000, -k);

/** Điểm ngẫu nhiên trong hình thoi mặt ô, thu vào `inset` (0..1). */
function inDiamond(r: Rand, inset = 0.88): [number, number] {
  const a = (r() - 0.5) * inset, b = (r() - 0.5) * inset;
  return [(a - b) * HALF_W, (a + b) * HALF_H];
}
const diamond = (k = 1, dy = 0) => [0, -HALF_H * k + dy, HALF_W * k, dy, 0, HALF_H * k + dy, -HALF_W * k, dy];

interface Palette { ground: number; ground2: number; soil: number; lip: number }
const SEASON_GRASS = [0x8fd06a, 0x6fbf4f, 0xc9a24f, 0xe9f1f7];

function palette(code: string, season: number): Palette {
  const grass = SEASON_GRASS[season]!;
  switch (code) {
    case "RUNG": case "RUNG_NAM": return { ground: season === 3 ? 0xe3edf3 : shade(mix(grass, 0x3f7f4a, .45), -.05), ground2: season === 2 ? 0xa86f3a : 0x4c7d43, soil: 0x6b4a33, lip: season === 3 ? 0xf4f8fb : 0x3f7a40 };
    case "HO": case "BIEN_SAU": return { ground: 0xe6d6a4, ground2: 0xd2bf86, soil: 0x7a5a3e, lip: season === 3 ? 0xf2f6fa : mix(grass, 0x5a9a48, .3) };
    case "NUI_DA": case "NUI_CAO": case "HANG_TOI": return { ground: season === 3 ? 0xe8edf3 : 0xa8a49a, ground2: 0x8d897f, soil: 0x6e6a63, lip: season === 3 ? 0xf6f9fb : 0x9b978c };
    case "SA_MAC": case "BAI_BIEN": return { ground: 0xeacf8f, ground2: 0xd9b56e, soil: 0xb08a55, lip: 0xe2c27e };
    case "NUI_LUA": return { ground: 0x5a4a46, ground2: 0x3e3230, soil: 0x3a2a26, lip: 0x6a5450 };
    case "TU_DIA": return { ground: 0x4c4058, ground2: 0x352c40, soil: 0x2a2232, lip: 0x5a4c68 };
    case "BANG_GIA": return { ground: 0xeaf4fb, ground2: 0xc9def0, soil: 0x8aa3b8, lip: 0xffffff };
    default: return { ground: grass, ground2: shade(grass, -.12), soil: 0x7a5236, lip: season === 3 ? 0xf6f9fb : shade(grass, -.18) };
  }
}

/** Cạnh ô: mặt cắt đất có lớp cỏ/tuyết ở mép trên và các vân đất. */
function sides(g: Graphics, p: Palette, r: Rand): void {
  const L = [-HALF_W, 0, 0, HALF_H, 0, HALF_H + DEPTH, -HALF_W, DEPTH], R = [0, HALF_H, HALF_W, 0, HALF_W, DEPTH, 0, HALF_H + DEPTH];
  g.poly(L).fill(shade(p.soil, -.12)).poly(R).fill(p.soil);
  // vân đất và sỏi
  for (let i = 0; i < 14; i++) {
    const t = r(), d = 6 + r() * (DEPTH - 8), left = r() < .5;
    const x = left ? -HALF_W * (1 - t) : HALF_W * t, y = left ? HALF_H * t + d : HALF_H * (1 - t) + d;
    g.ellipse(x, y, 1.6 + r() * 2.2, 1 + r()).fill({ color: shade(p.soil, r() < .5 ? .18 : -.25), alpha: .8 });
  }
  g.moveTo(-HALF_W, 9).lineTo(0, HALF_H + 9).lineTo(HALF_W, 9).stroke({ color: shade(p.soil, -.3), width: 1, alpha: .35 });
  // mép cỏ/tuyết phủ xuống cạnh
  g.poly([-HALF_W, 0, 0, HALF_H, HALF_W, 0, HALF_W, 4, 0, HALF_H + 4, -HALF_W, 4]).fill(p.lip);
  for (let i = 0; i < 26; i++) { const t = r(), left = r() < .5, x = left ? -HALF_W * (1 - t) : HALF_W * t, y = (left ? HALF_H * t : HALF_H * (1 - t)) + 3; g.poly([x - 1.5, y, x + 1.5, y, x, y + 2 + r() * 3]).fill(p.lip); }
  g.poly([-HALF_W, 0, 0, HALF_H, 0, HALF_H + DEPTH, -HALF_W, DEPTH]).fill({ color: 0x000000, alpha: .12 });
}

/** Mặt ô: nền chuyển sắc (sáng ở góc sau), vệt đất, đốm màu. */
function ground(g: Graphics, p: Palette, r: Rand, spots = 40): void {
  g.poly(diamond()).fill(p.ground);
  for (let k = 1; k <= 4; k++) g.poly(diamond(1 - k * .18, -k * 3)).fill({ color: 0xffffff, alpha: .035 });
  g.poly([0, HALF_H, HALF_W, 0, HALF_W * .6, HALF_H * .3, 0, HALF_H * .85]).fill({ color: 0x000000, alpha: .05 });
  for (let i = 0; i < spots; i++) { const [x, y] = inDiamond(r, .95); g.ellipse(x, y, 3 + r() * 9, 1.5 + r() * 4).fill({ color: r() < .5 ? p.ground2 : shade(p.ground, .12), alpha: .35 + r() * .3 }); }
}

function grassBlades(g: Graphics, base: number, r: Rand, n: number, season: number): void {
  const cols = [shade(base, -.28), shade(base, -.15), shade(base, .12)];
  for (let i = 0; i < n; i++) {
    const [x, y] = inDiamond(r, .92), h = 2.5 + r() * 4, c = cols[Math.floor(r() * 3)]!;
    g.moveTo(x, y).quadraticCurveTo(x + (r() - .5) * 2, y - h * .6, x + (r() - .5) * 3, y - h).stroke({ color: season === 3 ? shade(c, -.1) : c, width: .9, alpha: season === 3 ? .5 : .9 });
  }
}

function flowers(g: Graphics, r: Rand, season: number, n: number): void {
  if (season === 3) return;
  const cols = season === 0 ? [0xffb3cf, 0xffffff, 0xfff07a] : season === 1 ? [0xfff07a, 0xffffff, 0xff8a8a] : [0xffb35c, 0xd8823a];
  for (let i = 0; i < n; i++) { const [x, y] = inDiamond(r, .85), c = cols[Math.floor(r() * cols.length)]!; g.circle(x, y - 1, 1.4).fill(c).circle(x, y - 1, .5).fill(0xffe9a0); }
}

/** Cây tán tròn nhiều lớp (sáng phía trên trái) có bóng đổ; mùa đông phủ tuyết, mùa thu lá vàng cam. */
function broadleaf(g: Graphics, x: number, y: number, s: number, season: number, r: Rand): void {
  const leaf = season === 2 ? [0xb8562a, 0xe08a3a, 0xf5b85a] : season === 3 ? [0x7f9a86, 0xc7d6d8, 0xffffff] : season === 0 ? [0x2f7a45, 0x52a95e, 0x8fd88a] : [0x23663b, 0x3f8f4f, 0x6fbf62];
  g.ellipse(x + 5 * s, y + 1, 13 * s, 5 * s).fill({ color: 0x000000, alpha: .18 });
  g.poly([x - 1.8 * s, y, x - 1.2 * s, y - 16 * s, x + 1.2 * s, y - 16 * s, x + 1.8 * s, y]).fill(0x6b4a30);
  const blobs: [number, number, number][] = [[0, -22, 11], [-7, -17, 8], [7, -17, 8], [-3, -27, 7], [4, -28, 6]];
  for (const [k, col] of leaf.entries()) for (const [bx, by, br] of blobs) g.circle(x + (bx - k * 1.3) * s, y + (by - k * 1.6) * s, br * s * (1 - k * .22)).fill(col);
  if (season === 0) for (let i = 0; i < 4; i++) g.circle(x + (r() - .5) * 16 * s, y - (16 + r() * 14) * s, 1.4 * s).fill(0xffb7d5);
}
function conifer(g: Graphics, x: number, y: number, s: number, season: number): void {
  g.ellipse(x + 4 * s, y + 1, 9 * s, 3.5 * s).fill({ color: 0x000000, alpha: .18 });
  g.rect(x - 1.5 * s, y - 6 * s, 3 * s, 7 * s).fill(0x5e4029);
  const dark = season === 3 ? 0x3f6a58 : 0x1f5a3f, light = season === 3 ? 0x5f8a72 : 0x2f7a50;
  for (let k = 0; k < 3; k++) {
    const w = (11 - k * 3) * s, top = y - (14 + k * 8) * s, base = y - (4 + k * 7) * s;
    g.poly([x - w, base, x, top, x + w, base]).fill(dark).poly([x - w, base, x, top, x, base]).fill(light);
    if (season === 3) g.poly([x - w * .55, top + (base - top) * .45, x, top, x + w * .3, top + (base - top) * .35]).fill(0xffffff);
  }
}

function rock(g: Graphics, x: number, y: number, s: number, snow: boolean): void {
  g.ellipse(x + 2 * s, y + 1, 7 * s, 2.5 * s).fill({ color: 0x000000, alpha: .18 });
  g.poly([x - 6 * s, y, x - 4 * s, y - 5 * s, x + 1 * s, y - 7 * s, x + 6 * s, y - 3 * s, x + 5 * s, y]).fill(0x8b877e).poly([x - 4 * s, y - 5 * s, x + 1 * s, y - 7 * s, x + 1 * s, y - 2 * s, x - 6 * s, y]).fill(0xb3afa5);
  if (snow) g.poly([x - 4 * s, y - 5 * s, x + 1 * s, y - 7 * s, x + 4 * s, y - 4.5 * s, x - 1 * s, y - 4.5 * s]).fill(0xffffff);
}

/** Núi nhiều mặt: mặt trái sáng, mặt phải tối, vân đá, chỏm tuyết. */
function peak(g: Graphics, x: number, y: number, w: number, h: number, season: number, r: Rand): void {
  g.ellipse(x + w * .3, y + 2, w * 1.1, w * .32).fill({ color: 0x000000, alpha: .2 });
  const tx = x + (r() - .5) * w * .2, ty = y - h;
  g.poly([x - w, y, tx, ty, tx + w * .15, y + 2]).fill(0x9d988e).poly([tx, ty, x + w, y, tx + w * .15, y + 2]).fill(0x6f6b64);
  for (let i = 0; i < 4; i++) { const k = .3 + r() * .5; g.moveTo(tx + (x - w - tx) * k, ty + (y - ty) * k).lineTo(tx + (x - w - tx) * k + 6, ty + (y - ty) * k + 6).stroke({ color: 0x5e5a54, width: .8, alpha: .5 }); }
  const snow = season === 3 ? .55 : .3;
  g.poly([tx, ty, tx - w * snow, ty + h * snow, tx - w * snow * .4, ty + h * snow * .8, tx, ty + h * snow * 1.05, tx + w * snow * .5, ty + h * snow * .85, tx + w * snow, ty + h * snow]).fill(0xf7f9fc);
  g.poly([tx, ty, tx + w * snow, ty + h * snow, tx + w * snow * .5, ty + h * snow * .85, tx, ty + h * snow * 1.05]).fill({ color: 0xc9d4e2, alpha: .8 });
}

/** Mặt nước: bờ cát, nước chuyển từ nông (xanh ngọc) tới sâu, gợn sóng, phản chiếu, lá súng. */
function water(g: Graphics, code: string, season: number, r: Rand): void {
  const deep = code === "BIEN_SAU" ? 0x1f5e9e : 0x2f7fa8, shallow = code === "BIEN_SAU" ? 0x4a9ad0 : 0x6cc9d6;
  g.poly(diamond(.86, 1)).fill(shade(shallow, .25));
  for (let k = 0; k < 5; k++) g.poly(diamond(.82 - k * .1, 1 + k * .6)).fill(mix(shallow, deep, k / 4));
  if (season === 3) { g.poly(diamond(.86, 1)).fill({ color: 0xe4f2fb, alpha: .78 }); for (let i = 0; i < 6; i++) { const [x, y] = inDiamond(r, .6); g.moveTo(x - 8, y).lineTo(x + 6, y - 3).stroke({ color: 0xffffff, width: 1, alpha: .9 }); } return; }
  for (let i = 0; i < 9; i++) { const [x, y] = inDiamond(r, .6), w = 6 + r() * 10; g.moveTo(x - w, y).quadraticCurveTo(x, y - 2, x + w, y).stroke({ color: 0xffffff, width: 1, alpha: .45 + r() * .3 }); }
  g.ellipse(-20, -12, 22, 5).fill({ color: 0xffffff, alpha: .16 });
  if (code === "HO") for (let i = 0; i < 4; i++) { const [x, y] = inDiamond(r, .55); g.ellipse(x, y, 4, 2).fill(season === 2 ? 0x9a8a3a : 0x3f8f4a).circle(x + 1, y - .5, .9).fill(season === 0 ? 0xffc0d8 : 0xffffff); }
  // lau sậy ở bờ
  for (let i = 0; i < 10; i++) { const t = r(), side = Math.floor(r() * 4), corners: [number, number][] = [[0, -HALF_H], [HALF_W, 0], [0, HALF_H], [-HALF_W, 0]]; const a = corners[side]!, b = corners[(side + 1) % 4]!; const x = (a[0] + (b[0] - a[0]) * t) * .88, y = (a[1] + (b[1] - a[1]) * t) * .88; g.moveTo(x, y).lineTo(x + (r() - .5) * 2, y - 5 - r() * 4).stroke({ color: season === 2 ? 0xb08a3a : 0x4f8a3a, width: 1 }); }
}

export function drawTerrain(g: Graphics, code: string, season: number, variant: number): void {
  const r = rng(0x9e3779b1 ^ (variant * 7919 + code.length * 131 + code.charCodeAt(0) * 17 + season * 3));
  const p = palette(code, season);
  sides(g, p, r);
  switch (code) {
    case "HO": case "BIEN_SAU": case "BAI_BIEN":
      ground(g, p, r, 20); if (code === "BAI_BIEN") { g.poly([0, -HALF_H * .9, HALF_W * .9, 0, 0, 0]).fill({ color: 0x4a9ad0, alpha: .85 }); for (let i = 0; i < 8; i++) { const [x, y] = inDiamond(r, .7); g.circle(x, y, 1).fill(0xfff6e0); } } else water(g, code, season, r); break;
    case "RUNG": case "RUNG_NAM": {
      ground(g, p, r, 50); grassBlades(g, p.ground, r, 60, season);
      for (let i = 0; i < 10; i++) { const [x, y] = inDiamond(r, .95); g.ellipse(x, y, 2 + r() * 3, 1 + r()).fill({ color: season === 2 ? 0xd2843a : 0x6b4a30, alpha: .5 }); }
      const trees: [number, number, number, boolean][] = [];
      for (let i = 0; i < 11; i++) { const [x, y] = inDiamond(r, .8); trees.push([x, y, .7 + r() * .55, r() < .35]); }
      trees.sort((a, b) => a[1] - b[1]);
      for (const [x, y, s, c] of trees) { if (code === "RUNG_NAM") { g.rect(x - 1.2 * s, y - 9 * s, 2.4 * s, 9 * s).fill(0xf2e6d8).ellipse(x, y - 10 * s, 7 * s, 4 * s).fill(0xb06ad6).circle(x - 2 * s, y - 11 * s, 1 * s).fill(0xffffff); } else if (c) conifer(g, x, y, s, season); else broadleaf(g, x, y, s, season, r); }
      break;
    }
    case "NUI_DA": case "NUI_CAO": case "HANG_TOI": case "NUI_LUA": {
      ground(g, p, r, 60);
      for (let i = 0; i < 26; i++) { const [x, y] = inDiamond(r, .92); g.ellipse(x, y, 1 + r() * 2, .7 + r()).fill({ color: shade(p.ground, r() < .5 ? -.25 : .2), alpha: .8 }); }
      if (code !== "NUI_LUA" && season !== 3) grassBlades(g, 0x7f9a5a, r, 25, season);
      if (code === "NUI_LUA") { g.ellipse(4, 2, 46, 14).fill({ color: 0x000000, alpha: .2 }); g.poly([-44, 4, -12, -62, 12, -62, 46, 4]).fill(0x5a3e38).poly([-44, 4, -12, -62, 0, -58, -6, 6]).fill(0x7a564c); g.ellipse(0, -62, 12, 4).fill(0xff7a2a).ellipse(0, -62, 7, 2.2).fill(0xffd25a); g.moveTo(-6, -58).quadraticCurveTo(-14, -30, -20, 0).stroke({ color: 0xff5a1f, width: 2.2, alpha: .9 }); for (let i = 0; i < 3; i++) g.circle(-4 + i * 5, -74 - i * 7, 5 + i * 2).fill({ color: 0x8a8080, alpha: .35 }); break; }
      peak(g, -22, 4, 34, 58 + r() * 12, season, r); peak(g, 26, 10, 26, 40 + r() * 10, season, r);
      for (let i = 0; i < 6; i++) { const [x, y] = inDiamond(r, .85); if (y > 8) rock(g, x, y, .6 + r() * .6, season === 3); }
      break;
    }
    case "SA_MAC": {
      ground(g, p, r, 30);
      for (let i = 0; i < 6; i++) { const [x, y] = inDiamond(r, .75), w = 14 + r() * 16; g.moveTo(x - w, y + 2).quadraticCurveTo(x, y - 7, x + w, y + 2).fill({ color: shade(p.ground, .14), alpha: .9 }); g.moveTo(x - w * .2, y - 4).quadraticCurveTo(x + w * .4, y - 2, x + w, y + 2).stroke({ color: shade(p.ground, -.15), width: 1, alpha: .5 }); }
      for (let i = 0; i < 2; i++) { const [x, y] = inDiamond(r, .6); g.ellipse(x + 3, y + 1, 6, 2).fill({ color: 0x000000, alpha: .15 }); g.roundRect(x - 2.5, y - 18, 5, 18, 2.5).fill(0x4f9a52).roundRect(x - 8, y - 12, 4, 8, 2).fill(0x4f9a52).roundRect(x + 4, y - 15, 4, 7, 2).fill(0x5fae5a).rect(x - .5, y - 17, 1.2, 15).fill({ color: 0xffffff, alpha: .25 }); }
      for (let i = 0; i < 5; i++) { const [x, y] = inDiamond(r, .85); rock(g, x, y, .4 + r() * .3, false); }
      break;
    }
    default: {
      ground(g, p, r, 45);
      for (let i = 0; i < 5; i++) { const [x, y] = inDiamond(r, .8); g.ellipse(x, y, 5 + r() * 6, 2 + r() * 2).fill({ color: season === 3 ? 0xd6e3ec : 0xa88a5a, alpha: .35 }); }
      grassBlades(g, p.ground, r, season === 3 ? 30 : 140, season);
      flowers(g, r, season, 18);
      if (r() < .6) { const [x, y] = inDiamond(r, .6); rock(g, x, y, .6, season === 3); }
      if (r() < .5) { const [x, y] = inDiamond(r, .6); broadleaf(g, x, y, .55, season, r); }
    }
  }
  // viền mặt ô mảnh để các ô tách nhau
  g.poly(diamond()).stroke({ color: 0x2f3a2a, width: 1, alpha: .28 });
}

// ───────────────────────── Ô đất chia 10×10 ô nhỏ ─────────────────────────
// Mỗi ô lớn vẽ thành 100 ô đất nhỏ khớp đúng lưới đặt công trình: cây, đá, nước, núi nằm theo từng ô nhỏ,
// và ô bị chặn (nước, chân núi, gốc cây lớn) lấy cùng hàm blockedCells với máy chủ.
const N = GRID, CW = HALF_W / N, CH = HALF_H / N;
const P = (ci: number, cj: number): [number, number] => [(ci - cj) * CW, (ci + cj) * CH - HALF_H];
function cellPoly(i: number, j: number, dy = 0, w = 1): number[] {
  const a = P(i, j), b = P(i + w, j), c = P(i + w, j + w), d = P(i, j + w);
  return [a[0], a[1] + dy, b[0], b[1] + dy, c[0], c[1] + dy, d[0], d[1] + dy];
}
const center = (i: number, j: number): [number, number] => P(i + .5, j + .5);
/** Khối nhô lên từ ô nhỏ (i,j) cao h: mặt trên + hai mặt bên nhìn thấy. */
function block(g: Graphics, i: number, j: number, h: number, top: number, sink = 0): void {
  const l = P(i, j + 1), b = P(i + 1, j + 1), r = P(i + 1, j);
  g.poly([l[0], l[1] + sink, b[0], b[1] + sink, b[0], b[1] - h, l[0], l[1] - h]).fill(shade(top, -.18));
  g.poly([b[0], b[1] + sink, r[0], r[1] + sink, r[0], r[1] - h, b[0], b[1] - h]).fill(shade(top, -.32));
  g.poly(cellPoly(i, j, -h)).fill(top);
  g.poly(cellPoly(i, j, -h)).stroke({ color: shade(top, -.4), width: .5, alpha: .35 });
}
const hash = (tileId: number, i: number, j: number, salt = 0) => { let h = Math.imul(tileId + 1, 0x9e3779b1) ^ Math.imul(i * 31 + j + 1, 0x85ebca6b) ^ Math.imul(salt + 7, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };

function tuft(g: Graphics, x: number, y: number, c: number, s = 1): void {
  for (const [dx, h] of [[-1.4, 3.2], [0, 4.2], [1.4, 3]] as const) g.moveTo(x + dx * s, y).quadraticCurveTo(x + dx * s * .6, y - h * .6 * s, x + dx * s * 1.3, y - h * s).stroke({ color: c, width: .8, cap: "round" });
}
function bush(g: Graphics, x: number, y: number, season: number): void {
  const c = season === 2 ? [0xb8662a, 0xe8a24a] : season === 3 ? [0x9fb3b0, 0xf2f6fa] : [0x2f7a45, 0x6fbf62];
  g.ellipse(x + 1.5, y + .5, 4.5, 1.6).fill({ color: 0x000000, alpha: .16 });
  g.circle(x - 2, y - 2, 2.6).fill(c[0]!).circle(x + 2, y - 2.2, 2.6).fill(c[0]!).circle(x, y - 3.6, 2.8).fill(c[0]!).circle(x - .8, y - 4.4, 1.6).fill(c[1]!);
}
function cactus(g: Graphics, x: number, y: number): void {
  g.ellipse(x + 2, y + .5, 3.5, 1.2).fill({ color: 0x000000, alpha: .16 });
  g.roundRect(x - 1.3, y - 9, 2.6, 9, 1.3).fill(0x4f9a52).roundRect(x - 4, y - 6.5, 2.2, 4, 1.1).fill(0x4f9a52).roundRect(x + 1.8, y - 7.5, 2.2, 3.5, 1.1).fill(0x5fae5a).rect(x - .3, y - 8.5, .7, 7.5).fill({ color: 0xffffff, alpha: .3 });
}

/** Độ cao bậc thang của ô núi: càng gần đỉnh càng cao (cùng tâm với blockedCells, kể cả sống núi nối ô kề). */
function elevation(i: number, j: number, peaks: [number, number, number][]): number {
  let best = 0;
  for (const [ci, cj, r4] of peaks) { const di = 2 * i + 1 - 2 * ci, dj = 2 * j + 1 - 2 * cj; best = Math.max(best, r4 + 4 - (di * di + dj * dj)); }
  return best;
}

export function drawTerrainGrid(g: Graphics, code: string, season: number, tileId: number, links = 0): void {
  const r = rng(0x9e3779b1 ^ Math.imul(tileId + 1, 2654435761) ^ season);
  const p = palette(code, season);
  sides(g, p, r);
  const blocked = blockedCells(code, tileId, links), peaks = mountainPeaks(code, tileId, links);
  const isWater = code === "HO" || code === "BIEN_SAU" || code === "BAI_BIEN";
  const mountain = code === "NUI_DA" || code === "NUI_CAO" || code === "HANG_TOI" || code === "NUI_LUA";
  const forest = code === "RUNG" || code === "RUNG_NAM";
  const desert = code === "SA_MAC";
  // ngoài mép ô: coi là nước nếu ô kề phía đó cũng là nước (sông nối liền, không viền cát ở chỗ nối)
  const water = (i: number, j: number): boolean => {
    if (!isWater) return false;
    if (i < 0) return !!(links & LINK_I0) && water(0, j); if (i >= N) return !!(links & LINK_I1) && water(N - 1, j);
    if (j < 0) return !!(links & LINK_J0) && water(i, 0); if (j >= N) return !!(links & LINK_J1) && water(i, N - 1);
    return !!blocked[j * N + i];
  };
  const shore = (i: number, j: number) => { for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if (water(i + di, j + dj)) return true; return false; };
  const grass = SEASON_GRASS[season]!;
  const deep = code === "BIEN_SAU" ? 0x1f5e9e : 0x2f7fa8, shallow = code === "BIEN_SAU" ? 0x4a9ad0 : 0x6cc9d6;
  // 1. mặt đất từng ô nhỏ (lớp phẳng), duyệt từ sau ra trước
  for (let s = 0; s <= 2 * (N - 1); s++) for (let i = Math.max(0, s - N + 1); i <= Math.min(N - 1, s); i++) {
    const j = s - i, h = hash(tileId, i, j);
    if (water(i, j)) {
      // nước: sâu dần vào giữa hồ, mặt thấp hơn bờ một chút
      let depth = 0; for (let k = 1; k <= 3; k++) if (water(i - k, j) && water(i + k, j) && water(i, j - k) && water(i, j + k)) depth = k;
      const c = season === 3 ? mix(0xe4f2fb, 0xbfdcef, depth / 3) : mix(shallow, deep, depth / 3);
      g.poly(cellPoly(i, j, 1.2)).fill(shade(c, (h - .5) * .06));
      continue;
    }
    let c: number;
    if (isWater && (code === "BAI_BIEN" || shore(i, j))) c = mix(0xeedcaa, 0xe0c88e, h);
    else if (mountain) c = season === 3 ? mix(0xe8edf3, 0xd6dee8, h) : mix(0xa8a49a, 0x938f85, h);
    else if (desert) c = mix(0xf0d699, 0xdcbc78, ((i * 3 + j * 5) % 7) / 7 * .7 + h * .3);
    else if (forest) c = season === 3 ? mix(0xe3edf3, 0xd2dfe8, h) : mix(shade(mix(grass, 0x3f7f4a, .45), -.05), shade(mix(grass, 0x3f7f4a, .55), -.1), h);
    else c = mix(p.ground, shade(p.ground, -.1), h);
    if ((i + j) % 2) c = shade(c, .03); // ô cờ rất nhẹ cho thấy lưới
    g.poly(cellPoly(i, j)).fill(c);
    g.poly(cellPoly(i, j)).stroke({ color: shade(c, -.35), width: .4, alpha: .22 });
  }
  // 2. vật thể theo ô nhỏ (cây, đá, khối núi, cỏ), cùng thứ tự sau → trước để che đúng
  for (let s = 0; s <= 2 * (N - 1); s++) for (let i = Math.max(0, s - N + 1); i <= Math.min(N - 1, s); i++) {
    const j = s - i, h = hash(tileId, i, j, 1), h2 = hash(tileId, i, j, 2), [x, y] = center(i, j), b = !!blocked[j * N + i];
    if (water(i, j)) {
      if (season !== 3 && h < .12) g.ellipse(x, y + 1, 2.4, 1.1).fill(season === 2 ? 0x9a8a3a : 0x3f8f4a).circle(x + .6, y + .6, .6).fill(season === 0 ? 0xffc0d8 : 0xffffff);
      else if (h < .35) g.moveTo(x - 3, y + 1.2).quadraticCurveTo(x, y + .2, x + 3, y + 1.2).stroke({ color: 0xffffff, width: .6, alpha: season === 3 ? .9 : .55 });
      continue;
    }
    if (mountain && b) {
      const e = elevation(i, j, peaks), lift = 3 + Math.max(0, e) * 1.05 + h * 2;
      const lava = code === "NUI_LUA" && e > 14;
      const top = lava ? 0xff7a3a : code === "NUI_LUA" ? mix(0x5a4a46, 0x3e3230, h) : (season === 3 || e > 26 || code === "NUI_CAO" && e > 14) ? mix(0xf7f9fc, 0xdfe6ef, h) : e > 18 ? mix(0xc2bdb2, 0xaea99e, h) : e > 8 ? mix(0xa9a397, 0x958f83, h) : mix(0x8f9a7c, 0x7f8a6c, h);
      block(g, i, j, lift, top);
      if (lava) g.circle(x, y - lift, 1.4).fill(0xffe36e);
      continue;
    }
    if (forest && b) { if (h2 < .45) conifer(g, x, y, .5 + h * .15, season); else broadleaf(g, x, y, .42 + h * .12, season, r); continue; }
    if (b) { rock(g, x, y, .55, season === 3); continue; } // đá rải (núi) hoặc chỗ chặn khác
    // ô trống: chi tiết nhỏ theo loại đất
    if (isWater && shore(i, j)) { if (h < .25 && season !== 3) g.moveTo(x, y).lineTo(x + (h2 - .5) * 2, y - 4 - h2 * 3).stroke({ color: season === 2 ? 0xb08a3a : 0x4f8a3a, width: .8 }); continue; }
    if (desert) { if (h < .05) cactus(g, x, y); else if (h < .09) rock(g, x, y, .35, false); else if (h < .25) g.moveTo(x - 4, y).quadraticCurveTo(x, y - 1.5, x + 4, y).stroke({ color: 0xc9a560, width: .6, alpha: .6 }); continue; }
    if (mountain) { if (h < .12) rock(g, x, y, .35, season === 3); else if (h < .3 && season !== 3) tuft(g, x, y, 0x7f9a5a, .8); continue; }
    if (forest) { if (h < .3) bush(g, x, y, season); else if (h < .55) tuft(g, x, y, season === 3 ? 0xb8c8c8 : 0x2f6b3a); else if (season === 2 && h < .75) g.ellipse(x, y, 1.6, .7).fill(0xd2843a); continue; }
    // đồng cỏ và mặc định
    if (season === 3) { if (h < .2) tuft(g, x, y, 0xb8c8c8, .8); continue; }
    if (h < .55) tuft(g, x, y, shade(p.ground, -.3 + h2 * .2));
    if (h2 < .16) { const fc = season === 0 ? [0xffb3cf, 0xffffff, 0xfff07a] : season === 1 ? [0xfff07a, 0xffffff, 0xff8a8a] : [0xffb35c, 0xd8823a]; g.circle(x + 1.5, y - 1, 1.1).fill(fc[Math.floor(h * 10) % fc.length]!).circle(x + 1.5, y - 1, .4).fill(0xffe9a0); }
    if (h > .97) rock(g, x, y, .3, false);
  }
  if (!(links & 15)) g.poly(diamond()).stroke({ color: 0x2f3a2a, width: 1, alpha: .28 });
}

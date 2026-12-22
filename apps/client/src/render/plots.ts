import { Container, Graphics } from "pixi.js";

/**
 * Hình tạm cho công trình và tổ trên lưới ô nhỏ, vẽ bằng code theo phong cách anime (viền mềm, tô 2 tông, vệt sáng).
 * Gốc (0,0) là tâm hình thoi đế của khối; khối cạnh `size` ô nhỏ có nửa rộng 9,8·size, nửa cao 4,9·size.
 * Khi có SVG của T26 thì thay hàm này bằng texture nạp từ SVG.
 */
export const CELL_HW = 9.8, CELL_HH = 4.9;
const LINE = 0x3b4466;
export const mix = (a: number, b: number, t: number) => { const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (ch(16) << 16) | (ch(8) << 8) | ch(0); };
export const dark = (c: number, k = .25) => mix(c, 0x1d2540, k);
export const light = (c: number, k = .35) => mix(c, 0xffffff, k);
export const stroke = { color: LINE, width: 1.2, alpha: .75, join: "round" as const };

export function diamond(g: Graphics, hw: number, hh: number, dy = 0) { return g.poly([0, -hh + dy, hw, dy, 0, hh + dy, -hw, dy]); }
/** Hộp isometric: nửa rộng hw, nửa sâu hh trên mặt đất, cao h, đáy ở dy. */
export function box(g: Graphics, hw: number, hh: number, h: number, color: number, dy = 0) {
  g.poly([-hw, dy, 0, hh + dy, 0, hh + dy - h, -hw, dy - h]).fill(color).stroke(stroke);
  g.poly([0, hh + dy, hw, dy, hw, dy - h, 0, hh + dy - h]).fill(dark(color)).stroke(stroke);
  diamond(g, hw, hh, dy - h).fill(light(color, .2)).stroke(stroke);
}
export function roof(g: Graphics, hw: number, hh: number, top: number, h: number, color: number) {
  g.poly([-hw, top, 0, top + hh, 0, top - h]).fill(color).stroke(stroke);
  g.poly([0, top + hh, hw, top, 0, top - h]).fill(dark(color)).stroke(stroke);
  g.poly([-hw, top, 0, top - h, 0, top - hh]).fill(light(color, .15)).stroke(stroke);
}
export function shine(g: Graphics, x: number, y: number, r: number) { g.circle(x, y, r).fill({ color: 0xffffff, alpha: .65 }); }
export function sparkle(g: Graphics, x: number, y: number, r: number, c = 0xffe36e) { g.star(x, y, 4, r, r * .35).fill(c); }

const BASE: Record<string, number> = { "Thường": 0xc9a77a, "Đặc biệt": 0xd8d3e8, "Huyền thoại": 0xfff1c8 };

/** Bộ sinh số giả ngẫu nhiên nhỏ cho hình vẽ (chỉ dùng ở client, cố định để texture giống nhau mỗi lần). */
export function prng(seed: number) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; }; }

/** Một chùm lá: bóng tối bên dưới, thân lá, mảng sáng phía trên trái, mép lá răng cưa và vài đốm nắng. */
function leafCluster(g: Graphics, x: number, y: number, r: number, rnd: () => number) {
  const deep = 0x2c6e43, mid = 0x46a05a, lite = 0x7cca6c, sun = 0xc4ec8a;
  g.circle(x + r * .08, y + r * .12, r).fill(deep);
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + rnd() * .4; g.circle(x + Math.cos(a) * r * .86, y + Math.sin(a) * r * .8 + r * .06, r * (.26 + rnd() * .08)).fill(deep); }
  g.circle(x - r * .04, y - r * .02, r * .9).fill(mid);
  for (let k = 0; k < 7; k++) { const a = Math.PI * (1.05 + k * .14) + rnd() * .2; g.circle(x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .66, r * (.2 + rnd() * .06)).fill(mid); }
  g.circle(x - r * .28, y - r * .3, r * .52).fill(lite);
  for (let k = 0; k < 4; k++) g.circle(x - r * (.1 + rnd() * .45), y - r * (.2 + rnd() * .4), r * (.12 + rnd() * .08)).fill(lite);
  for (let k = 0; k < 3; k++) g.ellipse(x - r * (.2 + rnd() * .35), y - r * (.35 + rnd() * .3), r * .11, r * .07).fill({ color: sun, alpha: .9 });
  // gân lá li ti ở phần tối cho cảm giác nhiều lá
  for (let k = 0; k < 6; k++) { const a = rnd() * Math.PI * 2, d = r * (.4 + rnd() * .45); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * .9 + r * .2, r * .09, r * .05).fill({ color: 0x1f5434, alpha: .55 }); }
}

/** Cây Thần: cổ thụ mọc thẳng trên cỏ (không bệ), rễ bò trên mặt đất, rêu và hoa quanh gốc, tán nhiều chùm, quả phát sáng, đom đóm. */
function drawGreatTree(g: Graphics, hw: number, hh: number, s: number) {
  const rnd = prng(20261218);
  // bóng tán và thảm rêu hòa vào nền cỏ
  g.ellipse(hw * .12, hh * .1, hw * 1.05, hh * .95).fill({ color: 0x1d3a26, alpha: .16 });
  g.ellipse(0, 0, hw * .78, hh * .7).fill({ color: 0x3f8f45, alpha: .35 });
  g.ellipse(-hw * .1, -hh * .05, hw * .5, hh * .45).fill({ color: 0x5aa84e, alpha: .35 });
  // rễ bò ra 8 hướng, có mặt trên sáng
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + .3 + rnd() * .3, L = .26 + rnd() * .2;
    const ex = Math.cos(a) * hw * L, ey = Math.sin(a) * hh * L, mx = Math.cos(a + .25) * hw * L * .55, my = Math.sin(a + .25) * hh * L * .55 - 1.5 * s;
    g.moveTo(Math.cos(a) * 4 * s, -2 * s + Math.sin(a) * 2 * s).quadraticCurveTo(mx, my, ex, ey).stroke({ color: 0x5b3a26, width: 3.4 * s, cap: "round" });
    g.moveTo(Math.cos(a) * 4 * s, -2.8 * s + Math.sin(a) * 2 * s).quadraticCurveTo(mx, my - .8 * s, ex, ey - .5 * s).stroke({ color: 0x9a6a45, width: 1.8 * s, cap: "round" });
  }
  // hoa, nấm, cỏ quanh gốc
  for (let k = 0; k < 26; k++) {
    const a = rnd() * Math.PI * 2, d = .35 + rnd() * .6, x = Math.cos(a) * hw * d, y = Math.sin(a) * hh * d;
    const t = rnd();
    if (t < .45) { g.moveTo(x, y).lineTo(x - .8 * s, y - 2.6 * s).moveTo(x, y).lineTo(x + .9 * s, y - 2.2 * s).stroke({ color: 0x3d8a3e, width: .7 * s, cap: "round" }); }
    else if (t < .8) { const c = [0xfff4f8, 0xffc0d4, 0xfff09a, 0xc9b6ff][k % 4]!; g.moveTo(x, y).lineTo(x, y - 2 * s).stroke({ color: 0x3d8a3e, width: .5 * s }); for (let q = 0; q < 5; q++) { const b = q * 1.2566; g.circle(x + Math.cos(b) * .8 * s, y - 2.2 * s + Math.sin(b) * .55 * s, .55 * s).fill(c); } g.circle(x, y - 2.2 * s, .4 * s).fill(0xffd34d); }
    else { g.rect(x - .35 * s, y - 1.8 * s, .7 * s, 1.8 * s).fill(0xf4ead8); g.ellipse(x, y - 1.9 * s, 1.5 * s, .9 * s).fill(0xe2574c); g.circle(x - .5 * s, y - 2.1 * s, .25 * s).fill(0xffffff).circle(x + .45 * s, y - 2.2 * s, .2 * s).fill(0xffffff); }
  }
  // đá cổ khắc chữ phát sáng ở 3 góc
  for (const [x, y] of [[-hw * .78, 0], [hw * .78, -hh * .05], [hw * .05, hh * .8]] as [number, number][]) {
    g.ellipse(x, y + .6 * s, 3 * s, 1.4 * s).fill({ color: 0x1d2540, alpha: .2 });
    g.poly([x - 2.6 * s, y, x - 2 * s, y - 5 * s, x + .4 * s, y - 6.2 * s, x + 2.4 * s, y - 4.5 * s, x + 2.6 * s, y]).fill(0x9aa3ad).stroke({ color: 0x4a5160, width: .6 * s, alpha: .7 });
    g.poly([x + .4 * s, y - 6.2 * s, x + 2.4 * s, y - 4.5 * s, x + 2.6 * s, y, x + .6 * s, y + .3 * s]).fill(0x7c8591);
    g.circle(x - .6 * s, y - 3 * s, 1.6 * s).fill({ color: 0x8ff3ff, alpha: .25 }); g.moveTo(x - 1.2 * s, y - 4 * s).lineTo(x - .2 * s, y - 3 * s).lineTo(x - 1 * s, y - 2 * s).stroke({ color: 0x8ff3ff, width: .5 * s, cap: "round" });
  }
  // thân: gốc loe, hai mặt sáng tối, vân vỏ cây, hốc cây
  const T = -30 * s;
  g.poly([-9 * s, 1 * s, -6 * s, -4 * s, -4.4 * s, -14 * s, -4.8 * s, T, 4.6 * s, T, 4.2 * s, -14 * s, 6 * s, -4 * s, 10 * s, 1.5 * s, 3 * s, 3 * s, -2 * s, 3 * s]).fill(0x7a4f33).stroke({ color: 0x3a2618, width: .9 * s, alpha: .8, join: "round" });
  g.poly([-9 * s, 1 * s, -6 * s, -4 * s, -4.4 * s, -14 * s, -4.8 * s, T, -.5 * s, T, -.8 * s, 3 * s, -2 * s, 3 * s]).fill(0x9c6a46);
  g.poly([-3.6 * s, -8 * s, -3.4 * s, T, -2 * s, T, -2.2 * s, -8 * s]).fill({ color: 0xc28e5e, alpha: .6 });
  for (const [x0, w] of [[-3, .5], [-.4, .45], [2.2, .55], [3.6, .4], [-4.6, .4]] as [number, number][]) {
    g.moveTo(x0 * s, 1 * s).bezierCurveTo((x0 + 1.2) * s, -8 * s, (x0 - 1) * s, -18 * s, (x0 + .4) * s, T).stroke({ color: 0x4a2f1e, width: w * s, alpha: .7 });
  }
  g.ellipse(1.4 * s, -12 * s, 1.5 * s, 2.3 * s).fill(0x2d1b10).stroke({ color: 0xb78456, width: .5 * s });
  g.circle(1.4 * s, -12 * s, .6 * s).fill({ color: 0xffe36e, alpha: .9 });
  // dây leo quấn thân
  g.moveTo(-5 * s, -2 * s).bezierCurveTo(4 * s, -7 * s, -5 * s, -15 * s, 4 * s, -22 * s).stroke({ color: 0x3d8a3e, width: .8 * s });
  for (let k = 0; k < 5; k++) g.ellipse(-3 * s + k * 1.6 * s, -4 * s - k * 4 * s, 1.1 * s, .6 * s).fill(0x5fb65a);
  // cành lớn tỏa lên tán
  for (const [x1, y1, x2, y2, w] of [[-2, -26, -18, -40, 2.6], [2, -27, 17, -42, 2.4], [0, -29, -2, -52, 2.2], [-1, -28, -10, -58, 1.6], [1, -28, 11, -56, 1.5]] as [number, number, number, number, number][])
    g.moveTo(x1 * s, y1 * s).quadraticCurveTo((x1 + x2) / 2 * s, (y1 + y2) / 2 * s + 4 * s, x2 * s, y2 * s).stroke({ color: 0x6b442c, width: w * s, cap: "round" });
  // tán: chùm phía sau trước, phía trước sau
  const clusters: [number, number, number][] = [[-6, -66, 11], [9, -64, 10], [-19, -56, 12], [20, -54, 11], [1, -58, 13], [-27, -44, 10], [27, -42, 10], [-12, -46, 13], [13, -45, 13], [0, -40, 12], [-21, -36, 9], [21, -34, 9]];
  for (const [x, y, r] of clusters) leafCluster(g, x * s, y * s, r * s, rnd);
  // dây rủ từ tán
  for (const [x, y, L] of [[-24, -32, 9], [-14, -35, 12], [16, -33, 10], [25, -30, 8], [6, -32, 7]] as [number, number, number][]) {
    g.moveTo(x * s, y * s).quadraticCurveTo((x + 1) * s, (y + L / 2) * s, (x - .5) * s, (y + L) * s).stroke({ color: 0x3f8a4a, width: .6 * s });
    for (let k = 1; k <= 3; k++) g.ellipse((x + (k % 2 ? .7 : -.7)) * s, (y + L * k / 3.4) * s, .9 * s, .5 * s).fill(0x6cc062);
  }
  // quả phát sáng
  for (const [x, y, c] of [[-16, -42, 0xff7aa2], [11, -50, 0xffe36e], [-3, -60, 0xb98cff], [22, -40, 0xffa65e], [-24, -50, 0xffe36e], [5, -38, 0x8ff3ff]] as [number, number, number][]) {
    g.circle(x * s, y * s, 4 * s).fill({ color: c, alpha: .22 });
    g.circle(x * s, y * s, 2.1 * s).fill(c).stroke({ color: dark(c, .45), width: .5 * s });
    g.circle(x * s - .7 * s, y * s - .7 * s, .65 * s).fill({ color: 0xffffff, alpha: .85 });
  }
  // đom đóm và hạt sáng
  for (let k = 0; k < 14; k++) { const x = (rnd() - .5) * hw * 2.1, y = -rnd() * 74 * s; g.circle(x, y, 1.4 * s).fill({ color: 0xfff6a8, alpha: .25 }); g.circle(x, y, .55 * s).fill(0xfffbd6); }
  sparkle(g, -4 * s, -80 * s, 2.6 * s); sparkle(g, 26 * s, -62 * s, 2 * s); sparkle(g, -30 * s, -60 * s, 2 * s);
}

/** Vẽ công trình `code` trên khối cạnh `size`. */
export function drawBuilding(g: Graphics, code: string, size: number, tier: string): void {
  const hw = CELL_HW * size * .92, hh = CELL_HH * size * .92, s = size / 4;
  if (code === "CT001") { drawGreatTree(g, hw, hh, s); return; }
  g.ellipse(hw * .15, hh * .25, hw * .9, hh * .8).fill({ color: 0x1d2540, alpha: .18 });
  if (tier === "Huyền thoại") {
    g.ellipse(0, -hh * 3.2, hw * .95, hw * .95).fill({ color: 0xffe36e, alpha: .18 });
    diamond(g, hw, hh, 0).fill(dark(BASE[tier]!, .1)).stroke(stroke);
    diamond(g, hw * .82, hh * .82, -3 * s).fill(BASE[tier]!).stroke(stroke);
  } else {
    diamond(g, hw, hh, 0).fill(BASE[tier] ?? 0xd8d3e8).stroke(stroke);
    if (tier === "Đặc biệt") for (const [x, y] of [[-hw * .8, 0], [hw * .8, 0], [0, hh * .8]] as [number, number][]) { g.roundRect(x - 1.6 * s, y - 9 * s, 3.2 * s, 9 * s, 1).fill(0xb7b0cf).stroke(stroke); g.circle(x, y - 10 * s, 1.8 * s).fill(0xffe9a0); }
  }
  const lift = tier === "Huyền thoại" ? -3 * s : 0;
  switch (code) {
    case "CT001": { // Cây Thần: cổ thụ tán nhiều tầng, trái phát sáng
      g.roundRect(-4 * s, lift - 22 * s, 8 * s, 22 * s, 3 * s).fill(0x9b6b4a).stroke(stroke);
      for (const [x, y, r] of [[-12, -30, 13], [12, -32, 12], [0, -44, 15], [-6, -54, 10], [8, -52, 9]] as [number, number, number][])
        g.circle(x * s, lift + y * s, r * s).fill(0x48a866).stroke(stroke).circle(x * s - r * s * .25, lift + y * s - r * s * .3, r * s * .6).fill(0x7fd48a);
      for (const [x, y, c] of [[-14, -26, 0xff6b8a], [10, -38, 0xffe36e], [-2, -50, 0xb06ad6], [16, -28, 0xff9e5e]] as [number, number, number][]) g.circle(x * s, lift + y * s, 2.6 * s).fill(c).stroke({ ...stroke, width: .8 });
      sparkle(g, -22 * s, lift - 52 * s, 3 * s); sparkle(g, 22 * s, lift - 46 * s, 2.5 * s); sparkle(g, 4 * s, lift - 66 * s, 3 * s);
      break;
    }
    case "CT010": { // Lăng Mộ Anh Hùng: đền đá trắng 2 tầng mái
      box(g, hw * .55, hh * .55, 14 * s, 0xf4f1ea, lift); roof(g, hw * .7, hh * .7, lift - 14 * s, 8 * s, 0x4fc1b0);
      box(g, hw * .35, hh * .35, 8 * s, 0xf4f1ea, lift - 18 * s); roof(g, hw * .5, hh * .5, lift - 26 * s, 9 * s, 0x4fc1b0);
      g.roundRect(-3 * s, lift + hh * .55 - 9 * s, 6 * s, 9 * s, 2).fill(0x6b4a3a);
      sparkle(g, 0, lift - 39 * s, 3.5 * s);
      for (const [x, y] of [[-16, -40], [14, -46], [2, -56]] as [number, number][]) g.circle(x * s, lift + y * s, 2.2 * s).fill({ color: 0xbfe9ff, alpha: .85 });
      break;
    }
    case "CT014": { // Cổng Di Cư: vòm đá, xoáy tím hồng
      const w = hw * .55, h = 34 * s;
      g.roundRect(-w - 4 * s, lift - h, 7 * s, h, 2).fill(0xc7c2dc).stroke(stroke).roundRect(w - 3 * s, lift - h, 7 * s, h, 2).fill(0x9d97b8).stroke(stroke);
      g.arc(0, lift - h, w + .5 * s, Math.PI, 0).stroke({ color: LINE, width: 8 * s + 2, alpha: .75 }).arc(0, lift - h, w + .5 * s, Math.PI, 0).stroke({ color: 0xc7c2dc, width: 8 * s });
      g.ellipse(0, lift - h * .62, w * .78, h * .62).fill(0xb06ad6);
      for (let k = 0; k < 3; k++) g.ellipse(0, lift - h * .62, w * (.62 - k * .17), h * (.5 - k * .14)).stroke({ color: k % 2 ? 0xff8fd0 : 0xffd6f2, width: 1.6 * s });
      g.poly([0, lift - h - w - 10 * s, 4 * s, lift - h - w - 4 * s, 0, lift - h - w + 2 * s, -4 * s, lift - h - w - 4 * s]).fill(0x8fe3ff).stroke(stroke);
      sparkle(g, -w - 8 * s, lift - h * .8, 2.5 * s); sparkle(g, w + 8 * s, lift - h * .5, 2.5 * s);
      break;
    }
    case "CT004": case "CT003": { // Suối Nguồn / Hố Xác: vòng đá quanh hố
      const water = code === "CT004";
      g.ellipse(0, -1 * s, hw * .62, hh * .62).fill(0xb9b2c9).stroke(stroke).ellipse(0, -1 * s, hw * .5, hh * .5).fill(water ? 0x4a9ad0 : 0x6b4a3a).ellipse(-hw * .1, -2 * s, hw * .32, hh * .28).fill(water ? 0x8fd3ff : 0x8a6448);
      if (water) { g.roundRect(-1.2 * s, -16 * s, 2.4 * s, 13 * s, 1).fill(0xbfeaff); g.circle(0, -17 * s, 3 * s).fill(0xdff6ff); g.ellipse(hw * .25, 0, 4 * s, 2 * s).fill(0x5fae5a); g.circle(hw * .25, -1.5 * s, 1.8 * s).fill(0xff9ec7); }
      else { for (const [x, y] of [[-6, -3], [5, -1]] as [number, number][]) g.roundRect(x * s - 5 * s, y * s - 1.3 * s, 10 * s, 2.6 * s, 1.3 * s).fill(0xfff6e8).stroke({ ...stroke, width: .8 }); g.circle(8 * s, -12 * s, 1.5 * s).fill(0x3b3448).circle(-6 * s, -16 * s, 1.5 * s).fill(0x3b3448); }
      break;
    }
    case "CT007": case "CT015": { // Tháp Bức Xạ / Tháp Dịch Bệnh
      const toxic = code === "CT015", c = toxic ? 0x9b6b4a : 0xa8b4c8;
      g.poly([-8 * s, 0, 8 * s, 0, 3 * s, -38 * s, -3 * s, -38 * s]).fill(c).stroke(stroke);
      g.poly([0, 0, 8 * s, 0, 3 * s, -38 * s, 0, -38 * s]).fill(dark(c, .2));
      if (toxic) { g.ellipse(0, -40 * s, 9 * s, 4 * s).fill(0x3b3448).stroke(stroke).ellipse(0, -41 * s, 7 * s, 2.5 * s).fill(0x8fd36a); for (const [x, y, r] of [[-3, -47, 2.5], [3, -51, 2], [0, -56, 1.6]] as [number, number, number][]) g.circle(x * s, y * s, r * s).fill({ color: 0xb6f08a, alpha: .9 }).stroke({ ...stroke, width: .7 }); g.circle(-5 * s, -18 * s, 2 * s).fill(0xb06ad6).circle(4 * s, -28 * s, 1.6 * s).fill(0xb06ad6); }
      else { g.circle(0, -44 * s, 6 * s).fill(0x7dff9a).stroke(stroke); shine(g, -2 * s, -46 * s, 1.8 * s); g.circle(0, -44 * s, 10 * s).stroke({ color: 0x7dff9a, width: 1, alpha: .5 }).circle(0, -44 * s, 14 * s).stroke({ color: 0x7dff9a, width: 1, alpha: .3 }); }
      break;
    }
    case "CT008": case "CT016": case "CT011": { // đá dựng: Phong Ấn / Thời Tiết / Tượng Tổ Tiên
      if (code === "CT016") for (const [x, y, c] of [[-14, 2, 0xffb7d5], [14, 2, 0xffe36e], [0, 8, 0xff9e5e], [0, -6, 0xffffff]] as [number, number, number][]) { g.roundRect(x * s - 3 * s, y * s - 9 * s, 6 * s, 9 * s, 2).fill(0xc7c2dc).stroke(stroke); g.circle(x * s, y * s - 5 * s, 1.8 * s).fill(c); }
      if (code === "CT011") { box(g, 7 * s, 3.5 * s, 6 * s, 0xc7c2dc); g.circle(0, -30 * s, 5 * s).fill(0xd8d3e8).stroke(stroke); g.moveTo(0, -25 * s).lineTo(0, -12 * s).moveTo(0, -22 * s).lineTo(-6 * s, -32 * s).moveTo(0, -22 * s).lineTo(6 * s, -32 * s).moveTo(0, -12 * s).lineTo(-3 * s, -6 * s).moveTo(0, -12 * s).lineTo(3 * s, -6 * s).stroke({ color: 0xb7b0cf, width: 2.6 * s, cap: "round" }); g.ellipse(0, -24 * s, 4 * s, 1.6 * s).stroke({ color: 0xff8fa3, width: 1.4 * s }); break; }
      g.poly([-6 * s, 0, 6 * s, 0, 4 * s, -30 * s, -3 * s, -32 * s]).fill(0x9d97b8).stroke(stroke).poly([-6 * s, 0, 0, 0, -1 * s, -31 * s, -3 * s, -32 * s]).fill(0xc7c2dc);
      g.circle(0, -16 * s, 3.5 * s).stroke({ color: code === "CT008" ? 0xc58bff : 0x8fe3ff, width: 1.4 * s });
      if (code === "CT016") sparkle(g, 1 * s, -36 * s, 3 * s, 0xff9ec7);
      break;
    }
    case "CT012": { // Tổ Ấp: tổ rơm và trứng pastel
      g.ellipse(0, -4 * s, hw * .5, hh * .65).fill(0xc99a52).stroke(stroke).ellipse(0, -6 * s, hw * .38, hh * .4).fill(0x9b7240);
      for (const [x, c] of [[-6, 0xffc4dc], [0, 0xbfe6ff], [6, 0xfff0a0]] as [number, number][]) { g.ellipse(x * s, -10 * s, 3.4 * s, 4.4 * s).fill(c).stroke({ ...stroke, width: .8 }); shine(g, x * s - 1 * s, -12 * s, .9 * s); }
      g.poly([0, -24 * s, -3 * s, -27 * s, -1.5 * s, -29 * s, 0, -27.5 * s, 1.5 * s, -29 * s, 3 * s, -27 * s]).fill(0xff6b8a);
      break;
    }
    case "CT009": { // Đấu Trường: sân tròn, rào gỗ, cờ
      g.ellipse(0, -1 * s, hw * .72, hh * .72).fill(0xf0dcb0).stroke(stroke);
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, x = Math.cos(a) * hw * .72, y = Math.sin(a) * hh * .72 - 1 * s; g.roundRect(x - 1 * s, y - 5 * s, 2 * s, 5 * s, .5).fill(0x9b6b4a); }
      for (const [x, c] of [[-hw * .55, 0xff8fa3], [hw * .55, 0x8fc8ff]] as [number, number][]) g.moveTo(x, 0).lineTo(x, -22 * s).stroke({ color: LINE, width: 1.2 }).poly([x, -22 * s, x + 9 * s, -19 * s, x, -16 * s]).fill(c).stroke(stroke);
      g.circle(0, -12 * s, 3 * s).fill(0xe8c374).stroke(stroke).roundRect(-2.5 * s, -9 * s, 5 * s, 8 * s, 2).fill(0xe8c374).stroke(stroke);
      break;
    }
    case "CT013": { // Hầm Ngủ Đông: gò tuyết, cửa tròn
      g.ellipse(0, -6 * s, hw * .62, 16 * s).fill(0xeaf4ff).stroke(stroke).ellipse(-hw * .15, -12 * s, hw * .35, 8 * s).fill(0xffffff);
      g.circle(0, -4 * s, 6 * s).fill(0x8fc8ff).stroke(stroke).circle(2 * s, -4 * s, 1 * s).fill(0xffe36e);
      for (const [x, y, r] of [[8, -24, 2.2], [11, -29, 1.8], [14, -34, 1.4]] as [number, number, number][]) g.moveTo((x - r) * s, (y - r) * s).lineTo((x + r) * s, (y - r) * s).lineTo((x - r) * s, (y + r) * s).lineTo((x + r) * s, (y + r) * s).stroke({ color: 0x6d6a86, width: 1 });
      break;
    }
    case "CT017": { // Mồi Nhử: đùi thịt và lồng bẫy
      g.ellipse(-4 * s, -2 * s, 8 * s, 3 * s).fill(0xc7c2dc).stroke(stroke).ellipse(-4 * s, -6 * s, 5 * s, 4 * s).fill(0xd2703a).stroke(stroke).roundRect(0, -7 * s, 7 * s, 2 * s, 1).fill(0xfff6e8).stroke({ ...stroke, width: .8 });
      g.poly([4 * s, 0, 18 * s, -4 * s, 16 * s, -22 * s, 2 * s, -18 * s]).stroke({ color: 0x9b6b4a, width: 1.6 * s });
      for (let k = 1; k < 4; k++) g.moveTo(4 * s + k * 3.5 * s, -k * s).lineTo(2 * s + k * 3.5 * s, -18 * s - k * s).stroke({ color: 0x9b6b4a, width: 1 });
      break;
    }
    default: { // nhà chung: Đàn Hiến Tế, Lò Lai Ghép, Kho Gene… thân kem, mái màu theo mã
      const hue = [0xff8fa3, 0x8fc8ff, 0xb06ad6, 0x4fc1b0, 0xffb35c][code.charCodeAt(4) % 5]!;
      box(g, hw * .5, hh * .5, 14 * s, 0xfff4e0); roof(g, hw * .62, hh * .62, -14 * s, 12 * s, hue);
      g.roundRect(-2.5 * s, hh * .5 - 9 * s, 5 * s, 8 * s, 2).fill(0x9b6b4a);
      if (code === "CT006") { g.circle(0, -30 * s, 5 * s).fill({ color: 0xbfeaff, alpha: .9 }).stroke(stroke); g.moveTo(-2 * s, -33 * s).quadraticCurveTo(2 * s, -30 * s, -2 * s, -27 * s).stroke({ color: 0xff8fa3, width: 1.2 }); }
      if (code === "CT005") g.roundRect(hw * .3, -30 * s, 4 * s, 10 * s, 1).fill(0x9d97b8).stroke(stroke);
      if (code === "CT002") for (const x of [-hw * .8, hw * .8]) g.ellipse(x, -12 * s, 1.8 * s, 3 * s).fill(0x7fe9e0);
    }
  }
}

/** Tổ đơn 1×1 của sinh vật theo loại, tâm ở gốc. */
/** Vòm đan: nhiều nhánh cong chồng lên nhau, sáng ở bên trái, tối ở bên phải. */
function wovenDome(g: Graphics, w: number, h: number, cols: [number, number, number], rnd: () => number, strands = 14) {
  const [d, m, l] = cols;
  g.ellipse(0, -h * .45, w, h * .62).fill(d);
  g.ellipse(-w * .12, -h * .55, w * .82, h * .5).fill(m);
  for (let k = 0; k < strands; k++) {
    const y = -h * (.1 + rnd() * .9), x0 = -w * (.6 + rnd() * .35), x1 = w * (.6 + rnd() * .35), bend = -h * (.12 + rnd() * .1);
    g.moveTo(x0 * Math.sqrt(1 - Math.min(1, ((y + h * .45) / (h * .65)) ** 2)), y).quadraticCurveTo(0, y + bend, x1 * Math.sqrt(1 - Math.min(1, ((y + h * .45) / (h * .65)) ** 2)), y + rnd() * 1.2)
      .stroke({ color: k % 3 === 0 ? l : k % 3 === 1 ? d : m, width: .55 + rnd() * .35, alpha: .95 });
  }
  g.ellipse(-w * .35, -h * .75, w * .3, h * .14).fill({ color: l, alpha: .7 });
}
function blades(g: Graphics, x: number, y: number, n: number, rnd: () => number, c = 0x4f9a46) {
  for (let k = 0; k < n; k++) { const dx = (rnd() - .5) * 2.4; g.moveTo(x + dx * .3, y).quadraticCurveTo(x + dx * .6, y - 1.6, x + dx, y - 2.4 - rnd() * 1.4).stroke({ color: k % 2 ? c : mix(c, 0xffffff, .3), width: .45, cap: "round" }); }
}
function pebble(g: Graphics, x: number, y: number, r: number, c: number) { g.ellipse(x, y, r, r * .62).fill(c).ellipse(x - r * .3, y - r * .22, r * .45, r * .25).fill(light(c, .35)); }

/** Tổ: vẽ chi tiết nét nhỏ (rơm đan, đá chồng, cành gác) để hòa vào nền, không viền dày. */
export function drawNest(g: Graphics, code: string, abandoned: boolean): void {
  const hw = CELL_HW, hh = CELL_HH, rnd = prng(code.charCodeAt(4) * 977 + (abandoned ? 7 : 1));
  const k = abandoned ? .45 : 0;
  const c = (v: number) => mix(v, 0x8a8a8a, k);
  g.ellipse(.8, .6, hw * .85, hh * .7).fill({ color: 0x1d2540, alpha: .16 });
  switch (code) {
    case "TO002": { // hang đá: đá chồng có cửa hang, rêu trên đỉnh
      const rocks: [number, number, number, number][] = [[-5, -1.5, 3.6, 0x8d8aa0], [4.8, -1.2, 3.4, 0x7f7b93], [-2.5, -5.5, 3.8, 0x9e9ab3], [2.8, -5.8, 3.4, 0x8d8aa0], [0, -9, 3, 0xaaa6be]];
      for (const [x, y, r, col] of rocks) { g.poly([x - r, y + r * .4, x - r * .8, y - r * .6, x - r * .1, y - r, x + r * .8, y - r * .55, x + r, y + r * .4]).fill(c(col)); g.poly([x - r * .1, y - r, x + r * .8, y - r * .55, x + r, y + r * .4, x + r * .2, y + r * .45]).fill(c(dark(col, .2))); g.moveTo(x - r * .6, y - r * .2).lineTo(x - r * .1, y - r * .55).stroke({ color: c(light(col, .4)), width: .4 }); }
      g.ellipse(.4, -1.4, 2.4, 2.6).fill(0x22202e); g.ellipse(.4, -2.4, 1.6, .8).fill({ color: 0x000000, alpha: .3 });
      g.ellipse(-.5, -11.2, 3.2, 1.1).fill(c(0x6fae5a)); g.ellipse(-1.2, -11.6, 1.6, .5).fill(c(0x9ad07a));
      blades(g, -7, .8, 3, rnd, c(0x5f9a4a)); blades(g, 7.5, .6, 3, rnd, c(0x5f9a4a));
      break;
    }
    case "TO003": { // hang thú săn: gò đất, miệng hang sâu, xương và vết cào
      g.ellipse(0, -2.4, 8, 4.6).fill(c(0x7d5a3e)); g.ellipse(-1.4, -3.6, 6, 3).fill(c(0x98714e)); g.ellipse(-3, -5, 2.6, 1).fill({ color: c(0xc29a6c), alpha: .6 });
      for (let q = 0; q < 6; q++) pebble(g, (rnd() - .5) * 13, -rnd() * 3.5, .5 + rnd() * .4, c(0x6a4c34));
      g.ellipse(1.2, -1.2, 3, 2.3).fill(0x1f1611); g.ellipse(1.2, -2.2, 2.2, .9).fill({ color: 0x000000, alpha: .35 });
      for (const [x, y, r] of [[-5.5, .6, .3], [6, .2, -.4]] as [number, number, number][]) { g.moveTo(x - 1.6, y).lineTo(x + 1.6, y + r).stroke({ color: c(0xf6ecd8), width: .8, cap: "round" }); for (const e of [-1.6, 1.6]) g.circle(x + e, y + (e > 0 ? r : 0) - .3, .45).circle(x + e, y + (e > 0 ? r : 0) + .3, .45).fill(c(0xf6ecd8)); }
      for (const x of [-4, -3, -2]) g.moveTo(x, -5.6).lineTo(x + 1, -3.8).stroke({ color: 0x4a3322, width: .35 });
      blades(g, -7.5, .8, 3, rnd); blades(g, 7.8, .5, 2, rnd);
      break;
    }
    case "TO004": { // lều da: cột chéo ở đỉnh, mảnh da khâu, bếp lửa
      g.poly([-6.5, 0, -.3, -12, 0, 1.4]).fill(c(0xf3e2c8)); g.poly([0, 1.4, -.3, -12, 6.5, 0]).fill(c(0xd8bd9c));
      for (const [y, w] of [[-4, 4.6], [-8, 2.2]] as [number, number][]) g.moveTo(-w, y + 1).quadraticCurveTo(0, y + 2, w, y + 1).stroke({ color: c(0xa88462), width: .4 });
      g.moveTo(-3, -6).lineTo(-2.2, -5).moveTo(2.4, -4.5).lineTo(3.2, -5.4).stroke({ color: c(0xff8fa3), width: .7 });
      for (const [x2, y2] of [[-2.2, -15], [1.8, -15.2], [0, -15.8]] as [number, number][]) g.moveTo(-.3, -11.5).lineTo(x2, y2).stroke({ color: c(0x6b4a30), width: .6, cap: "round" });
      g.poly([-1.6, .8, -.3, -4.2, 1.2, .9]).fill(0x3d2c20);
      g.ellipse(6.8, 1.6, 1.8, .8).fill(0x5d5654); g.poly([5.9, 1.4, 6.8, -1.6, 7.6, 1.4]).fill(abandoned ? 0x6a6a6a : 0xffa23a); if (!abandoned) g.poly([6.4, 1.2, 6.8, -.4, 7.2, 1.2]).fill(0xffe36e);
      blades(g, -7, .9, 3, rnd);
      break;
    }
    case "TO005": { // tổ trên cây: cây nhỏ, tổ đan gác trên cành
      g.moveTo(0, 0).quadraticCurveTo(-.8, -6, .2, -12).stroke({ color: c(0x7a4f33), width: 1.8, cap: "round" });
      g.moveTo(.1, -7).lineTo(3.5, -10).stroke({ color: c(0x7a4f33), width: .8, cap: "round" });
      leafCluster(g, -2.5, -15, 4.2, rnd); leafCluster(g, 3, -15.5, 3.8, rnd); leafCluster(g, 0, -18.5, 4, rnd);
      g.ellipse(3.6, -10.2, 2.6, 1.3).fill(c(0x8a6438)); for (let q = 0; q < 5; q++) g.moveTo(1.2, -10.6 + q * .3).lineTo(6, -10.2 + q * .25 - rnd() * .5).stroke({ color: c(q % 2 ? 0xc9a062 : 0x6e4e2c), width: .35 });
      g.ellipse(3.6, -11, 1.6, .5).fill(0x3a2a1a);
      blades(g, -2, .6, 3, rnd); blades(g, 2.4, .6, 2, rnd);
      break;
    }
    case "TO006": { // nhà cành trên nước: đống cành gác chéo, vòng nước gợn
      g.ellipse(0, .2, 10, 4.4).fill({ color: 0x3f8fc4, alpha: .55 }); g.ellipse(0, .2, 10, 4.4).stroke({ color: 0xbfe9ff, width: .5, alpha: .8 });
      g.ellipse(0, -2.2, 7, 4.2).fill(c(0x6e4e34)); g.ellipse(-1, -3.2, 5.4, 3).fill(c(0x8a6448));
      for (let q = 0; q < 16; q++) { const a = rnd() * Math.PI, r = 3 + rnd() * 4, x = Math.cos(a) * r, y = -2.4 - Math.sin(a) * r * .55, L = 1.6 + rnd() * 2.2, t = (rnd() - .5) * 1.6; g.moveTo(x - L * Math.cos(t), y - L * Math.sin(t) * .5).lineTo(x + L * Math.cos(t), y + L * Math.sin(t) * .5).stroke({ color: c(q % 3 ? 0x5a3c26 : 0xb08458), width: .55, cap: "round" }); }
      g.ellipse(1.6, -.6, 1.7, 1.2).fill(0x24180f);
      for (const x of [-7.6, 7]) { g.ellipse(x, 1.6, 1.3, .55).fill(0x5fb65a); }
      break;
    }
    default: { // tổ cỏ: vòm rơm đan, cửa tròn, cỏ và hoa quanh chân
      wovenDome(g, 7, 9.5, [c(0x9a7a3a), c(0xc9a85a), c(0xf0d890)], rnd, 18);
      g.ellipse(1.2, -2, 2.1, 2.4).fill(0x3a2c1a); g.ellipse(1.2, -3.4, 2.1, .8).fill({ color: c(0xe8cf80), alpha: .9 });
      for (let q = 0; q < 6; q++) { const x = -5 + rnd() * 10; g.moveTo(x, -9.2 + rnd()).lineTo(x + (rnd() - .5) * 2, -11.5 - rnd()).stroke({ color: c(0xdcc070), width: .4 }); }
      blades(g, -6.5, .8, 4, rnd); blades(g, 6.8, .6, 4, rnd); blades(g, -2, 1.4, 2, rnd);
      if (!abandoned) for (const [x, y, col] of [[-6, .2, 0xffc0d4], [6.4, 0, 0xfff4f8], [-3.6, 1.3, 0xfff09a]] as [number, number, number][]) g.circle(x, y - 2.2, .55).fill(col);
    }
  }
}

/**
 * Khu tổ theo cấp: cấp 1 một tổ nhỏ (1×1); cấp 2 tổ to (2×2); cấp 3 tổ chính và hai tổ phụ (2×2).
 * Trả về Container để nướng thành texture.
 */
export function nestGroup(code: string, abandoned: boolean, level: number): Container {
  const c = new Container();
  const add = (x: number, y: number, z: number) => { const g = new Graphics(); drawNest(g, code, abandoned); g.position.set(x, y); g.scale.set(z); c.addChild(g); };
  if (level <= 1) add(0, 0, 1);
  else if (level === 2) add(0, 1, 1.8);
  else { add(-9, -3, 1); add(9, -3, 1); add(0, 3, 1.7); }
  return c;
}

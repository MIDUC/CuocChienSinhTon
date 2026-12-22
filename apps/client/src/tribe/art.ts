/** Hình vẽ bằng code cho làng: nhà dân, sáu công trình thường và các mẫu người. Gốc (0,0) là tâm khối trên mặt đất. */
import { Container, Graphics } from "pixi.js";
import { CELL_HH, CELL_HW, box, dark, diamond, light, prng, roof, shine, sparkle, stroke } from "../render/plots.js";
import type { Look } from "./layout.js";

const WOOD = 0xb98556, WALL = 0xf6ead2, THATCH = 0xd9b265, TILE = 0x5a7f9e, JADE = 0x4fae9b, INK = 0x3b4466;
const thin = { color: INK, width: .5, alpha: .8 };

/** Nhà dân, mái đổi từ rơm sang ngói rồi ngói ngọc khi bộ lạc lên cấp. */
export function drawHouse(g: Graphics, tier: number, variant: number): void {
  const hw = CELL_HW * 2 * .82, hh = CELL_HH * 2 * .82, tall = tier >= 3 && variant % 3 === 0;
  const top = tier === 0 ? THATCH : tier < 3 ? [0xc8704f, 0xb8643f, TILE][variant % 3]! : [JADE, TILE, 0xc8704f][variant % 3]!;
  g.ellipse(2, 2, hw, hh * .9).fill({ color: 0x1d2540, alpha: .16 });
  box(g, hw * .72, hh * .72, 8, WALL); if (tall) { roof(g, hw * .9, hh * .9, -8, 4, top); box(g, hw * .5, hh * .5, 6, WALL, -10); }
  const base = tall ? -16 : -8, w = tall ? .68 : .95;
  roof(g, hw * w, hh * w, base, 9, top);
  if (tier === 0) for (let k = 1; k < 4; k++) g.moveTo(-hw * w + k * 3.4, base + k * 1.6).lineTo(-k * .3, base - 8 + k * .8).stroke({ color: dark(THATCH, .3), width: .5 });
  g.poly([-6.2, hh * .72 - 3.4, -3, hh * .72 - 1.8, -3, hh * .72 - 7.2, -6.2, hh * .72 - 8.6]).fill(dark(WOOD, .3));
  g.poly([4, hh * .72 - 5, 7, hh * .72 - 6.4, 7, hh * .72 - 9, 4, hh * .72 - 7.6]).fill(0xffe39a).stroke(thin);
}

export function drawSite(g: Graphics): void {
  const hw = CELL_HW * 3 * .84, hh = CELL_HH * 3 * .84;
  diamond(g, hw, hh).fill({ color: 0xc9a77a, alpha: .55 }).stroke({ color: 0x8a6a45, width: 1.2, alpha: .8 });
  for (const [x, y] of [[-hw, 0], [hw, 0], [0, hh], [0, -hh]] as const) g.roundRect(x - 1, y - 7, 2, 8, .6).fill(WOOD).stroke(thin);
  g.roundRect(-1.2, -11, 2.4, 12, .6).fill(0xffffff).roundRect(-6, -6.2, 12, 2.4, .6).fill(0xffffff);
}

/** Sáu công trình theo thứ tự BUILDINGS; cấp càng cao càng to và thêm chi tiết. */
export function drawWork(g: Graphics, kind: number, level: number): void {
  const hw = CELL_HW * 3 * .92, hh = CELL_HH * 3 * .92, s = .85 + level * .07, rnd = prng(kind * 131 + level);
  if (kind !== 0) { g.ellipse(3, 3, hw, hh * .9).fill({ color: 0x1d2540, alpha: .15 }); diamond(g, hw * .96, hh * .96).fill(0xd9c49a).stroke({ ...stroke, alpha: .35 }); }
  switch (kind) {
    case 0: { // ruộng bậc: bờ đất, nước, lúa chín dần theo cấp
      diamond(g, hw, hh).fill(0xa0794c).stroke(stroke);
      const ripe = level >= 3 ? 0xf0c64a : 0x7fc24f;
      for (const [a, b] of [[-.5, 0], [.5, 0], [0, -.5], [0, .5]] as const) {
        const x = a * hw * .96, y = b * hh * .96;
        g.poly([x, y - hh * .42, x + hw * .42, y, x, y + hh * .42, x - hw * .42, y]).fill(0x8fd0d6);
        for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) {
          const u = (r - 1.5) / 4.6, v = (k - 2) / 5.6, px = x + (u - v) * hw * .4, py = y + (u + v) * hh * .4;
          g.moveTo(px, py).lineTo(px - .8, py - 3.2 - level * .5).moveTo(px, py).lineTo(px + 1, py - 2.8 - level * .5).stroke({ color: k % 2 ? ripe : light(ripe, .2), width: .9, cap: "round" });
        }
      }
      break;
    }
    case 1: { // kho lương: nhà sàn tròn mái rơm, thêm kho nhỏ theo cấp
      const silo = (x: number, y: number, k: number) => {
        for (const d of [-6, 0, 6]) g.roundRect(x + d * k - .9, y - 4 * k, 1.8, 5 * k, .4).fill(dark(WOOD, .25));
        g.poly([x - 9 * k, y - 4 * k, x + 9 * k, y - 4 * k, x + 9 * k, y - 15 * k, x - 9 * k, y - 15 * k]).fill(WOOD).ellipse(x, y - 4 * k, 9 * k, 3.4 * k).fill(WOOD);
        for (const d of [-5, 0, 5]) g.moveTo(x + d * k, y - 1.4 * k).lineTo(x + d * k, y - 14 * k).stroke({ color: dark(WOOD, .25), width: .6 });
        g.poly([x - 12 * k, y - 14 * k, x, y - 26 * k, x + 12 * k, y - 14 * k]).fill(THATCH).ellipse(x, y - 14 * k, 12 * k, 4 * k).fill(dark(THATCH, .12)).poly([x - 11 * k, y - 15 * k, x, y - 26 * k, x + 1, y - 13 * k]).fill(light(THATCH, .25));
        g.roundRect(x - 2.4 * k, y - 10 * k, 4.8 * k, 7 * k, 1).fill(dark(WOOD, .45));
      };
      if (level >= 3) silo(-12, -4, .7 * s); if (level >= 5) silo(13, -4, .7 * s);
      silo(0, 3, s); g.ellipse(13, 6, 3.4, 2.4).fill(0xe8c98a).stroke(thin).ellipse(16.5, 4.5, 3, 2.2).fill(0xf2d9a2).stroke(thin);
      break;
    }
    case 2: { // xưởng gỗ đá: lán, đống gỗ tròn, đá tảng
      box(g, 11 * s, 5.5 * s, 9 * s, WALL, -3); roof(g, 14 * s, 7 * s, -3 - 9 * s, 7 * s, 0xb8643f);
      for (let k = 0; k < Math.min(6, level + 2); k++) { const x = -17 + (k % 3) * 4.2, y = 5 - Math.floor(k / 3) * 3.4; g.roundRect(x, y - 3, 9, 3.6, 1.8).fill(WOOD).stroke(thin).circle(x + 1.6, y - 1.2, 1.4).fill(0xf0d3a4); }
      for (let k = 0; k < level + 1; k++) { const x = 9 + rnd() * 9, y = 3 + rnd() * 4; g.poly([x - 3.4, y, x - 2, y - 4, x + 1.6, y - 4.6, x + 3.6, y - .6]).fill(0xb7b4c2).stroke(thin).poly([x - 2, y - 4, x + 1.6, y - 4.6, x, y - 2]).fill(0xe0deea); }
      break;
    }
    case 3: { // nhà thợ mộc: khung nhà đang dựng, giàn giáo
      box(g, 12 * s, 6 * s, 4, 0xcbb79a, -1);
      for (const [x, y] of [[-11, -2], [0, 3.6], [11, -2], [0, -7]] as const) g.roundRect(x * s - .9, y - 20 * s, 1.8, 19 * s, .4).fill(WOOD).stroke({ ...thin, width: .3 });
      const y = -20 * s; g.poly([-11 * s, y - 2, 0, y + 3.6, 11 * s, y - 2, 0, y - 7]).stroke({ color: dark(WOOD, .15), width: 1.8 });
      g.moveTo(-11 * s, y - 2).lineTo(0, y - 11).lineTo(11 * s, y - 2).moveTo(0, y + 3.6).lineTo(0, y - 11).stroke({ color: WOOD, width: 1.6 });
      if (level >= 2) g.poly([-11 * s, y - 2, 0, y - 11, 0, y + 3.6]).fill({ color: 0xc8704f, alpha: .95 }).stroke(stroke);
      if (level >= 4) g.poly([11 * s, y - 2, 0, y - 11, 0, y + 3.6]).fill(dark(0xc8704f)).stroke(stroke);
      for (let k = 0; k < 3; k++) g.poly([12, 7 - k * 1.6, 21, 2.5 - k * 1.6, 22.5, 3.2 - k * 1.6, 13.5, 7.7 - k * 1.6]).fill(k % 2 ? 0xe0b483 : 0xcf9d67).stroke({ ...thin, width: .3 });
      break;
    }
    case 4: { // y quán: nhà mái xanh, luống thuốc, nồi sắc
      box(g, 12 * s, 6 * s, 10 * s, WALL, -3); roof(g, 15 * s, 7.5 * s, -3 - 10 * s, 8 * s, 0x6aa84f);
      if (level >= 3) { box(g, 7 * s, 3.5 * s, 6 * s, WALL, -3 - 14 * s); roof(g, 10 * s, 5 * s, -3 - 20 * s, 7 * s, 0x6aa84f); }
      g.roundRect(-9, -8, 6, 6, 1).fill(0xffffff).stroke(thin).roundRect(-6.7, -7.2, 1.4, 4.4, .3).fill(0xd84a4a).roundRect(-8.2, -5.7, 4.4, 1.4, .3).fill(0xd84a4a);
      for (let k = 0; k < 4 + level; k++) { const x = -18 + rnd() * 12, y = 3 + rnd() * 4; g.circle(x, y, 1.6).fill(0x5fae5a).circle(x + .4, y - 1.4, .8).fill([0xff9ec7, 0xffe36e, 0xc58bff][k % 3]!); }
      g.ellipse(13, 4, 3.6, 2.6).fill(0x5b4a44).stroke(thin).ellipse(13, 2.6, 2.6, 1).fill(0x9fd36a).circle(13.5, -2, 1.4).fill({ color: 0xffffff, alpha: .6 }).circle(12, -5, 1).fill({ color: 0xffffff, alpha: .45 });
      break;
    }
    default: { // tụ linh trận: vòng đá, trận đồ phát sáng, linh thạch ở giữa
      g.ellipse(0, 0, hw * .74, hh * .74).fill(0x3b4a78).stroke(stroke);
      g.ellipse(0, 0, hw * .62, hh * .62).stroke({ color: 0x8ff3ff, width: 1.4 }).ellipse(0, 0, hw * .36, hh * .36).stroke({ color: 0x8ff3ff, width: 1 });
      const pillars = 4 + level;
      for (let k = 0; k < pillars; k++) {
        const a = (k / pillars) * Math.PI * 2 + .4, x = Math.cos(a) * hw * .62, y = Math.sin(a) * hh * .62;
        g.moveTo(0, 0).lineTo(x, y).stroke({ color: 0x8ff3ff, width: .6, alpha: .6 });
        g.roundRect(x - 1.5, y - 8 * s, 3, 8.6 * s, .8).fill(0xd8d3e8).stroke(thin).circle(x, y - 9 * s, 1.4).fill(0x8ff3ff);
      }
      g.ellipse(0, -8 * s, 9 * s, 14 * s).fill({ color: 0x8ff3ff, alpha: .2 });
      g.poly([0, -24 * s, 4.6 * s, -13 * s, 0, -3 * s, -4.6 * s, -13 * s]).fill(0x63d8ea).stroke(stroke).poly([0, -24 * s, 0, -3 * s, -4.6 * s, -13 * s]).fill(0xc4f7ff);
      sparkle(g, 8 * s, -23 * s, 2.4); sparkle(g, -9 * s, -17 * s, 1.8);
    }
  }
}

interface Dress { robe: number; hair?: number; size: number; hat?: "straw" | "head" | "helmet"; tool?: "hoe" | "axe" | "hammer" | "spear" | "staff" | "sword"; glow?: number; sword?: boolean }
const DRESS: Record<Look, Dress> = {
  child: { robe: 0xffb45e, size: .72 }, elder: { robe: 0x8d8aa0, hair: 0xf2f2f6, size: .95, tool: "staff" },
  farm: { robe: 0x7fae5a, size: 1, hat: "straw", tool: "hoe" }, gather: { robe: 0xa8744a, size: 1, hat: "head", tool: "axe" },
  build: { robe: 0x5f93c4, size: 1, hat: "head", tool: "hammer" }, guard: { robe: 0xb4483f, size: 1.05, hat: "helmet", tool: "spear" },
  qi: { robe: 0xdff1ff, size: 1.02, tool: "sword" }, foundation: { robe: 0x9fd8c8, size: 1.05, tool: "sword", glow: 0x9fe8d8 },
  core: { robe: 0xffd873, size: 1.1, glow: 0xffe36e, sword: true }, nascent: { robe: 0xc9a2ff, hair: 0xf4f0ff, size: 1.15, glow: 0xd9b8ff, sword: true },
};
export const flies = (look: Look): boolean => !!DRESS[look].sword;

/** Người cao khoảng 13 điểm, đầu to, viền mảnh. Chân ở gốc. */
export function person(look: Look): Container {
  const d = DRESS[look], g = new Graphics(), skin = 0xffdcb8, hair = d.hair ?? 0x3a2c33, line = { color: INK, width: .55, alpha: .9 };
  if (d.glow) g.ellipse(0, -6, 6.4, 9).fill({ color: d.glow, alpha: .3 });
  if (d.sword) { g.poly([-8, .6, 7, .6, 10, 1.5, 7, 2.4, -8, 2.4]).fill(0xe8f4ff).stroke(line).roundRect(-9.6, .2, 1.8, 2.8, .4).fill(0xe0a93a); }
  else g.ellipse(0, .2, 3.6, 1.4).fill({ color: 0x1d2540, alpha: .22 });
  if (d.tool === "sword") g.moveTo(3.4, -9).lineTo(-3.6, -2).stroke({ color: 0x8a6a45, width: 1.1, cap: "round" });
  g.roundRect(-1.9, -2, 1.5, 2.2, .5).fill(0x5b4a44).roundRect(.4, -2, 1.5, 2.2, .5).fill(0x5b4a44);
  g.poly([-1.9, -7, 1.9, -7, 3.2, -1.2, -3.2, -1.2]).fill(d.robe).stroke(line).poly([.4, -7, 1.9, -7, 3.2, -1.2, 1, -1.2]).fill(dark(d.robe, .16)).rect(-2.4, -4.6, 4.8, .9).fill(dark(d.robe, .4));
  const tool = d.tool;
  if (tool && tool !== "sword") {
    g.moveTo(3.6, .2).lineTo(3.6, tool === "spear" ? -14 : tool === "staff" ? -9 : -8.4).stroke({ color: 0x8a5f3a, width: .8, cap: "round" });
    if (tool === "hoe") g.poly([3.2, -8.8, 6.2, -8, 6, -7, 3.2, -7.6]).fill(0x9aa3b8).stroke({ ...line, width: .3 });
    if (tool === "axe") g.poly([3.8, -8.8, 6.2, -9.6, 6.4, -6.2, 3.8, -7]).fill(0xc4cbd8).stroke({ ...line, width: .3 });
    if (tool === "hammer") g.roundRect(1.8, -9.6, 4, 2, .4).fill(0x8b93a6).stroke({ ...line, width: .3 });
    if (tool === "spear") g.poly([3.6, -17, 4.7, -13.8, 2.5, -13.8]).fill(0xdfe6f2).stroke({ ...line, width: .3 }).rect(2.9, -13.6, 1.4, 1).fill(0xe04848);
    g.circle(3.3, -4.4, .8).fill(skin);
  }
  g.circle(0, -9.4, 3.1).fill(skin).stroke(line);
  g.moveTo(-3.1, -9).arc(0, -9.6, 3.2, Math.PI * .96, Math.PI * 2.04).closePath().fill(hair);
  if (!d.hat) g.circle(0, -13, 1.2).fill(hair);
  if (d.hat === "straw") g.poly([-5, -10.4, 0, -14.6, 5, -10.4]).fill(0xf0cf7a).stroke(line);
  if (d.hat === "head") g.rect(-3.1, -11, 6.2, 1.2).fill(light(d.robe, .5));
  if (d.hat === "helmet") g.arc(0, -10.2, 3.4, Math.PI, 0).closePath().fill(0x9aa3b8).stroke(line).circle(0, -14, .9).fill(0xe04848);
  g.circle(-.9, -8.9, .42).fill(INK).circle(1.3, -8.9, .42).fill(INK).circle(-1.9, -8, .5).fill({ color: 0xff8f8f, alpha: .6 }).circle(2.2, -8, .5).fill({ color: 0xff8f8f, alpha: .6 });
  if (look === "elder") g.poly([-1, -7.2, 1.4, -7.2, .3, -4.4]).fill(0xffffff);
  if (d.sword) shine(g, 5, 1.2, .5);
  g.scale.set(d.size);
  const c = new Container(); c.addChild(g); return c;
}

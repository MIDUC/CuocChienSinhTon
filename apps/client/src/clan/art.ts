/**
 * Hình tạm vẽ bằng code cho công trình 1 ô và các mẫu người. Gốc (0,0) là tâm ô trên mặt đất.
 * Hình thật do ChatGPT vẽ: đặt file vào `hinh/` theo mã công trình (hinh/BL0001.png), game tự dùng thay hình tạm.
 */
import { Container, Graphics, Sprite, type Texture } from "pixi.js";
import { CELL_HH, CELL_HW, box, dark, diamond, light, prng, roof, shine } from "../render/plots.js";
import { RICE, STONE, WOOD as WOOD_GOOD, SPIRIT_STONE, isHome, type BuildingRow } from "../../../server/src/clan/catalog.js";
import type { Look } from "./layout.js";

const files = import.meta.glob("./hinh/*.{png,webp}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const pictures = new Map(Object.entries(files).map(([path, url]) => [Number(/BL(\d{4})/.exec(path)?.[1] ?? 0), url]));
export const pictureOf = (id: number): string | undefined => pictures.get(id);

const WOOD = 0xb98556, WALL = 0xf6ead2, THATCH = 0xd9b265, INK = 0x3b4466;
const thin = { color: INK, width: .35, alpha: .75 };
/** Theo thứ tự PATHS. */
export const PATH_COLOR = [0x63d8ea, 0xffc94a, 0xc4cbd8, 0xb0306a, 0x5a86d8, 0xff8fb0, 0xd8704a, 0xa98be8, 0x7fb04f, 0x3f9a86] as const;
const ROOFS = [THATCH, 0xc8704f, 0x5a7f9e, 0x4fae9b, 0xb8643f, 0x8d6fb0];
/** Số chọn màu ổn định theo tên ngành. */
const tone = (text: string) => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Loại hình tạm: nơi làm ra hàng vẽ theo hàng, còn lại vẽ theo tác dụng. */
type Shape = "home" | "food" | "wood" | "stone" | "store" | "build" | "heal" | "birth" | "guard" | "site" | "temple" | "shop" | "shed";
const FARMS = ["Trồng trọt", "Chăn nuôi", "Săn bắt, thủy sản, hái lượm"];
function shapeOf(b: BuildingRow): Shape {
  if (isHome(b)) return "home";
  if (b.effect === "cho_tu") return "site";
  if (b.path) return "temple";
  if (b.makes === RICE || (FARMS.includes(b.group) && !b.needs)) return "food";
  if (b.makes === WOOD_GOOD) return "wood";
  if (b.makes === STONE || b.makes === SPIRIT_STONE || b.group === "Khai đá và mỏ") return "stone";
  const by: Partial<Record<BuildingRow["effect"], Shape>> = { kho: "store", xay: "build", tu_vong: "heal", sinh: "birth", phong_thu: "guard", dot_pha: "temple", toc_do_tu: "temple", trieu_hoi: "temple", tin_nguong: "temple" };
  return by[b.effect] ?? (b.silver ? "shop" : "shed");
}
export function drawCell(g: Graphics, b: BuildingRow, level: number): void {
  const hw = CELL_HW * .86, hh = CELL_HH * .86, rnd = prng(b.id * 977 + 5), up = level * .7;
  const house = (top: number, wall = WALL) => {
    const h = 4 + up * .6;
    box(g, hw * .62, hh * .62, h, wall); roof(g, hw * .84, hh * .84, -h, 4.6 + up * .3, top);
    g.poly([-3.4, hh * .62 - 1.7, -1.6, hh * .62 - .8, -1.6, hh * .62 - 4, -3.4, hh * .62 - 4.8]).fill(dark(WOOD, .3));
    g.poly([1.8, hh * .62 - 2.2, 3.4, hh * .62 - 3, 3.4, hh * .62 - 4.4, 1.8, hh * .62 - 3.6]).fill(0xffe39a);
  };
  const plate = (c: number) => { diamond(g, hw, hh).fill(c).stroke(thin); };
  const shape = shapeOf(b);
  if (shape !== "food") g.ellipse(1, .8, hw * .9, hh * .85).fill({ color: 0x1d2540, alpha: .16 });
  switch (shape) {
    case "home":
      if (/^lều/i.test(b.name) && level < 2) { g.poly([-7, 1, 0, 4, 7, 1, .6, -10, -.6, -10]).fill(0xc79a68).stroke(thin).poly([-7, 1, 0, 4, 0, -10, -.6, -10]).fill(0xdcb482).poly([-3.6, 2.4, -1.4, 3.4, -1.8, -2.6]).fill(dark(WOOD, .45)); g.moveTo(-1.6, -12.4).lineTo(.6, -9.6).moveTo(1.6, -12.4).lineTo(-.6, -9.6).stroke({ color: dark(WOOD, .3), width: .7 }); break; }
      house(level >= 4 ? [0x4fae9b, 0x5a7f9e][b.id % 2]! : level >= 2 ? [0xc8704f, 0x5a7f9e, 0xb8643f][b.id % 3]! : [THATCH, 0xcfa257, 0xe0bf74][b.id % 3]!, b.id % 3 === 2 ? 0xe0b98a : WALL); break;
    case "food":
        if (/(^| )(ao|cá|bến|hồ|đầm|vịt|tôm|cua|lưới)( |$)/i.test(b.name)) { plate(0xb89162); g.ellipse(0, 0, hw * .72, hh * .7).fill(0x5fb6d8).ellipse(-1.5, -.6, 2.6, .8).fill({ color: 0xffffff, alpha: .5 }); for (const [x, y] of [[-2, 1], [2.4, .2], [.4, -1.4]] as const) g.ellipse(x, y, 1.1, .5).fill(0xff9e5e); }
        else if (b.group === "Chăn nuôi") { plate(0xc9b07a); box(g, 3, 1.5, 3, WALL, -1.2); roof(g, 3.9, 1.9, -4.2, 2.4, 0xc8704f); for (const [x, y] of [[-4, .8], [3.6, 1.4], [.6, 2.4]] as const) g.circle(x, y, .9).fill(0xffffff).circle(x + .7, y - .8, .5).fill(0xffffff).circle(x + .8, y - 1.3, .3).fill(0xe04848); }
        else if (b.group !== "Trồng trọt") house(ROOFS[tone(b.group) % ROOFS.length]!);
        else {
          const crop = [0x7fc24f, 0xf0c64a, 0x4f9a46][b.id % 3]!; plate(0xa0794c); if (b.id % 4 === 0) diamond(g, hw * .86, hh * .86).fill(0x8fd0d6);
          for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const u = (r - 1.5) / 4.6, v = (k - 1.5) / 4.6, x = (u - v) * hw, y = (u + v) * hh; g.moveTo(x, y).lineTo(x - .5, y - 1.8 - up * .3).moveTo(x, y).lineTo(x + .6, y - 1.5 - up * .3).stroke({ color: (r + k) % 2 ? crop : light(crop, .25), width: .7, cap: "round" }); }
        }
      break;
    case "wood":
        if (b.id % 2) house(0x7a9a4a, 0xd8b98a); else g.poly([-6, -.5, 0, -7, 6, -.5]).fill(0x7a9a4a).stroke(thin);
        for (let k = 0; k < 2 + Math.min(3, level); k++) { const x = -7 + (k % 3) * 2.6, y = 3 - Math.floor(k / 3) * 1.8; g.roundRect(x, y - 1.8, 5.4, 2, 1).fill(WOOD).stroke(thin).circle(x + 1, y - .8, .8).fill(0xf0d3a4); }
      break;
    case "stone":
        plate(0xb9ad98); for (let k = 0; k < 4 + level; k++) { const x = (rnd() - .5) * 9, y = (rnd() - .5) * 3.4, r = 1.3 + rnd() * 1.3; g.poly([x - r, y, x - r * .6, y - r * 1.4, x + r * .5, y - r * 1.6, x + r, y - .2]).fill(0xb7b4c2).stroke(thin).poly([x - r * .6, y - r * 1.4, x + r * .5, y - r * 1.6, x, y - r * .7]).fill(0xe4e2ee); }
      break;
    case "store":
      for (const d of [-3, 3]) g.roundRect(d - .5, -1.6, 1, 2.6, .2).fill(dark(WOOD, .25));
      g.roundRect(-4.4, -7.4 - up, 8.8, 6.4 + up, 1).fill(WOOD).stroke(thin); for (const d of [-2, 0, 2]) g.moveTo(d, -1.4).lineTo(d, -7 - up).stroke({ color: dark(WOOD, .25), width: .35 });
      g.poly([-5.8, -7 - up, 0, -12 - up, 5.8, -7 - up]).fill(THATCH).stroke(thin).poly([-5.4, -7.2 - up, 0, -12 - up, .4, -7 - up]).fill(light(THATCH, .25)); break;
    case "build":
      for (const [x, y] of [[-5.4, 0], [0, 2.6], [5.4, 0], [0, -2.6]] as const) g.roundRect(x - .5, y - 9 - up, 1, 9 + up, .2).fill(WOOD);
      g.poly([-5.4, -9 - up, 0, -6.4 - up, 5.4, -9 - up, 0, -11.6 - up]).stroke({ color: dark(WOOD, .2), width: 1 }); g.poly([-5.4, -9 - up, 0, -13 - up, 0, -6.4 - up]).fill(0xc8704f).stroke(thin); break;
    case "heal": house(0x6aa84f); g.roundRect(-1.6, -9.6 - up, 3.2, 3.2, .5).fill(0xffffff).rect(-.4, -9.2 - up, .8, 2.4).fill(0xd84a4a).rect(-1.2, -8.4 - up, 2.4, .8).fill(0xd84a4a); break;
    case "birth": house(0xff9ec7); g.circle(-.7, -9.4 - up, .9).circle(.7, -9.4 - up, .9).fill(0xff5a7a).poly([-1.5, -9 - up, 1.5, -9 - up, 0, -7.2 - up]).fill(0xff5a7a); break;
    case "guard":
      if (!/tháp|chòi|đài|lầu|vọng/i.test(b.name)) { for (let k = 0; k < 7; k++) { const x = -hw * .8 + k * 2.2, y = k * 1.05 - 3; g.poly([x - .8, y, x - .8, y - 6 - up, x, y - 7.4 - up, x + .8, y - 6 - up, x + .8, y]).fill(k % 2 ? WOOD : light(WOOD, .15)).stroke(thin); } }
      else { g.poly([-4, 1, 4, 1, 2.8, -10 - up, -2.8, -10 - up]).fill(WOOD).stroke(thin).moveTo(-3.6, -1).lineTo(3, -8).moveTo(3.6, -1).lineTo(-3, -8).stroke({ color: dark(WOOD, .3), width: .6 }); g.rect(-4, -12 - up, 8, 2.4).fill(dark(WOOD, .15)).stroke(thin); g.poly([-5, -13.6 - up, 0, -17.6 - up, 5, -13.6 - up]).fill(0xb4483f).stroke(thin); }
      break;
    case "site": case "temple": {
      const c = Array.isArray(b.path) ? PATH_COLOR[b.path[0]!]! : 0xb9a6ff;
      diamond(g, hw * .92, hh * .92).fill(0xd8d3e8).stroke(thin); diamond(g, hw * .7, hh * .7, -1).fill(0xeeeaf6).stroke(thin); g.ellipse(0, -1, hw * .46, hh * .46).stroke({ color: c, width: .8 });
      g.ellipse(0, -6, 5, 7 + up).fill({ color: c, alpha: .22 });
      if (shape === "site") g.poly([0, -12 - up, 2.4, -6.5, 0, -1.6, -2.4, -6.5]).fill(c).stroke(thin).poly([0, -12 - up, 0, -1.6, -2.4, -6.5]).fill(light(c, .45));
      else { box(g, 3, 1.5, 4, WALL, -1.4); roof(g, 4.6, 2.3, -5.4, 2.6, c); box(g, 1.9, .95, 2, WALL, -7); roof(g, 3.2, 1.6, -9, 3, c); }
      break;
    }
    case "shop":
      box(g, hw * .5, hh * .5, 2.4, WOOD); for (const x of [-4, 4]) g.rect(x - .3, -8, .6, 6).fill(dark(WOOD, .3));
      for (let k = 0; k < 5; k++) g.poly([-5 + k * 2, -8.6, -3 + k * 2, -8.6, -3 + k * 2, -5.8, -4 + k * 2, -5.2, -5 + k * 2, -5.8]).fill(k % 2 ? 0xffffff : 0xe85d4a); break;
    default: house(ROOFS[tone(b.group) % ROOFS.length]!, 0xe9dcc4);
  }
  for (let k = 1; k < level; k++) g.star(-3 + (k - 1) * 2, hh * .9, 5, .9, .4).fill(0xffd54a);
}

/** Nền của ô nước, núi và linh mạch, vẽ đè lên cỏ. Ô đã xây thì bớt đá để không che công trình. */
export function drawGround(g: Graphics, kind: 0 | 1 | 2, vein: boolean, built: boolean, seed: number): void {
  const rnd = prng(seed * 131 + kind * 7 + 1), hw = CELL_HW, hh = CELL_HH;
  if (kind === 1) { diamond(g, hw, hh).fill(0x58aed2); for (let k = 0; k < 3; k++) { const x = (rnd() - .5) * 9, y = (rnd() - .5) * 4; g.ellipse(x, y, 1.8, .35).fill({ color: 0xd9f4ff, alpha: .75 }); } }
  if (kind === 2) {
    diamond(g, hw, hh).fill(0xa99f92);
    for (let k = 0; k < 3; k++) { const x = built ? [-7.4, 7, 0][k]! : (rnd() - .5) * 10, y = built ? [0, -.6, -3.8][k]! : (rnd() - .5) * 4, r = built ? 1 : 1.6 + rnd() * 1.3; g.poly([x - r, y, x - r * .4, y - r * 1.7, x + r * .3, y - r * 1.9, x + r, y]).fill(0x8d8794).stroke(thin).poly([x - r, y, x - r * .4, y - r * 1.7, x, y]).fill(0xc9c4cc); }
  }
  if (vein) { diamond(g, hw * .9, hh * .9).stroke({ color: 0x59e3d0, width: .8, alpha: .95 }); for (const [x, y] of [[-6.6, .4], [6.4, .5], [0, 3.6]] as const) g.poly([x - .8, y, x, y - 2.8, x + .8, y, x, y + .5]).fill(0x7df2e2).stroke({ ...thin, width: .25 }); }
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

/** Ảnh người lớn và hình dự phòng đều lấy chân làm gốc. */
export function person(look: Look, body?: Texture): Container {
  const d = DRESS[look], g = new Graphics(), skin = 0xffdcb8, hair = d.hair ?? 0x3a2c33, line = { color: INK, width: .55, alpha: .9 };
  if (d.glow) g.ellipse(0, -6, 6.4, 9).fill({ color: d.glow, alpha: .3 });
  if (d.sword) { g.poly([-8, .6, 7, .6, 10, 1.5, 7, 2.4, -8, 2.4]).fill(0xe8f4ff).stroke(line).roundRect(-9.6, .2, 1.8, 2.8, .4).fill(0xe0a93a); }
  else g.ellipse(0, .2, 3.6, 1.4).fill({ color: 0x1d2540, alpha: .22 });
  if (d.tool === "sword") g.moveTo(3.4, -9).lineTo(-3.6, -2).stroke({ color: 0x8a6a45, width: 1.1, cap: "round" });
  if (!body) {
  g.roundRect(-1.9, -2, 1.5, 2.2, .5).fill(0x5b4a44).roundRect(.4, -2, 1.5, 2.2, .5).fill(0x5b4a44);
  g.poly([-1.9, -7, 1.9, -7, 3.2, -1.2, -3.2, -1.2]).fill(d.robe).stroke(line).poly([.4, -7, 1.9, -7, 3.2, -1.2, 1, -1.2]).fill(dark(d.robe, .16)).rect(-2.4, -4.6, 4.8, .9).fill(dark(d.robe, .4));
  }
  const tool = d.tool;
  if (tool && tool !== "sword") {
    g.moveTo(3.6, .2).lineTo(3.6, tool === "spear" ? -14 : tool === "staff" ? -9 : -8.4).stroke({ color: 0x8a5f3a, width: .8, cap: "round" });
    if (tool === "hoe") g.poly([3.2, -8.8, 6.2, -8, 6, -7, 3.2, -7.6]).fill(0x9aa3b8).stroke({ ...line, width: .3 });
    if (tool === "axe") g.poly([3.8, -8.8, 6.2, -9.6, 6.4, -6.2, 3.8, -7]).fill(0xc4cbd8).stroke({ ...line, width: .3 });
    if (tool === "hammer") g.roundRect(1.8, -9.6, 4, 2, .4).fill(0x8b93a6).stroke({ ...line, width: .3 });
    if (tool === "spear") g.poly([3.6, -17, 4.7, -13.8, 2.5, -13.8]).fill(0xdfe6f2).stroke({ ...line, width: .3 }).rect(2.9, -13.6, 1.4, 1).fill(0xe04848);
    if (!body) g.circle(3.3, -4.4, .8).fill(skin);
  }
  if (body) {
    const c = new Container(), figure = new Sprite(body);
    figure.anchor.set(.5, .992); figure.scale.set(16 / body.height);
    c.addChild(g, figure); c.scale.set(d.size);
    return c;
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

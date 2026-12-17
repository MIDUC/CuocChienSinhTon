/** Sinh phần hình còn thiếu từ các mẫu hình học nhỏ; chạy trước pnpm hinh. */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { validateVisual, type GeneDef, type Joint, type Part, type Shape, type SkeletonOp, type VisualDef } from "../packages/shared/src/index.js";

const root = join(import.meta.dirname, "..");
const dir = join(root, "design/hinh-anh/gene");
const file = "bo-phan.json";
const genes: GeneDef[] = JSON.parse(readFileSync(join(root, "config/genes.json"), "utf8"));
const existing = new Map<string, VisualDef>();
for (const name of readdirSync(dir).filter((s) => s.endsWith(".json") && s !== file).sort()) {
  for (const visual of JSON.parse(readFileSync(join(dir, name), "utf8")) as VisualDef[]) existing.set(visual.code, visual);
}
const poly = (...p: number[]): Shape => ({ t: "poly", p, closed: true });
const line = (...p: [number, number, number, number]): Shape => ({ t: "line", p });
const curve = (...p: [number, number, number, number, number, number]): Shape => ({ t: "curve", p });
const circle = (x: number, y: number, r: number): Shape => ({ t: "circle", c: [x, y], r });
const ellipse = (x: number, y: number, rx: number, ry: number): Shape => ({ t: "ellipse", c: [x, y], rx, ry });
const scale = (target: Extract<SkeletonOp, { op: "scale" }>["target"], x: number, y = x): SkeletonOp => ({ op: "scale", target, x, y });
const part = (anchor: Joint, shapes: Shape[], more: Partial<Part> = {}): Part => ({
  id: "bo_phan", anchor, layer: "front", follow: true, stroke: "line", fill: "accent", width: 65, shapes, far: true, ...more,
});
const wing = (dragon = false): Part => part("wingBase", [
  poly(0, 0, -13, -25, -34, -35, -28, -12, -40, -7, -23, 3, -29, 12, -10, 8),
  line(0, 0, -30, -29), line(0, 0, -25, -8), line(0, 0, -25, 8),
], { pair: true, layer: "back", fill: dragon ? "line" : "accent", alpha: dragon ? 95 : 75 });
const feathers = (): Part => part("wingBase", [
  poly(0, 0, -8, -17, -32, -26, -29, -18, -39, -18, -30, -10, -40, -9, -29, -2, -35, 2, -20, 8, -5, 8),
  curve(-2, 0, -18, -9, -31, -19), line(-13, -1, -28, -9), line(-8, 3, -24, 1),
], { pair: true, layer: "back", fill: "line" });
const horns = (): Part => part("head", [poly(-6, -7, -10, -29, -1, -12), poly(2, -9, 10, -30, 9, -5)], { fill: "#d8c795" });
const fangs = (): Part => part("mouth", [poly(0, 0, 3, 11, 5, 0), poly(7, 0, 9, 9, 12, 0)], { fill: "#f8ebcb", width: 45 });
const fins = (): Part => part("back", [poly(-2, 2, -15, -20, -14, 7, -5, 15), line(-4, 5, -13, -13)], { layer: "back", alpha: 85 });

const authored: Record<string, Omit<VisualDef, "code">> = {
  HT026: { parts: [part("chest", [ellipse(0, 6, 5, 3), ellipse(0, 13, 5, 3), ellipse(0, 20, 5, 3), ellipse(0, 27, 5, 3)])] },
  HT027: { parts: [part("head", [line(-1, 12, -15, -3), circle(-16, -9, 8), circle(-13, -10, 1), line(-13, -5, -10, -5)], { fill: "line", layer: "back" })] },
  HT029: { skeleton: [scale("body", 190, 65), scale("head", 85)] },
  HT034: { parts: [part("back", [ellipse(-6, 10, 9, 15)], { layer: "back", fill: "line" })] },
  HT035: { skeleton: [scale("body", 190, 105), scale("arms", 145, 100), scale("legs", 145, 100)], style: { cover: { kind: "hide", length: 4, density: 2 } } },
  HT036: { skeleton: [scale("body", 65, 110), scale("arms", 65, 110)], style: { cover: { kind: "feathers", where: "body", length: 2, density: 3 } } },
  HT040: { parts: [part("chest", [curve(-3, 0, -5, 14, -3, 27), curve(3, 0, 5, 14, 3, 27)], { fill: "none", layer: "body", width: 75 })] },
  HT045: { skeleton: [scale("body", 90, 145), scale("neck", 90, 125)], parts: [part("tailBase", [curve(0, 0, -24, 15, -40, 4)], { fill: "none", layer: "back", width: 130 })] },
  HT048: { skeleton: [scale("arms", 90, 120), scale("legs", 90, 120)], parts: [part("elbowL", [circle(0, 0, 3), circle(0, 5, 2)], { pair: true, fill: "line" })] },
  HT049: { skeleton: [scale("body", 200, 110), scale("legs", 170, 80)], style: { width: 140 } },
  HT050: { skeleton: [scale("body", 140, 90), scale("arms", 85, 130)], pose: { lean: 8 } },
  CB005: { parts: [feathers()] },
  CB006: { parts: [wing(true)] },
  CB007: { parts: [part("wingBase", [ellipse(-18, -10, 22, 7), ellipse(-19, 5, 18, 5), line(0, 0, -37, -11)], { pair: true, layer: "back", fill: "#d4e9e4", alpha: 65 })] },
  CB008: { skeleton: [{ op: "addLimb", limb: "arm", count: 1 }] },
  CB009: { skeleton: [{ op: "addLimb", limb: "arm", count: 2 }] },
  CB010: { skeleton: [{ op: "addLimb", limb: "arm", count: 4 }] },
  CB012: { skeleton: [{ op: "addLimb", limb: "leg", count: 2 }] },
  CB013: { skeleton: [{ op: "addLimb", limb: "leg", count: 6 }] },
  CB015: { parts: [part("tailBase", [curve(0, 0, -8, -8, -13, -3)], { layer: "back", fill: "none", width: 120 })] },
  CB018: { parts: [part("tailBase", [curve(0, 0, -32, 16, -35, -4), curve(-35, -4, -28, -16, -23, -5)], { layer: "back", fill: "none", width: 110 })] },
  CB019: { parts: [part("tailBase", [curve(0, 0, -15, 10, -29, 4), circle(-31, 3, 7)], { layer: "back", fill: "line", width: 110 })] },
  CB023: { parts: [fangs()], face: { mouth: "fangs" } },
  CB026: { skeleton: [scale("head", 110)], note: "Hàm khỏe làm hộp sọ và hàm nở hơn, không mọc thêm miệng hay nanh." },
  CB028: { parts: [part("mouth", [poly(-2, -3, 2, -4, 7, -2, 10, 1, 8, 3, 3, 2, -2, 4), curve(-2, 2, 3, 0.5, 8, 1.5)], { fill: "#c4a15b", width: 40 })], face: { mouth: "none" } },
  CB029: { face: { eyes: "compound" } },
  CB030: { parts: [part("head", [ellipse(-1, -5, 3, 2), circle(-1, -5, 1)], { fill: "#f4d45f", width: 40 })] },
  CB031: { parts: [part("head", [ellipse(-7, -10, 5, 13), ellipse(5, -11, 4, 12)], { layer: "back", fill: "line" })] },
  CB033: { parts: [part("neck", [curve(-5, -2, -10, 2, -5, 6), curve(-2, -2, -7, 2, -2, 6), curve(1, -2, -4, 2, 1, 6)], { fill: "none", width: 45 })] },
  CB034: { parts: [fins()] },
  CB036: { parts: [part("handL", [curve(-2, 0, -2, 7, 2, 8), curve(1, 0, 2, 7, 5, 7), curve(4, -1, 6, 5, 8, 4)], { pair: true, fill: "none", width: 65 })] },
  CB039: { parts: [part("footL", [poly(-3, -3, 5, -3, 7, 1, -3, 1), line(2, -2, 2, 1)], { pair: true, fill: "#57463a" })] },
  CB040: { parts: [part("handL", [line(0, 0, 5, 3), line(0, 0, 6, 0), line(0, 0, 4, -3)], { pair: true, fill: "none", width: 40 })] },
  CB041: { parts: [part("handL", [circle(0, 1, 2), circle(3, 4, 2), circle(5, 7, 2)], { pair: true, fill: "#f2d4b4", width: 40 })] },
  CB042: { parts: [part("pelvis", [ellipse(5, -6, 8, 9), curve(0, -10, 5, -7, 11, -11)], { fill: "line" })] },
  CB045: { parts: [part("back", [ellipse(-5, 10, 6, 9), circle(-6, 7, 2)], { layer: "back", fill: "#8cbb59" })] },
  CB046: { parts: [part("pelvis", [ellipse(-6, 0, 6, 4), line(-10, 0, -20, 10), line(-5, 2, -13, 15)], { fill: "#dcdcd0", width: 35 })] },
  CB047: { parts: [part("handL", [curve(0, 0, 25, 8, 20, -10), curve(20, -10, 13, -18, 10, -10)], { pair: true, fill: "none", width: 120 })] },
  CB049: { parts: [part("chest", [ellipse(0, 7, 5, 7), circle(-1, 5, 2)], { fill: "#e9ef88", stroke: "#a9b75b" })] },
  CB050: { parts: [part("back", [circle(-5, 4, 5), circle(-5, 14, 4), poly(-8, 1, -1, 8, -7, 8, -1, 18)], { fill: "#e5d574", layer: "back" })] },
  PT032: { parts: [part("chest", [ellipse(3, 11, 20, 33)], { fill: "#a6e7f2", stroke: "#67b6ca", alpha: 30, width: 60 })] },
  PT039: { style: { cover: { kind: "slime", length: 4, density: 3 }, alpha: 90 } },
  VK012: { parts: [part("chest", [ellipse(0, 12, 15, 29), curve(-12, 0, 1, 10, 13, 8), curve(-13, 12, 0, 22, 11, 22)], { fill: "#e4dfc7", alpha: 80, width: 40 })] },
  VK024: { parts: [part("mouth", [poly(1, -2, 14, 0, 2, 3), poly(1, 4, 12, 6, 1, 8)], { fill: "#f5e8cf" })] },
  VK034: { parts: [part("back", [poly(0, 0, -12, -9, -5, 5), poly(-1, 7, -17, 2, -5, 12), poly(-1, 16, -14, 14, -3, 22)], { layer: "back", fill: "#d8c795" })] },
  TT011: { parts: [part("handL", [line(0, 0, 4, 24), poly(1, 18, 9, 16, 12, 21, 4, 24)], { fill: "#93978f", stroke: "#6d5943", width: 110 })] },
  TT012: { parts: [part("handL", [poly(0, 0, -2, -24, 2, -32, 5, -24, 3, 0), line(-5, -2, 7, -2)], { fill: "#bdc4bd", stroke: "#515b51" })] },
  TT013: { style: { cover: { kind: "plates", where: "body", length: 4, density: 3, color: "#a2aaa2" } } },
  XH013: { skeleton: [scale("body", 190, 115)], parts: [part("pelvis", [ellipse(-5, 0, 13, 11)], { layer: "back", fill: "line" })] },
  XH015: { style: { cover: { kind: "plates", where: "body", length: 3, density: 4 } }, skeleton: [scale("head", 110), scale("arms", 125, 100)] },
  BD003: { parts: [feathers()], style: { cover: { kind: "scales", length: 2, density: 3 } } },
  BD008: { skeleton: [scale("body", 160, 115), scale("arms", 150, 105)], face: { mood: "angry" } },
  BD009: { fx: [{ kind: "ghost", color: "#b4c7b1", at: "all", size: 25, density: 1 }] },
  BD011: { style: { line: "#8d968e", cover: { kind: "rock", length: 5, density: 4 } } },
  BD018: { skeleton: [scale("all", 60)] },
  BD019: { skeleton: [scale("all", 155)] },
  BD024: { fx: [{ kind: "shadow", color: "#3c324e", at: "all", size: 30, density: 1 }], style: { alpha: 85 } },
  BD032: { skeleton: [scale("body", 240, 120)], style: { width: 140 } },
  GL003: { skeleton: [scale("legs", 80, 75)], pose: { lean: 12 } },
  GL010: { skeleton: [scale("all", 65), scale("legs", 100, 65)] },
  GL011: { skeleton: [scale("all", 155), scale("body", 140, 100)] },
  GL033: { parts: [part("shoulderL", [curve(0, 4, -10, 17, -8, 24), line(-8, 24, -4, 27)], { layer: "back", fill: "none", width: 70 })] },
  GL034: { parts: [part("wingBase", [poly(0, 0, -15, -14, -11, -2, -19, 3, -4, 8)], { layer: "back", fill: "line" })] },
  GL035: { parts: [part("head", [poly(-4, -7, -21, -4, -11, -12)], { fill: "#d5c9a0" })] },
  GL040: { skeleton: [scale("head", 165)] },
  GL045: { skeleton: [scale("body", 100, 80)], pose: { lean: 22 } },
  HY004: { parts: [wing(true)], style: { cover: { kind: "scales", length: 4, density: 4 } }, fx: [{ kind: "fire", color: "#d78643", at: "mouth", size: 6, density: 1 }] },
  HY010: { parts: [{ ...feathers(), fill: "#3d3451", stroke: "#292232" }], fx: [{ kind: "shadow", color: "#504363", at: "all", size: 20, density: 1 }] },
  HY013: { skeleton: [scale("body", 150, 130)], parts: [fangs()], face: { mouth: "fangs", mood: "angry" } },
  HY042: { style: { cover: { kind: "mane", where: "neck", length: 5, density: 4 } }, fx: [{ kind: "aura", color: "#e2cf81", at: "all", size: 15, density: 2 }] },
  HY043: { parts: [fins()], style: { cover: { kind: "scales", length: 3, density: 3 }, accent: "#70babd" }, fx: [{ kind: "bubbles", color: "#b9e4e5", at: "all", size: 6, density: 2 }] },
  GQ047: { parts: [part("tailBase", [curve(0, 0, -13, 7, -25, -1), circle(-26, -2, 4), circle(-25, -2, 1)], { fill: "line", layer: "back" })] },
  GQ048: { parts: [part("mouth", [circle(0, -2, 1), circle(3, -2, 1), circle(6, -2, 1)], { fill: "#624836", width: 30 })] },
  GQ050: { parts: [part("head", [ellipse(-7, -8, 6, 9), ellipse(5, -10, 5, 8)], { fill: "line", layer: "back" })] },
  PT043: { style: { cover: { kind: "fur", length: 3, density: 6 } } },
  BD042: { parts: [horns()] },
  BD046: { style: { cover: { kind: "plates", where: "body", length: 5, density: 4 } } },
  BD049: { style: { cover: { kind: "fur", length: 4, density: 5 } }, face: { mouth: "fangs" }, skeleton: [scale("body", 130, 110)] },
  BD050: { style: { cover: { kind: "plates", length: 4, density: 3 } } },
};

/** Bậc cao giữ mẫu gốc; kéo dài hình và tăng nét thay vì thêm một bộ hình cho mỗi con. */
function nextTier(base: VisualDef, code: string, step: number): VisualDef {
  const out = structuredClone(base);
  out.code = code;
  const factor = 1 + step * 0.22;
  const coord = (n: number) => Math.max(-80, Math.min(80, Math.round(n * factor * 10) / 10));
  for (const s of out.skeleton ?? []) if (s.op === "scale") {
    if (s.x !== undefined) s.x = Math.max(30, Math.min(400, Math.round(s.x >= 100 ? s.x * factor : s.x / factor)));
    if (s.y !== undefined) s.y = Math.max(30, Math.min(400, Math.round(s.y >= 100 ? s.y * factor : s.y / factor)));
  }
  for (const p of out.parts ?? []) for (const s of p.shapes) {
    if ("p" in s) s.p = s.p.map(coord) as typeof s.p;
    else { s.c = s.c.map(coord) as [number, number]; if ("r" in s) s.r = coord(s.r); else { s.rx = coord(s.rx); s.ry = coord(s.ry); } }
  }
  return out;
}

const output: VisualDef[] = [];
const builtIn = new Set(["CB001", "CB002", "CB003"]);
for (const g of genes.filter((g) => g.kind === "Bộ phận" && !builtIn.has(g.code) && !existing.has(g.code)).sort((a, b) => a.tier - b.tier)) {
  const base = existing.get(g.line);
  const visual = authored[g.code] ? { code: g.code, ...authored[g.code] } : base ? nextTier(base, g.code, g.tier - 1) : undefined;
  if (!visual) throw new Error(`Chưa có mẫu bộ phận ${g.code}: ${g.name}`);
  visual.note = `${g.name}: mẫu dùng chung, ghép theo khớp; chỉ dựng khi cần hiển thị.`;
  const errors = validateVisual(visual, new Set(genes.map((x) => x.code)));
  if (errors.length) throw new Error(errors.join("\n"));
  existing.set(g.code, visual);
  output.push(visual);
}
writeFileSync(join(dir, file), JSON.stringify(output.sort((a, b) => a.code.localeCompare(b.code)), null, 1) + "\n");
console.log(`Đã sinh ${output.length} hình gene Bộ phận vào ${file}. Chạy pnpm hinh để kiểm tra và xuất cấu hình.`);

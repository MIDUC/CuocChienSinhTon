/** Đầu và miệng theo giải phẫu: một miệng liên tục trên mõm/mỏ, không chồng lên má. */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { validateVisual, type Part, type Shape, type VisualDef } from "../packages/shared/src/index.js";

const dir = join(import.meta.dirname, "../design/hinh-anh/gene");
const poly = (...p: number[]): Shape => ({ t: "poly", p, closed: true });
const curve = (...p: [number, number, number, number, number, number]): Shape => ({ t: "curve", p });
const circle = (x: number, y: number, r: number): Shape => ({ t: "circle", c: [x, y], r });
const part = (id: string, shapes: Shape[], more: Partial<Part> = {}): Part => ({
  id, anchor: "head", layer: "head", follow: true, fill: "line", stroke: "#303a32", width: 45, shapes, ...more,
});
const heads: VisualDef[] = [
  {
    code: "HT057", face: { mouth: "none" },
    parts: [
      part("tai", [poly(-7, -5, -7, -15, -1, -8), poly(1, -8, 5, -16, 8, -5)], { layer: "back" }),
      part("mom", [poly(4, -1, 8, -2, 12, -0.5, 15, 1.5, 14, 4.2, 11, 6, 5, 6)], { far: true }),
      part("mui_mieng", [poly(12, 0, 15, 1, 14, 3, 12, 2), curve(6, 4, 9, 5.5, 13, 4)], { fill: "#303a32", width: 30 }),
    ],
    note: "Đầu thú: mõm thuôn nối vào má, mũi nằm ở chóp, đường miệng ở hàm dưới; tai mọc trên hộp sọ.",
  },
  {
    code: "HT058", face: { mouth: "none", eyes: "compound" },
    parts: [
      part("rau", [curve(-3, -6, -9, -15, -15, -16), curve(3, -8, 1, -18, -5, -20)], { fill: "none", width: 40, layer: "back" }),
      part("ham_kim", [curve(6, 0, 16, 1, 11, 7), curve(6, 6, 14, 12, 15, 5)], { fill: "none", width: 75, far: true }),
    ],
    note: "Đầu côn trùng: cặp hàm kìm cong quanh một miệng; râu ở trán, không có mỏ chim hoặc mõm thú.",
  },
  {
    code: "HT059", face: { mouth: "none" },
    parts: [
      part("mo_tren", [poly(5, -1, 9, -2, 13, -0.7, 16, 2, 15, 4, 12, 2.8, 7, 4)], { fill: "#c4a15b", far: true }),
      part("mo_duoi", [poly(6, 3.7, 12, 3.5, 13, 4.4, 9, 6.2, 6, 5.5)], { fill: "#ac874a", width: 35 }),
      part("khoe_mo", [curve(6, 3.5, 9, 2.4, 13, 3.2), circle(10, 0.5, 0.5)], { fill: "#4b493a", width: 25 }),
      part("mao", [poly(-7, -6, -11, -11, -5, -9, -7, -15, -1, -10, 1, -14, 5, -7)], { layer: "back" }),
    ],
    note: "Đầu chim: hai mảnh mỏ hình nêm nối ở khóe; chóp hàm trên cong nhẹ, hàm dưới nằm gọn bên trong; không vẽ thêm miệng người.",
  },
  {
    code: "HT060", face: { mouth: "none", eyes: "slit" },
    parts: [
      part("mom_det", [poly(3, -2, 9, -3, 14, -1.5, 17, 0.5, 16, 3.5, 11, 5, 3, 5)], { far: true }),
      part("ham_mui", [curve(5, 3, 11, 4.2, 15, 2.4), circle(14, 0, 0.55)], { fill: "#303a32", width: 28 }),
      part("gay", [poly(-8, -2, -13, -6, -6, -5), poly(-6, -6, -10, -11, -3, -8), poly(-2, -8, -3, -13, 3, -9)], { layer: "back", width: 35 }),
    ],
    note: "Đầu bò sát: mõm dẹt thuôn, đường hàm đi từ má tới chóp mõm, lỗ mũi ở đầu trên; gai chỉ nằm sau gáy.",
  },
];
for (const head of heads) {
  const errors = validateVisual(head);
  if (errors.length) throw new Error(errors.join("\n"));
}
// Chuyển bốn đầu cũ sang tệp nguồn riêng, tránh hai định nghĩa cùng mã.
const baseFile = join(dir, "_co-ban.json");
const base: VisualDef[] = JSON.parse(readFileSync(baseFile, "utf8"));
const codes = new Set(heads.map((h) => h.code));
writeFileSync(baseFile, JSON.stringify(base.filter((v) => !codes.has(v.code)), null, 1) + "\n");
writeFileSync(join(dir, "dau.json"), JSON.stringify(heads, null, 1) + "\n");
console.log("Đã dựng lại bốn kiểu đầu: thú, côn trùng, chim, bò sát.");
